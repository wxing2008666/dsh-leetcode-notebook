/**
 * Same-origin HTTP surface for the page.
 *
 * `ctx.connection.fetch.register` authenticates every route and keeps it behind
 * the DSH web app, so the browser calls plain relative URLs with no extra port,
 * token, or CORS setup.
 */
import {
  clearAuth,
  hasAuth,
  publicState,
  readConfig,
  setAuth,
  setLastLanguage,
  setReviewDir,
  setSite,
  siteOrigin,
} from './config.mjs';
import {
  describeError,
  getHot100,
  getProblem,
  getProblemById,
  judgeExamples,
  listProblems,
  probeAuth,
  probeAuthWith,
  runOfficial,
  submitOfficial,
} from './leetcode.mjs';
import {
  appendMethodMarkdown,
  buildFileName,
  createNoteMarkdown,
  deleteReviewNote,
  ensureDescriptionMarkdown,
  readReviewNote,
  saveReviewNote,
  scanReviewDir,
  normalizeReviewNote,
  applyEditOperations,
} from './review.mjs';
import { localRunnerInfo, runLocal } from './runner.mjs';
import { aiStatus, askAi, proposeEdit } from './ai.mjs';

export const ROUTE_PREFIX = '/api/dsh-leetcode-notebook';

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function fail(error, status = 200) {
  const message = error && typeof error.message === 'string' ? error.message : describeError(error);
  return json({ ok: false, error: message }, status);
}

async function bodyOf(request) {
  try {
    const value = await request.json();
    return value && typeof value === 'object' ? value : {};
  } catch {
    throw new Error('请求体不是合法 JSON');
  }
}

function splitCategories(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 8);
  return String(value || '')
    .split(/[,，、/|；;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function runnerInfo() {
  try {
    return localRunnerInfo();
  } catch {
    return { python: null };
  }
}

function state(ctx) {
  const config = readConfig();
  return publicState({
    ai: aiStatus(ctx),
    runner: runnerInfo(),
    origin: siteOrigin(config.site),
    languages: ['javascript', 'typescript', 'python3', 'python', 'java', 'cpp', 'c', 'csharp', 'golang', 'kotlin', 'swift', 'rust', 'scala', 'ruby', 'php', 'erlang', 'elixir', 'racket', 'dart'],
  });
}

/**
 * Register every route for the plugin lifetime.
 * @param ctx Host context carrying `connection`.
 * @returns a disposer removing all routes.
 */
export function registerRoutes(ctx) {
  const disposers = [];
  const route = (path, methods, handler) => {
    disposers.push(
      ctx.connection.fetch.register({
        path: `${ROUTE_PREFIX}${path}`,
        methods,
        requestBody: 'buffered',
        fetch: async (request) => {
          try {
            return await handler(request);
          } catch (error) {
            return fail(error);
          }
        },
      }),
    );
  };

  route('/health', ['GET'], async () => json({ ok: true, version: '0.1.0' }));

  route('/state', ['GET'], async () => json(state(ctx)));

  route('/config', ['POST'], async (request) => {
    const body = await bodyOf(request);
    if (body.reviewDir !== undefined) setReviewDir(body.reviewDir);
    if (body.site !== undefined) setSite(String(body.site));
    if (body.lastLanguage !== undefined) setLastLanguage(String(body.lastLanguage));
    return json(state(ctx));
  });

  route('/auth/status', ['GET'], async () => {
    const probe = await probeAuth();
    return json({
      ok: true,
      configured: hasAuth(),
      signedIn: probe.signedIn === true,
      username: probe.username || '',
      error: probe.error || '',
    });
  });

  route('/auth/save', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const session = typeof body.session === 'string' ? body.session.trim() : '';
    const csrf = typeof body.csrf === 'string' ? body.csrf.trim() : '';
    if (session === '' || csrf === '') return fail('LEETCODE_SESSION 和 csrftoken 都要填写', 400);
    const probe = await probeAuthWith(session, csrf, readConfig().site);
    if (!probe.signedIn) {
      return fail(`Cookie 未通过验证：${probe.error || '登录态无效或已过期'}`, 400);
    }
    setAuth({ session, csrf });
    return json({ ...state(ctx), signedIn: true, username: probe.username || '' });
  });

  route('/auth/clear', ['POST'], async () => {
    clearAuth();
    return json(state(ctx));
  });

  route('/problems', ['GET'], async (request) => {
    const url = new URL(request.url);
    const scope = url.searchParams.get('scope') === 'hot100' ? 'hot100' : 'all';
    const data = await listProblems({
      scope,
      skip: url.searchParams.get('skip') || 0,
      limit: url.searchParams.get('limit') || 50,
      search: url.searchParams.get('search') || '',
      difficulty: url.searchParams.get('difficulty') || '',
      tag: url.searchParams.get('tag') || '',
    });
    return json(data);
  });

  route('/hot100', ['GET'], async () => json({ ok: true, ...(await getHot100()) }));

  route('/problem', ['GET'], async (request) => {
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug') || '';
    return json(await getProblem(slug));
  });

  route('/judge-examples', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const slug = typeof body.slug === 'string' ? body.slug : '';
    const lang = typeof body.lang === 'string' ? body.lang : 'javascript';
    const code = typeof body.code === 'string' ? body.code : '';
    if (!/^[a-z0-9-]+$/.test(slug)) return fail('题目 slug 不合法', 400);
    if (code.trim() === '') return fail('代码是空的', 400);
    try {
      return json(await judgeExamples({ slug, lang, code }));
    } catch (error) {
      return json({ ok: false, engine: 'official', kind: 'examples', error: error.message });
    }
  });

  route('/submit', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const slug = typeof body.slug === 'string' ? body.slug : '';
    const lang = typeof body.lang === 'string' ? body.lang : 'javascript';
    const code = typeof body.code === 'string' ? body.code : '';
    if (!/^[a-z0-9-]+$/.test(slug)) return fail('题目 slug 不合法', 400);
    if (code.trim() === '') return fail('代码是空的', 400);
    try {
      return json(await submitOfficial({ slug, lang, code }));
    } catch (error) {
      return json({ ok: false, engine: 'official', kind: 'submit', error: error.message });
    }
  });

  route('/run', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const slug = typeof body.slug === 'string' ? body.slug : '';
    const lang = typeof body.lang === 'string' ? body.lang : 'javascript';
    const code = typeof body.code === 'string' ? body.code : '';
    const dataInput = typeof body.dataInput === 'string' ? body.dataInput : '';
    const engine = ['auto', 'official', 'local'].includes(body.engine) ? body.engine : 'auto';
    if (!/^[a-z0-9-]+$/.test(slug)) return fail('题目 slug 不合法', 400);
    if (code.trim() === '') return fail('代码是空的', 400);

    const problem = await getProblem(slug);
    const localSupported = ['javascript', 'python3', 'python'].includes(String(lang).toLowerCase());
    const useOfficial = engine === 'official' || (engine === 'auto' && hasAuth());

    if (useOfficial) {
      try {
        return json(await runOfficial({ slug, lang, code, dataInput }));
      } catch (error) {
        return json({
          ok: false,
          engine: 'official',
          error: error.message,
          fallback: localSupported ? 'local' : '',
        });
      }
    }

    try {
      return json(await runLocal({ lang, code, dataInput, metaData: problem.metaData }));
    } catch (error) {
      return json({
        ok: false,
        engine: 'local',
        error: error.message,
        fallback: hasAuth() ? 'official' : '',
      });
    }
  });

  route('/review/list', ['GET'], async () => {
    const result = scanReviewDir(readConfig().reviewDir);
    return json(result);
  });

  route('/review/file', ['GET'], async (request) => {
    const url = new URL(request.url);
    const name = url.searchParams.get('name') || '';
    return json(readReviewNote(readConfig().reviewDir, name));
  });

  route('/review/save', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const name = typeof body.name === 'string' ? body.name : '';
    const content = typeof body.content === 'string' ? body.content : '';
    if (name === '') return fail('缺少文件名', 400);
    const saved = saveReviewNote(readConfig().reviewDir, name, content);
    return json(saved);
  });

  route('/review/normalize', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const name = typeof body.name === 'string' ? body.name : '';
    if (name === '') return fail('缺少文件名', 400);
    const reviewDir = readConfig().reviewDir;
    let saved = normalizeReviewNote(reviewDir, name);
    // A repaired note may still lack difficulty or the Hot 100 flag because the
    // old source never carried them. If the id is known, ask LeetCode.
    if (saved.note?.id) {
      try {
        const problem = await getProblemById(saved.note.id);
        const operations = [];
        if (problem?.difficulty && problem.difficulty !== '未标注' && saved.note.difficulty !== problem.difficulty) {
          operations.push({ op: 'set_difficulty', value: problem.difficulty });
        }
        if (typeof problem?.hot100 === 'boolean' && saved.note.hot100 !== problem.hot100) {
          operations.push({ op: 'set_hot100', value: problem.hot100 });
        }
        if (operations.length > 0) {
          const content = applyEditOperations(saved.content, operations, '自动补全题目信息', name);
          saved = { ...saveReviewNote(reviewDir, name, content), changed: true };
        }
      } catch {
        // Offline lookup is best effort; the normalized note is still returned.
      }
    }
    return json(saved);
  });

  route('/review/create', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const problem = body.problem && typeof body.problem === 'object' ? body.problem : {};
    const reviewDir = readConfig().reviewDir;
    const id = String(problem.id || '').trim();
    const existingList = id ? scanReviewDir(reviewDir).notes : [];
    const existing = id ? existingList.find((item) => String(item.id) === id) : null;
    const name = existing?.name || buildFileName(problem);
    const append = body.append !== false;
    const requestedTitle = String(body.methodTitle || '').trim();
    const method = {
      title:
        existing && (requestedTitle === '' || requestedTitle === '方法一')
          ? `方法${(existing.methodCount || 0) + 1}`
          : requestedTitle || '方法一',
      code: String(body.code || ''),
      language: String(body.language || ''),
      idea: String(body.methodIdea || ''),
      complexity: String(body.complexity || ''),
    };

    if (existing && append) {
      const current = readReviewNote(reviewDir, name);
      let next = appendMethodMarkdown(current.content, method);
      next = ensureDescriptionMarkdown(next, body.description);
      const saved = saveReviewNote(reviewDir, name, next);
      return json({ ok: true, existed: true, appended: true, created: false, name, ...saved });
    }
    if (existing) {
      return json({
        ok: true,
        existed: true,
        appended: false,
        created: false,
        name,
        summary: existing,
        note: readReviewNote(reviewDir, name).note,
      });
    }

    const categories = splitCategories(body.categories);
    const content = createNoteMarkdown({
      problem: {
        ...problem,
        id,
        title: String(problem.title || ''),
        tags: categories,
        difficulty: String(body.difficulty || problem.difficulty || '未标注'),
        hot100: body.hot100 ?? problem.hot100 ?? false,
      },
      code: method.code,
      language: method.language,
      idea: String(body.idea || ''),
      methodIdea: method.idea,
      methodTitle: method.title,
      complexity: method.complexity,
      description: String(body.description || ''),
      categories,
      difficulty: String(body.difficulty || problem.difficulty || '未标注'),
      hot100: body.hot100 ?? problem.hot100 ?? false,
      source: String(problem.url || ''),
    });
    const saved = saveReviewNote(reviewDir, name, content);
    return json({ ok: true, existed: false, appended: false, created: true, name, ...saved });
  });

  route('/review/append', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const name = typeof body.name === 'string' ? body.name : '';
    if (name === '') return fail('缺少文件名', 400);
    const reviewDir = readConfig().reviewDir;
    const current = readReviewNote(reviewDir, name);
    const next = appendMethodMarkdown(current.content, {
      title: String(body.methodTitle || `方法${current.note.methodCount + 1}`),
      code: String(body.code || ''),
      language: String(body.language || ''),
      idea: String(body.methodIdea || ''),
    });
    const saved = saveReviewNote(reviewDir, name, next);
    return json({ ok: true, name, ...saved });
  });

  route('/review/delete', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const name = typeof body.name === 'string' ? body.name : '';
    if (name === '') return fail('缺少文件名', 400);
    return json(deleteReviewNote(readConfig().reviewDir, name));
  });

  route('/ai/chat', ['POST'], async (request) => {
    const body = await bodyOf(request);
    const result = await askAi(ctx, {
      messages: body.messages,
      question: body.question,
      note: body.note,
    });
    return json(result);
  });

  route('/ai/edit', ['POST'], async (request) => {
    const body = await bodyOf(request);
    return json(
      await proposeEdit(ctx, {
        question: body.question,
        note: body.note,
      }),
    );
  });

  return () => {
    for (const dispose of disposers) {
      try {
        dispose();
      } catch {
        /* the route may already be disposed with the plugin fiber */
      }
    }
  };
}
