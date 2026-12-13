/**
 * LeetCode CN/US read and judge calls.
 *
 * Everything here runs in DSH's Node process: the browser cannot call
 * leetcode.cn directly, and the login cookie must not travel to the page.
 * Public problem metadata needs no login; official runs need both
 * `LEETCODE_SESSION` and `csrftoken`.
 */
import { readConfig, hasAuth, siteOrigin } from './config.mjs';

const LIST_TTL = 5 * 60 * 1000;
const DETAIL_TTL = 30 * 60 * 1000;
const HOT100_TTL = 60 * 60 * 1000;
const REQUEST_TIMEOUT = 25_000;
const RUN_POLL_LIMIT = 45;
const SUBMIT_POLL_LIMIT = 70;
const RUN_POLL_INTERVAL = 700;

const DIFFICULTY_ZH = { Easy: '简单', Medium: '中等', Hard: '困难', EASY: '简单', MEDIUM: '中等', HARD: '困难' };

const TAG_CATEGORY = {
  array: '数组',
  'linked-list': '链表',
  'binary-tree': '二叉树',
  'binary-search-tree': '二叉搜索树',
  'hash-table': '哈希表',
  string: '字符串',
  'two-pointers': '双指针',
  'sliding-window': '滑动窗口',
  stack: '栈',
  queue: '队列',
  'monotonic-stack': '单调栈',
  'heap-priority-queue': '堆',
  heap: '堆',
  graph: '图',
  'depth-first-search': '深度优先搜索',
  'breadth-first-search': '广度优先搜索',
  'dynamic-programming': '动态规划',
  greedy: '贪心',
  backtracking: '回溯',
  'binary-search': '二分查找',
  sorting: '排序',
  math: '数学',
  'bit-manipulation': '位运算',
  recursion: '递归',
  trie: '字典树',
  'union-find': '并查集',
  design: '设计',
  database: '数据库',
  shell: 'Shell',
  'divide-and-conquer': '分治',
  'prefix-sum': '前缀和',
  'segment-tree': '线段树',
  'topological-sort': '拓扑排序',
  'shortest-path': '最短路',
  matrix: '矩阵',
  simulation: '模拟',
  'counting-sort': '计数排序',
  'bucket-sort': '桶排序',
  'merge-sort': '归并排序',
  'quickselect': '快速选择',
  'data-stream': '数据流',
  'brainteaser': '脑筋急转弯',
  'game-theory': '博弈',
  geometry: '几何',
  'rolling-hash': '滚动哈希',
  'suffix-array': '后缀数组',
  'string-matching': '字符串匹配',
  'number-theory': '数论',
  'combinatorics': '组合数学',
  'probability-and-statistics': '概率统计',
  'randomized': '随机化',
  'interactive': '交互',
  concurrency: '并发',
};

const listCache = new Map();
const detailCache = new Map();
const hot100Cache = new Map();

function cacheGet(map, key) {
  const hit = map.get(key);
  if (!hit) return null;
  if (hit.until < Date.now()) {
    map.delete(key);
    return null;
  }
  return hit.value;
}

function cacheSet(map, key, value, ttl) {
  map.set(key, { value, until: Date.now() + ttl });
  if (map.size > 80) {
    const first = map.keys().next().value;
    if (first !== undefined) map.delete(first);
  }
}

function currentAuth() {
  const config = readConfig();
  return { session: config.session, csrf: config.csrf, site: config.site };
}

function cookieHeader(session, csrf) {
  const parts = [];
  if (csrf) parts.push(`csrftoken=${csrf}`);
  if (session) parts.push(`LEETCODE_SESSION=${session}`);
  return parts.join('; ');
}

function headersFor(site, auth, json = true) {
  const headers = {
    origin: `https://${site}`,
    referer: `https://${site}/`,
    'user-agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    'accept-language': 'zh-CN,zh;q=0.9,en;q=0.7',
  };
  if (json) headers['content-type'] = 'application/json';
  const cookie = cookieHeader(auth.session, auth.csrf);
  if (cookie) headers.cookie = cookie;
  return headers;
}

function describeError(error) {
  if (error === null || error === undefined) return '未知错误';
  if (typeof error === 'string') return error === '' ? '未知错误' : error;
  if (error.name === 'TimeoutError' || error.name === 'AbortError') return `请求 LeetCode 超时（${REQUEST_TIMEOUT / 1000} 秒）`;
  if (typeof error.message === 'string' && error.message.trim() !== '') return error.message;
  return String(error);
}

async function requestJson(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
  } catch (error) {
    throw new Error(`无法连接 LeetCode：${describeError(error)}`);
  }
  const text = await response.text();
  let payload = null;
  try {
    payload = text === '' ? null : JSON.parse(text);
  } catch {
    /* handled below with a useful status and prefix */
  }
  if (!response.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      (payload && Array.isArray(payload.errors) && payload.errors.map((item) => item.message).join('; ')) ||
      text.slice(0, 180) ||
      `HTTP ${response.status}`;
    throw new Error(`LeetCode HTTP ${response.status}：${message}`);
  }
  if (payload === null) throw new Error(`LeetCode 返回了非 JSON（HTTP ${response.status}）`);
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    const message = payload.errors.map((item) => item.message || item.extensions?.code || 'GraphQL error').join('; ');
    throw new Error(`LeetCode GraphQL：${message}`);
  }
  return payload;
}

async function graphql(query, variables, options = {}) {
  const auth = currentAuth();
  const site = options.site || auth.site;
  const payload = await requestJson(`https://${site}/graphql/`, {
    method: 'POST',
    headers: headersFor(site, options.auth || auth),
    body: JSON.stringify({ query, variables: variables || {} }),
  });
  return payload.data || {};
}

function tagCategory(tag) {
  const slug = String(tag?.slug || '').toLowerCase();
  if (TAG_CATEGORY[slug]) return TAG_CATEGORY[slug];
  const translated = String(tag?.nameTranslated || '').trim();
  if (translated) return translated;
  return String(tag?.name || '').trim();
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const result = [];
  for (const tag of tags) {
    const label = tagCategory(tag);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    result.push(label);
    if (result.length >= 6) break;
  }
  return result;
}

function difficultyZh(value) {
  return DIFFICULTY_ZH[value] || value || '';
}

function normalizeQuestion(item, extra = {}) {
  return {
    id: String(item.frontendQuestionId ?? item.questionFrontendId ?? ''),
    title: item.titleCn || item.translatedTitle || item.title || '',
    titleEn: item.title || '',
    slug: item.titleSlug || '',
    difficulty: difficultyZh(item.difficulty),
    difficultyRaw: item.difficulty || '',
    paidOnly: item.paidOnly === true,
    status: item.status || 'NOT_STARTED',
    tags: normalizeTags(item.topicTags),
    ...extra,
  };
}

function parseMetaData(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function htmlToText(html) {
  return String(html || '')
    .replace(/<pre[^>]*>[\s\S]*?<\/pre>/gi, (block) =>
      block
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&'),
    )
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

const LIST_QUERY_CN = `
query problemsetQuestionList($categorySlug: String, $skip: Int, $limit: Int, $filters: QuestionListFilterInput) {
  problemsetQuestionList(categorySlug: $categorySlug, skip: $skip, limit: $limit, filters: $filters) {
    total
    questions {
      frontendQuestionId
      title
      titleCn
      titleSlug
      difficulty
      status
      paidOnly
      topicTags { name nameTranslated slug }
    }
  }
}`;

const LIST_QUERY_US = `
query problemsetQuestionList($categorySlug: String, $skip: Int, $limit: Int, $filters: QuestionListFilterInput) {
  problemsetQuestionList(categorySlug: $categorySlug, skip: $skip, limit: $limit, filters: $filters) {
    total
    questions {
      frontendQuestionId
      title
      titleSlug
      difficulty
      status
      paidOnly
      topicTags { name slug }
    }
  }
}`;

const DETAIL_QUERY_CN = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionId
    questionFrontendId
    title
    translatedTitle
    titleSlug
    difficulty
    content
    translatedContent
    codeSnippets { lang langSlug code }
    sampleTestCase
    exampleTestcases
    jsonExampleTestcases
    metaData
    hints
    topicTags { name translatedName slug }
  }
}`;

const DETAIL_QUERY_US = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionId
    questionFrontendId
    title
    titleSlug
    difficulty
    content
    codeSnippets { lang langSlug code }
    sampleTestCase
    exampleTestcases
    jsonExampleTestcases
    metaData
    hints
    topicTags { name slug }
  }
}`;

const HOT100_QUERY_CN = `
query studyPlanV2Detail($planSlug: String!) {
  studyPlanV2Detail(planSlug: $planSlug) {
    name
    questionNum
    planSubGroups {
      name
      questions {
        questionFrontendId
        title
        translatedTitle
        titleSlug
        difficulty
        paidOnly
        topicTags { name nameTranslated slug }
      }
    }
  }
}`;

const HOT100_QUERY_US = `
query studyPlanV2Detail($planSlug: String!) {
  studyPlanV2Detail(planSlug: $planSlug) {
    name
    questionNum
    planSubGroups {
      name
      questions {
        questionFrontendId
        title
        titleSlug
        difficulty
        paidOnly
        topicTags { name slug }
      }
    }
  }
}`;

export async function getHot100() {
  const auth = currentAuth();
  const key = auth.site;
  const cached = cacheGet(hot100Cache, key);
  if (cached) return cached;
  const query = key === 'leetcode.cn' ? HOT100_QUERY_CN : HOT100_QUERY_US;
  const data = await graphql(query, { planSlug: 'top-100-liked' }, { site: key });
  const plan = data.studyPlanV2Detail;
  if (!plan) throw new Error('没有取到 LeetCode 热题 100，请稍后重试');
  const seen = new Set();
  const questions = [];
  for (const group of Array.isArray(plan.planSubGroups) ? plan.planSubGroups : []) {
    for (const item of Array.isArray(group.questions) ? group.questions : []) {
      if (!item?.titleSlug || seen.has(item.titleSlug)) continue;
      seen.add(item.titleSlug);
      questions.push(
        normalizeQuestion(item, {
          hot100: true,
          group: group.name || '',
        }),
      );
    }
  }
  const value = {
    name: plan.name || 'LeetCode 热题 100',
    total: Number(plan.questionNum || questions.length),
    questions,
  };
  cacheSet(hot100Cache, key, value, HOT100_TTL);
  return value;
}

async function getHot100IdSet() {
  try {
    const plan = await getHot100();
    return new Set(plan.questions.map((item) => String(item.id)));
  } catch {
    return new Set();
  }
}

export async function listProblems({ scope = 'all', skip = 0, limit = 50, search = '', difficulty = '', tag = '' } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safeSkip = Math.max(Number(skip) || 0, 0);
  const text = String(search || '').trim().slice(0, 80);
  const diffRaw = String(difficulty || '').toUpperCase();
  const diff = ['EASY', 'MEDIUM', 'HARD'].includes(diffRaw) ? diffRaw : '';
  const safeTag = /^[a-z0-9-]+$/.test(String(tag || '')) ? String(tag) : '';
  const auth = currentAuth();
  const key = JSON.stringify([auth.site, scope, safeSkip, safeLimit, text, diff, safeTag]);
  const cached = cacheGet(listCache, key);
  if (cached) return cached;

  if (scope === 'hot100') {
    const plan = await getHot100();
    let questions = plan.questions;
    if (text) {
      const lower = text.toLowerCase();
      questions = questions.filter(
        (item) =>
          String(item.id).includes(text) ||
          item.title.toLowerCase().includes(lower) ||
          item.titleEn.toLowerCase().includes(lower) ||
          item.slug.toLowerCase().includes(lower) ||
          item.tags.some((tag) => tag.toLowerCase().includes(lower)),
      );
    }
    if (diff) questions = questions.filter((item) => item.difficultyRaw.toUpperCase() === diff);
    if (safeTag) {
      const label = TAG_CATEGORY[safeTag] || '';
      questions = questions.filter(
        (item) => item.tags.some((name) => name === label || name.toLowerCase() === safeTag),
      );
    }
    const value = {
      ok: true,
      scope,
      total: questions.length,
      skip: safeSkip,
      limit: safeLimit,
      hasMore: safeSkip + safeLimit < questions.length,
      name: plan.name,
      questions: questions.slice(safeSkip, safeSkip + safeLimit),
    };
    cacheSet(listCache, key, value, LIST_TTL);
    return value;
  }

  const filters = {};
  if (text) filters.searchKeywords = text;
  if (diff) filters.difficulty = diff;
  if (safeTag) filters.tags = [safeTag];
  const data = await graphql(
    auth.site === 'leetcode.cn' ? LIST_QUERY_CN : LIST_QUERY_US,
    { categorySlug: '', skip: safeSkip, limit: safeLimit, filters },
    { site: auth.site },
  );
  const node = data.problemsetQuestionList || {};
  const hotIds = await getHot100IdSet();
  const questions = (Array.isArray(node.questions) ? node.questions : []).map((item) =>
    normalizeQuestion(item, { hot100: hotIds.has(String(item.frontendQuestionId ?? '')) }),
  );
  const total = Number(node.total || questions.length);
  const value = {
    ok: true,
    scope: 'all',
    total,
    skip: safeSkip,
    limit: safeLimit,
    hasMore: safeSkip + safeLimit < total,
    questions,
  };
  cacheSet(listCache, key, value, LIST_TTL);
  return value;
}

export async function getProblemById(id) {
  const target = String(id ?? '').trim();
  if (!/^\d+$/.test(target)) throw new Error('题号必须是数字');
  const list = await listProblems({ scope: 'all', skip: 0, limit: 100, search: target });
  const match = (list.questions || []).find((item) => String(item.id) === target);
  if (!match?.slug) throw new Error(`没有找到题号 ${target}`);
  return getProblem(match.slug);
}

export async function getProblem(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)) throw new Error('题目 slug 不合法');
  const auth = currentAuth();
  const key = `${auth.site}:${slug}`;
  const cached = cacheGet(detailCache, key);
  if (cached) return cached;
  const data = await graphql(auth.site === 'leetcode.cn' ? DETAIL_QUERY_CN : DETAIL_QUERY_US, { titleSlug: slug }, { site: auth.site });
  const item = data.question;
  if (!item) throw new Error(`没有找到题目：${slug}`);
  const hotIds = await getHot100IdSet();
  const snippets = (Array.isArray(item.codeSnippets) ? item.codeSnippets : [])
    .filter((entry) => entry && typeof entry.code === 'string')
    .map((entry) => ({ lang: entry.lang || entry.langSlug, langSlug: entry.langSlug, code: entry.code }));
  const metaData = parseMetaData(item.metaData);
  const contentHtml = item.translatedContent || item.content || '';
  const value = {
    ok: true,
    id: String(item.questionFrontendId || item.questionId || ''),
    questionId: String(item.questionId || ''),
    title: item.translatedTitle || item.title || '',
    titleEn: item.title || '',
    slug: item.titleSlug || slug,
    difficulty: difficultyZh(item.difficulty),
    difficultyRaw: item.difficulty || '',
    paidOnly: false,
    hot100: hotIds.has(String(item.questionFrontendId || '')),
    tags: normalizeTags(item.topicTags),
    contentHtml,
    contentText: htmlToText(contentHtml),
    hints: Array.isArray(item.hints) ? item.hints.map(htmlToText).filter(Boolean) : [],
    snippets,
    sampleTestCase: item.sampleTestCase || '',
    exampleTestcases: item.exampleTestcases || '',
    jsonExampleTestcases: item.jsonExampleTestcases || '',
    metaData,
    url: `https://${auth.site}/problems/${item.titleSlug || slug}/`,
  };
  cacheSet(detailCache, key, value, DETAIL_TTL);
  return value;
}

export async function probeAuthWith(session, csrf, site = currentAuth().site) {
  if (!session || !csrf) return { ok: false, signedIn: false, username: '', error: 'Cookie 不完整' };
  try {
    const data = await graphql(
      'query { userStatus { isSignedIn username } }',
      {},
      { site, auth: { session, csrf, site } },
    );
    const status = data.userStatus || {};
    return {
      ok: true,
      signedIn: status.isSignedIn === true,
      username: typeof status.username === 'string' ? status.username : '',
    };
  } catch (error) {
    return { ok: false, signedIn: false, username: '', error: describeError(error) };
  }
}

export async function probeAuth() {
  const auth = currentAuth();
  return probeAuthWith(auth.session, auth.csrf, auth.site);
}

function formatMemory(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  if (number > 1024 * 1024) return `${(number / (1024 * 1024)).toFixed(1)} MB`;
  return `${number} MB`;
}

function normalizeArrays(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === 'string' ? item : JSON.stringify(item)));
}

export async function runOfficial({ slug, lang, code, dataInput }) {
  const auth = currentAuth();
  if (!hasAuth()) throw new Error('还没有配置 LeetCode 登录 Cookie');
  if (typeof code !== 'string' || code.trim() === '') throw new Error('代码是空的');
  const problem = await getProblem(slug);
  const body = {
    lang,
    question_id: problem.questionId,
    typed_code: code,
    data_input: String(dataInput || ''),
  };
  const submitted = await requestJson(`https://${auth.site}/problems/${slug}/interpret_solution/`, {
    method: 'POST',
    headers: {
      ...headersFor(auth.site, auth),
      referer: `https://${auth.site}/problems/${slug}/`,
      'x-csrftoken': auth.csrf,
    },
    body: JSON.stringify(body),
  });
  if (submitted.error) throw new Error(String(submitted.error));
  const interpretId = submitted.interpret_id || submitted.submission_id;
  if (!interpretId) throw new Error('LeetCode 没有返回运行 ID');

  for (let attempt = 0; attempt < RUN_POLL_LIMIT; attempt += 1) {
    const check = await requestJson(`https://${auth.site}/submissions/detail/${interpretId}/check/`, {
      method: 'GET',
      headers: headersFor(auth.site, auth, false),
    });
    const state = check.state || 'UNKNOWN';
    if (state === 'SUCCESS') {
      const statusCode = Number(check.status_code || 0);
      const codeAnswer = normalizeArrays(check.code_answer);
      const expected = normalizeArrays(check.expected_code_answer);
      const compare = typeof check.compare_result === 'string' ? check.compare_result : '';
      const totalCorrect = Number(check.total_correct);
      const totalTestcases = Number(check.total_testcases);
      const countsPass =
        Number.isFinite(totalCorrect) && Number.isFinite(totalTestcases)
          ? totalCorrect === totalTestcases
          : true;
      // status_code 10 is "Accepted" in some LeetCode responses even when the
      // compare_result contains a failed case. Treat the per-case result as
      // authoritative; otherwise a wrong answer can appear as passed.
      const passed =
        statusCode === 10 &&
        check.run_success !== false &&
        !compare.includes('0') &&
        countsPass;
      return {
        ok: true,
        mode: 'official',
        engine: 'official',
        passed,
        statusCode,
        statusMsg: check.status_msg || (passed ? '通过' : '未通过'),
        output: codeAnswer,
        expected,
        compare,
        runtime: check.status_runtime || check.runtime || null,
        memory: formatMemory(check.status_memory || check.memory),
        compileError: check.full_compile_error || check.compile_error || null,
        runtimeError: check.runtime_error || check.runtime_error_message || null,
        totalCorrect: check.total_correct ?? null,
        totalTestcases: check.total_testcases ?? null,
        interpretId: String(interpretId),
      };
    }
    if (state !== 'PENDING' && state !== 'STARTED') {
      return {
        ok: true,
        mode: 'official',
        engine: 'official',
        passed: false,
        statusCode: Number(check.status_code || 0) || null,
        statusMsg: check.status_msg || state,
        output: normalizeArrays(check.code_answer),
        expected: normalizeArrays(check.expected_code_answer),
        compare: typeof check.compare_result === 'string' ? check.compare_result : '',
        compileError: check.full_compile_error || check.compile_error || null,
        runtimeError: check.runtime_error || null,
        interpretId: String(interpretId),
      };
    }
    await new Promise((resolve) => setTimeout(resolve, RUN_POLL_INTERVAL));
  }
  throw new Error('判题结果还没有返回，请稍后在 LeetCode 提交记录中查看');
}

/**
 * Submit the solution to the full LeetCode judge. Unlike `interpret_solution`
 * (the page's Run button, which checks only the supplied case), this evaluates
 * all test cases and creates a normal submission record.
 */
/**
 * Run every public example through interpret_solution. This does not create a
 * LeetCode submission record, but it also cannot see hidden test cases.
 */
export async function judgeExamples({ slug, lang, code }) {
  const problem = await getProblem(slug);
  const raw = String(problem.exampleTestcases || problem.sampleTestCase || '');
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  const paramCount = Math.max(1, Array.isArray(problem.metaData?.params) ? problem.metaData.params.length : 1);
  const cases = [];
  for (let index = 0; index < lines.length; index += paramCount) {
    const chunk = lines.slice(index, index + paramCount);
    if (chunk.length > 0) cases.push(chunk.join('\n'));
  }
  if (cases.length === 0 && problem.sampleTestCase) cases.push(String(problem.sampleTestCase));
  if (cases.length === 0) throw new Error('这道题没有可用的示例用例');

  for (let index = 0; index < cases.length; index += 1) {
    const result = await runOfficial({ slug, lang, code, dataInput: cases[index] });
    if (!result.passed) {
      return {
        ...result,
        kind: 'examples',
        passed: false,
        statusMsg: `第 ${index + 1} 个示例未通过`,
        totalCases: cases.length,
        caseIndex: index + 1,
      };
    }
  }
  return {
    ok: true,
    mode: 'official',
    engine: 'official',
    kind: 'examples',
    passed: true,
    statusMsg: '所有示例通过',
    totalCases: cases.length,
    caseIndex: cases.length,
    output: [],
    expected: [],
    compare: '',
  };
}

export async function submitOfficial({ slug, lang, code }) {
  const auth = currentAuth();
  if (!hasAuth()) throw new Error('还没有配置 LeetCode 登录 Cookie');
  if (typeof code !== 'string' || code.trim() === '') throw new Error('代码是空的');
  const problem = await getProblem(slug);
  const submitted = await requestJson(`https://${auth.site}/problems/${slug}/submit/`, {
    method: 'POST',
    headers: {
      ...headersFor(auth.site, auth),
      referer: `https://${auth.site}/problems/${slug}/`,
      'x-csrftoken': auth.csrf,
    },
    body: JSON.stringify({
      lang,
      question_id: problem.questionId,
      typed_code: code,
    }),
  });
  if (submitted.error) throw new Error(String(submitted.error));
  const submissionId = submitted.submission_id || submitted.interpret_id;
  if (!submissionId) throw new Error('LeetCode 没有返回提交 ID');

  for (let attempt = 0; attempt < SUBMIT_POLL_LIMIT; attempt += 1) {
    const check = await requestJson(`https://${auth.site}/submissions/detail/${submissionId}/check/`, {
      method: 'GET',
      headers: headersFor(auth.site, auth, false),
    });
    const state = check.state || 'UNKNOWN';
    if (state === 'SUCCESS') {
      const statusCode = Number(check.status_code || 0);
      const totalCorrect = Number(check.total_correct);
      const totalTestcases = Number(check.total_testcases);
      const countsPass =
        Number.isFinite(totalCorrect) && Number.isFinite(totalTestcases)
          ? totalCorrect === totalTestcases
          : true;
      const passed = statusCode === 10 && countsPass;
      return {
        ok: true,
        mode: 'official',
        engine: 'official',
        kind: 'submit',
        passed,
        statusCode,
        statusMsg: check.status_msg || (passed ? '通过' : '未通过'),
        output: normalizeArrays(check.code_output || check.code_answer),
        expected: normalizeArrays(check.expected_output || check.expected_code_answer),
        compare: '',
        runtime: check.status_runtime || check.runtime || null,
        memory: formatMemory(check.status_memory || check.memory),
        compileError: check.full_compile_error || check.compile_error || null,
        runtimeError: check.runtime_error || check.runtime_error_message || null,
        totalCorrect: check.total_correct ?? null,
        totalTestcases: check.total_testcases ?? null,
        submissionId: String(submissionId),
      };
    }
    if (state !== 'PENDING' && state !== 'STARTED') {
      return {
        ok: true,
        mode: 'official',
        engine: 'official',
        kind: 'submit',
        passed: false,
        statusCode: Number(check.status_code || 0) || null,
        statusMsg: check.status_msg || state,
        output: normalizeArrays(check.code_output || check.code_answer),
        expected: normalizeArrays(check.expected_output || check.expected_code_answer),
        compare: '',
        compileError: check.full_compile_error || check.compile_error || null,
        runtimeError: check.runtime_error || null,
        submissionId: String(submissionId),
      };
    }
    await new Promise((resolve) => setTimeout(resolve, RUN_POLL_INTERVAL));
  }
  throw new Error('提交判题结果还没有返回，请稍后在 LeetCode 提交记录中查看');
}

export { describeError };
