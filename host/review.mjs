/**
 * Markdown review store.
 *
 * Notes are ordinary Markdown files in the user's folder, never a private
 * database. The parser is deliberately forgiving: a note copied from another
 * tool still shows up, even when it has no YAML front matter. The writer emits
 * a small, predictable front matter plus readable headings so the same file
 * works in Obsidian, VS Code, GitHub, and this page.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
  copyFileSync,
} from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { ensureReviewDir } from './config.mjs';

export const MAX_NOTE_BYTES = 2 * 1024 * 1024;
const MAX_SAVE_BYTES = 4 * 1024 * 1024;
const MAX_FILES = 1500;
const MAX_DEPTH = 3;

const DIFFICULTY_ALIASES = {
  easy: '简单',
  简单: '简单',
  medium: '中等',
  中等: '中等',
  hard: '困难',
  困难: '困难',
};

function stripBom(value) {
  return String(value || '').replace(/^\uFEFF/, '');
}

function normalizeNewlines(value) {
  return String(value || '').replace(/\r\n?/g, '\n');
}

export function normalizeDifficulty(value) {
  const text = String(value || '').trim().toLowerCase();
  return DIFFICULTY_ALIASES[text] || String(value || '').trim() || '未标注';
}

function unquote(value) {
  const text = String(value || '').trim();
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    try {
      return JSON.parse(text);
    } catch {
      return text.slice(1, -1);
    }
  }
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1);
  return text;
}

function parseYamlValue(value) {
  const text = unquote(value);
  if (/^(true|yes|on|是)$/i.test(text)) return true;
  if (/^(false|no|off|否)$/i.test(text)) return false;
  if (/^\[.*\]$/.test(text)) {
    return text
      .slice(1, -1)
      .split(/[,，]/)
      .map((item) => unquote(item))
      .filter(Boolean);
  }
  if (/^\d+$/.test(text)) return Number(text);
  return text;
}

export function parseFrontmatter(source) {
  const text = normalizeNewlines(stripBom(source));
  if (!/^---\s*\n/.test(text)) return { data: {}, body: text };
  const end = text.indexOf('\n---', 4);
  if (end < 0) return { data: {}, body: text };
  const raw = text.slice(4, end);
  const body = text.slice(end + 4).replace(/^\n/, '');
  const data = {};
  let lastKey = '';
  for (const line of raw.split('\n')) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const listItem = /^\s*-\s+(.*)$/.exec(line);
    if (listItem && lastKey) {
      if (!Array.isArray(data[lastKey])) data[lastKey] = [];
      data[lastKey].push(parseYamlValue(listItem[1]));
      continue;
    }
    const match = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (!match) continue;
    lastKey = match[1];
    data[lastKey] = match[2] === '' ? [] : parseYamlValue(match[2]);
  }
  return { data, body };
}

function normalizeHeading(value) {
  return String(value || '')
    .replace(/[*_`#]/g, '')
    .replace(/[\s:：、，,。.（）()【】\[\]-]/g, '')
    .toLowerCase();
}

function splitSections(body) {
  const sections = [];
  let current = { title: '', lines: [] };
  for (const line of normalizeNewlines(body).split('\n')) {
    const heading = /^##\s+(?!#)(.+?)\s*$/.exec(line);
    if (heading) {
      if (current.title || current.lines.some((item) => item.trim())) sections.push(current);
      current = { title: heading[1].trim(), lines: [] };
      continue;
    }
    current.lines.push(line);
  }
  if (current.title || current.lines.some((item) => item.trim())) sections.push(current);
  return sections.map((section) => ({
    title: section.title,
    text: section.lines.join('\n').trim(),
    normalized: normalizeHeading(section.title),
  }));
}

function findSection(sections, words) {
  for (const section of sections) {
    if (!section.title) continue;
    if (words.some((word) => section.normalized.includes(normalizeHeading(word)))) return section;
  }
  return null;
}

export function extractFirstFence(text) {
  const source = normalizeNewlines(text);
  const match = /```([^\n`]*)\n([\s\S]*?)```/.exec(source);
  if (!match) return { code: '', language: '' };
  return {
    language: String(match[1] || '').trim().toLowerCase(),
    code: match[2].replace(/\s+$/, ''),
  };
}

function extractBoldField(text, labels) {
  const source = normalizeNewlines(text);
  for (const label of labels) {
    const pattern = new RegExp(
      `\\*\\*${label}\\*\\*\\s*(?:[:：]\\s*)?([\\s\\S]*?)(?=\\n\\s*\\n|\\n\\*\\*[^*\\n]+\\*\\*|\\n###|$)`,
    );
    const match = pattern.exec(source);
    if (match) return match[1].trim();
  }
  return '';
}

function splitMethods(text) {
  const source = normalizeNewlines(text).trim();
  if (source === '') return [];
  const lines = source.split('\n');
  const methods = [];
  let current = null;
  for (const line of lines) {
    const heading = /^###\s+(.+?)\s*$/.exec(line);
    if (heading) {
      if (current) methods.push(current);
      current = { title: heading[1].trim(), lines: [] };
      continue;
    }
    // Some imported notes use a bold paragraph as the method heading:
    // **方法一：深度优先搜索**：
    const boldHeading = /^\*\*\s*(方法[^*]*|解法[^*]*)\*\*\s*[:：]?\s*$/.exec(line.trim());
    if (boldHeading) {
      if (current) methods.push(current);
      current = { title: boldHeading[1].replace(/[:：]\s*$/, '').trim(), lines: [] };
      continue;
    }
    if (!current) current = { title: '解法', lines: [] };
    current.lines.push(line);
  }
  if (current) methods.push(current);
  return methods
    .map((method) => {
      const body = method.lines.join('\n').trim();
      const fence = extractFirstFence(body);
      return {
        title: method.title || '解法',
        body,
        code: fence.code,
        language: fence.language,
        idea: extractBoldField(body, ['思路', '方法思路', '思路及算法', '思路及方法']),
        complexity: extractBoldField(body, ['复杂度分析', '复杂度']),
      };
    })
    .filter((method) => method.body !== '' || method.title !== '解法');
}

function splitList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value || '')
    .split(/[,，、/|；;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function unique(values) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    const key = String(value).trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

/**
 * Parse the old note shape that starts with a bare YAML-ish block:
 *
 *   title: 对称二叉树
 *   date: 2025-04-24
 *   tags:
 *   - 二叉树
 *   ------
 *
 * This block may appear before the first heading, or with no heading at all.
 * `end` is the byte offset just after the last metadata line/delimiter, so the
 * caller can remove only that block and leave the description untouched.
 */
const LEGACY_KEY_ALIASES = {
  title: 'title',
  题目: 'title',
  题目名称: 'title',
  name: 'title',
  id: 'id',
  题号: 'id',
  number: 'id',
  tags: 'tags',
  标签: 'tags',
  topics: 'tags',
  categories: 'categories',
  category: 'categories',
  分类: 'categories',
  题目分类: 'categories',
  difficulty: 'difficulty',
  难度: 'difficulty',
  hot100: 'hot100',
  'hot 100': 'hot100',
  source: 'source',
  来源: 'source',
  链接: 'source',
  url: 'source',
  slug: 'slug',
  date: 'date',
  日期: 'date',
};

function parseLegacyMetadata(body) {
  const text = normalizeNewlines(body);
  const lines = text.split('\n');
  const data = {};
  let current = '';
  let offset = 0;
  let end = 0;
  let found = false;
  for (const line of lines) {
    offset += line.length + 1;
    const trimmed = line.trim();
    if (trimmed === '') {
      if (found) end = offset;
      continue;
    }
    if (/^-{3,}[ \t]*$/.test(trimmed)) {
      end = offset;
      break;
    }
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && current) {
      if (!Array.isArray(data[current])) data[current] = [];
      data[current].push(unquote(item[1]));
      found = true;
      end = offset;
      continue;
    }
    const field = /^([^:：]+)\s*[:：]\s*(.*)$/.exec(line);
    if (!field) break;
    current = LEGACY_KEY_ALIASES[field[1].trim().toLowerCase()] || LEGACY_KEY_ALIASES[field[1].trim()];
    if (!current) return null;
    data[current] = field[2] === '' ? [] : unquote(field[2]);
    found = true;
    end = offset;
  }
  if (!found) return null;
  return { data, end };
}

function isPlaceholderTitle(value) {
  return /^(?:note|untitled|未命名(?:笔记)?)$/i.test(String(value || '').trim());
}

function parseTitle(body, frontmatter, fileName) {
  let id = frontmatter.id === undefined ? '' : String(frontmatter.id).trim();
  let title = frontmatter.title === undefined ? '' : String(frontmatter.title).trim();
  if (isPlaceholderTitle(title)) title = '';
  const heading = /^#\s+(.+?)[ \t]*$/m.exec(body);
  if (heading) {
    let text = heading[1].trim();
    const numbered = /^(\d+)\s*(?:[.、:：-]\s*|\s+)(.+)$/.exec(text);
    if (numbered) {
      if (!id) id = numbered[1];
      text = numbered[2].trim();
    }
    if (!title && !isPlaceholderTitle(text)) title = text;
  }
  if (!title && title !== '') title = unquote(title);
  const numberedTitle = /^(\d+)\s*[.、:：-]\s*(.+)$/.exec(title);
  if (numberedTitle) {
    if (!id) id = numberedTitle[1];
    title = numberedTitle[2].trim();
  }
  const baseName = basename(fileName || '未命名笔记', extname(fileName || '')).replace(/^leetcode[\s_-]*/i, '');
  const fileMatch = /^(\d+)[\s._-]*(.*)$/.exec(baseName);
  if (fileMatch) {
    if (!id) id = fileMatch[1];
    if (!title && fileMatch[2].trim()) title = fileMatch[2].trim();
  }
  if (!title && !isPlaceholderTitle(baseName)) title = baseName.replace(/^\d+[\s._-]*/, '').trim();
  if (isPlaceholderTitle(title)) title = '';
  return { id, title };
}

function parseMetaLines(body) {
  const result = {};
  const lines = normalizeNewlines(body).split('\n').slice(0, 80);
  for (const line of lines) {
    const cleaned = line.replace(/^[>\s*-]+/, '').trim();
    // A legacy note usually writes all three fields on one line:
    // > 难度：简单 ｜ 分类：数组 ｜ Hot 100：是
    for (const segment of cleaned.split(/[｜|]/)) {
      const text = segment.trim();
      const category = /^(?:分类|题目分类|categories?|category)\s*[:：]\s*(.+)$/i.exec(text);
      if (category) result.categories = splitList(category[1]);
      const difficulty = /^(?:难度|难易程度|difficulty)\s*[:：]\s*(.+)$/i.exec(text);
      if (difficulty) result.difficulty = difficulty[1];
      const hot = /^(?:hot\s*100|是否\s*hot\s*100|hot100)\s*[:：]\s*(.+)$/i.exec(text);
      if (hot) result.hot100 = /^(是|true|yes|1|✓)$/i.test(hot[1].trim());
    }
  }
  return result;
}

export function parseNote(source, fileName = 'note.md') {
  const raw = normalizeNewlines(stripBom(source));
  const { data, body } = parseFrontmatter(raw);
  const sections = splitSections(body);
  const legacy = parseLegacyMetadata(body);
  const parsed = parseTitle(body, data, fileName);
  const legacyTitle = legacy?.data?.title ? String(legacy.data.title).trim() : '';
  const frontmatterTitle = data.title === undefined ? '' : String(data.title).trim();
  const id = String(data.id ?? legacy?.data?.id ?? parsed.id ?? '').trim();
  const title = frontmatterTitle && !isPlaceholderTitle(frontmatterTitle) ? frontmatterTitle : legacyTitle || parsed.title;

  const metaLine = parseMetaLines(body);
  const legacyTags = legacy?.data?.tags ?? legacy?.data?.categories ?? [];
  const categories = unique(
    [
      ...splitList(data.categories ?? data.category ?? []),
      ...splitList(metaLine.categories || []),
      ...splitList(legacyTags),
    ]
      .map(cleanCategory)
      .filter(Boolean),
  );
  const frontmatterDifficulty =
    data.difficulty && data.difficulty !== '未标注' ? data.difficulty : '';
  const difficulty = normalizeDifficulty(
    frontmatterDifficulty || metaLine.difficulty || legacy?.data?.difficulty || data.difficulty || '未标注',
  );
  const hot100 =
    data.hot100 === true ||
    data.hot100 === 'true' ||
    data.hot100 === '是' ||
    metaLine.hot100 === true ||
    legacy?.data?.hot100 === true ||
    legacy?.data?.hot100 === 'true' ||
    legacy?.data?.hot100 === '是';

  const ideaSection = findSection(sections, ['解题思路', '思路']);
  const methodSection = findSection(sections, ['解题方法', '解法']);
  const complexitySection = findSection(sections, ['复杂度分析', '复杂度']);
  const descriptionSection = findSection(sections, ['题目描述', '题目']);
  const noteSection = findSection(sections, ['总结', '备注', '复盘']);
  const codeSection = findSection(sections, ['代码']);

  let methods = [];
  if (methodSection) methods = splitMethods(methodSection.text);
  if (methods.length === 0) {
    // A note may use one `## 方法一` section per method instead of a
    // `## 解题方法` wrapper. Accept both shapes.
    for (const section of sections) {
      if (!/^方法/.test(section.title)) continue;
      const fence = extractFirstFence(section.text);
      methods.push({
        title: section.title,
        body: section.text,
        code: fence.code,
        language: fence.language,
      });
    }
  }
  if (methods.length === 0) {
    // Imported notes often use **方法一：…** as a paragraph instead of a
    // Markdown heading. Start at the first bold method marker so description
    // paragraphs are not counted as a method.
    const boldStart = /^\*\*\s*(?:方法|解法)[^*\n]*\*\*/m.exec(body);
    if (boldStart) methods = splitMethods(body.slice(boldStart.index));
  }
  if (methods.length === 0 && codeSection) {
    const fence = extractFirstFence(codeSection.text);
    if (fence.code) {
      methods = [{ title: '代码', body: codeSection.text, code: fence.code, language: fence.language }];
    }
  }

  const updatedAt =
    typeof data.updatedAt === 'string' && data.updatedAt
      ? data.updatedAt
      : typeof data.date === 'string'
        ? data.date
        : '';

  return {
    name: fileName,
    id,
    title: title || '',
    slug: typeof data.slug === 'string' ? data.slug : '',
    difficulty,
    categories,
    hot100,
    idea: ideaSection ? ideaSection.text : '',
    complexity: complexitySection ? complexitySection.text : '',
    methods,
    methodCount: methods.length,
    description: descriptionSection ? descriptionSection.text : '',
    notes: noteSection ? noteSection.text : '',
    updatedAt,
    source: typeof data.source === 'string' ? data.source : '',
    hasFrontmatter: Boolean(frontmatterSpan(raw)),
    hasLegacyMetadata: Boolean(legacyMetadataPrefix(raw)),
    needsInfo: !title,
    missingId: !id,
    raw,
  };
}

function quoteYaml(value) {
  return JSON.stringify(String(value ?? ''));
}

function methodMarkdown(method, index) {
  const title = String(method.title || `方法${index + 1}`).trim() || `方法${index + 1}`;
  let body = String(method.body || '').trim();
  if (!body) {
    const idea = String(method.idea || '').trim() || '待补充';
    const complexity = String(method.complexity || '').trim() || '待补充';
    const code = String(method.code || '').trim();
    const language = String(method.language || '').trim();
    const parts = [`**思路**：${idea}`];
    if (code) parts.push(`\`\`\`${language}\n${code}\n\`\`\``);
    parts.push(`**复杂度分析**：${complexity}`);
    body = parts.join('\n\n');
  }
  return `### ${title}\n\n${body}`.trim();
}

export function serializeNote(note = {}) {
  const id = String(note.id || '').trim();
  const title = String(note.title || '未命名笔记').trim();
  const slug = String(note.slug || '').trim();
  const difficulty = normalizeDifficulty(note.difficulty);
  const categories = unique(note.categories || []);
  const hot100 = note.hot100 === true;
  const updatedAt = note.updatedAt || new Date().toISOString();
  const methods = Array.isArray(note.methods) ? note.methods : [];
  const lines = [];

  lines.push('---');
  if (id) lines.push(`id: ${quoteYaml(id)}`);
  lines.push(`title: ${quoteYaml(title)}`);
  if (slug) lines.push(`slug: ${quoteYaml(slug)}`);
  lines.push(`difficulty: ${quoteYaml(difficulty)}`);
  lines.push('categories:');
  if (categories.length === 0) lines.push('  - 未分类');
  else for (const category of categories) lines.push(`  - ${category.replace(/\n/g, ' ')}`);
  lines.push('tags: 数据结构与算法-leetcode');
  lines.push(`hot100: ${hot100 ? 'true' : 'false'}`);
  lines.push(`updatedAt: ${quoteYaml(updatedAt)}`);
  if (note.source) lines.push(`source: ${quoteYaml(note.source)}`);
  lines.push('---');
  lines.push('');
  lines.push(`# ${id ? `${id}. ` : ''}${title}`);
  lines.push('');
  lines.push(
    `> 难度：${difficulty} ｜ 分类：${categories.length > 0 ? categories.join('、') : '未分类'} ｜ Hot 100：${hot100 ? '是' : '否'}`,
  );
  lines.push('');

  if (String(note.description || '').trim()) {
    lines.push('## 题目描述');
    lines.push('');
    lines.push(String(note.description).trim());
    lines.push('');
  }

  const idea = String(note.idea || '').trim();
  if (idea !== '') {
    lines.push('## 解题思路');
    lines.push('');
    lines.push(idea);
    lines.push('');
  }

  lines.push('## 解题方法');
  lines.push('');
  if (methods.length === 0) {
    lines.push(methodMarkdown({ title: '方法一', idea: '', complexity: '' }, 0));
    lines.push('');
  } else {
    methods.forEach((method, index) => {
      lines.push(methodMarkdown(method, index));
      lines.push('');
    });
  }

  const overallComplexity = String(note.complexity || '').trim();
  const methodsHaveComplexity = methods.some((method) => String(method.complexity || '').trim() !== '');
  if (overallComplexity !== '' && !methodsHaveComplexity) {
    lines.push('## 复杂度分析');
    lines.push('');
    lines.push(overallComplexity);
    lines.push('');
  }

  if (String(note.notes || '').trim()) {
    lines.push('## 备注');
    lines.push('');
    lines.push(String(note.notes).trim());
    lines.push('');
  }

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

export function buildFileName(problem = {}) {
  const id = String(problem.id || '').trim();
  const slug = String(problem.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const safeId = id ? id.replace(/[^0-9A-Za-z_-]/g, '') : '';
  if (safeId && slug) return `${safeId.padStart(4, '0')}-${slug}.md`;
  if (safeId) return `${safeId.padStart(4, '0')}-problem.md`;
  if (slug) return `${slug}.md`;
  return `note-${Date.now()}.md`;
}

export function resolveNotePath(reviewDir, name) {
  if (typeof name !== 'string' || name.trim() === '' || name.includes('\0')) throw new Error('文件名不合法');
  const root = resolve(ensureReviewDir(reviewDir));
  const rel = name.replace(/\\/g, '/').replace(/^\/+/, '');
  if (/^[A-Za-z]:/.test(rel)) throw new Error('文件名不能是绝对路径');
  const target = resolve(root, rel);
  if (extname(target).toLowerCase() !== '.md') throw new Error('只允许读写 .md 文件');
  const inside = (child, parent) => {
    const a = child.toLowerCase();
    const b = parent.toLowerCase();
    const prefix = b.endsWith(sep) ? b : `${b}${sep}`;
    return a === b || a.startsWith(prefix);
  };
  if (!inside(target, root)) throw new Error('文件必须位于复习目录内');
  try {
    const realRoot = realpathSync.native(root);
    let probe = dirname(target);
    while (!existsSync(probe) && probe !== root) probe = dirname(probe);
    const realProbe = realpathSync.native(probe);
    if (!inside(realProbe, realRoot)) throw new Error('文件必须位于复习目录内');
    if (existsSync(target)) {
      const realTarget = realpathSync.native(target);
      if (!inside(realTarget, realRoot)) throw new Error('文件必须位于复习目录内');
    }
  } catch (error) {
    if (String(error.message).includes('复习目录')) throw error;
    // A broken symlink or a race with an external editor must not bypass the
    // containment rule; surface it instead of silently continuing.
    if (error.code === 'ENOENT') throw new Error('目标路径不可用');
    throw error;
  }
  return target;
}

function writeTextAtomic(file, content) {
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    writeFileSync(temp, content, { encoding: 'utf8', mode: 0o644 });
    try {
      renameSync(temp, file);
    } catch {
      copyFileSync(temp, file);
      try {
        unlinkSync(temp);
      } catch {
        /* best effort */
      }
    }
  } finally {
    try {
      if (existsSync(temp)) rmSync(temp, { force: true });
    } catch {
      /* best effort */
    }
  }
}

const FIXED_TAG_LINE = 'tags: 数据结构与算法-leetcode';

export function ensureTagMarkdown(content) {
  const text = normalizeNewlines(content);
  if (!/^---\s*\n/.test(text)) return content;
  const end = text.indexOf('\n---', 4);
  if (end < 0) return content;
  const frontmatter = text.slice(4, end);
  if (/^tags\s*:/m.test(frontmatter)) return content;
  return `${text.slice(0, end).replace(/\s*$/, '')}\n${FIXED_TAG_LINE}${text.slice(end)}`;
}

export function saveReviewNote(reviewDir, name, content) {
  if (typeof content !== 'string') throw new Error('笔记内容不合法');
  if (Buffer.byteLength(content, 'utf8') > MAX_SAVE_BYTES) throw new Error('笔记超过 4 MB，无法保存');
  const target = resolveNotePath(reviewDir, name);
  mkdirSync(dirname(target), { recursive: true });
  const normalized = normalizeNewlines(ensureTagMarkdown(content));
  const synced = ensureStandardHeader(normalized, name);
  writeTextAtomic(target, synced.replace(/\s*$/, '\n'));
  return readReviewNote(reviewDir, name);
}

export function normalizeReviewNote(reviewDir, name) {
  const current = readReviewNote(reviewDir, name);
  const next = ensureFrontmatter(current.content, name);
  if (next === current.content) return { ...current, changed: false };
  const saved = saveReviewNote(reviewDir, name, next);
  return { ...saved, changed: true };
}

export function readReviewNote(reviewDir, name) {
  const target = resolveNotePath(reviewDir, name);
  if (!existsSync(target)) throw new Error('笔记不存在');
  const info = statSync(target);
  if (!info.isFile()) throw new Error('不是一个文件');
  if (info.size > MAX_NOTE_BYTES) throw new Error('笔记超过 2 MB，无法打开');
  const content = readFileSync(target, 'utf8');
  const note = parseNote(content, name);
  note.updatedAt = note.updatedAt || new Date(info.mtimeMs).toISOString();
  return {
    ok: true,
    name,
    content,
    bytes: Buffer.byteLength(content, 'utf8'),
    note,
    summary: summaryOf(note, name, info.mtimeMs),
  };
}

export function deleteReviewNote(reviewDir, name) {
  const target = resolveNotePath(reviewDir, name);
  if (!existsSync(target)) return { ok: true, removed: false };
  unlinkSync(target);
  return { ok: true, removed: true };
}

function summaryOf(note, name, mtime = 0) {
  return {
    name,
    id: note.id,
    title: note.title,
    slug: note.slug,
    difficulty: note.difficulty,
    categories: note.categories,
    hot100: note.hot100 === true,
    methodCount: note.methodCount || 0,
    updatedAt: note.updatedAt || (mtime ? new Date(mtime).toISOString() : ''),
    bytes: Buffer.byteLength(note.raw || '', 'utf8'),
    parseError: note.parseError || '',
    hasFrontmatter: note.hasFrontmatter === true,
    hasLegacyMetadata: note.hasLegacyMetadata === true,
    needsInfo: note.needsInfo === true,
    missingId: note.missingId === true,
  };
}

function walkNotes(root, dir, depth, out) {
  if (depth > MAX_DEPTH || out.length >= MAX_FILES) return;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (out.length >= MAX_FILES) return;
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkNotes(root, full, depth + 1, out);
      continue;
    }
    if (!entry.isFile()) continue;
    if (extname(entry.name).toLowerCase() !== '.md') continue;
    const name = relative(root, full).replace(/\\/g, '/');
    try {
      const info = statSync(full);
      if (info.size > MAX_NOTE_BYTES) {
        out.push({
          name,
          id: '',
          title: basename(entry.name, '.md'),
          slug: '',
          difficulty: '未标注',
          categories: [],
          hot100: false,
          methodCount: 0,
          updatedAt: new Date(info.mtimeMs).toISOString(),
          bytes: info.size,
          parseError: '文件超过 2 MB，未解析',
        });
        continue;
      }
      const content = readFileSync(full, 'utf8');
      const note = parseNote(content, name);
      out.push(summaryOf(note, name, info.mtimeMs));
    } catch (error) {
      out.push({
        name,
        id: '',
        title: basename(entry.name, '.md'),
        slug: '',
        difficulty: '未标注',
        categories: [],
        hot100: false,
        methodCount: 0,
        updatedAt: '',
        bytes: 0,
        parseError: error?.message || '解析失败',
      });
    }
  }
}

export function scanReviewDir(reviewDir) {
  const root = ensureReviewDir(reviewDir);
  const out = [];
  walkNotes(root, root, 0, out);
  out.sort((a, b) => {
    const ai = Number(a.id);
    const bi = Number(b.id);
    const aNum = Number.isFinite(ai) && ai > 0;
    const bNum = Number.isFinite(bi) && bi > 0;
    if (aNum && bNum && ai !== bi) return ai - bi;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  const hot100 = out.filter((item) => item.hot100).length;
  return {
    ok: true,
    dir: root,
    total: out.length,
    hot100,
    notes: out,
  };
}

export function createNoteMarkdown(fields = {}) {
  const problem = fields.problem || {};
  const methods = Array.isArray(fields.methods) ? fields.methods.slice() : [];
  if (methods.length === 0) {
    methods.push({
      title: fields.methodTitle || '方法一',
      body: '',
      code: fields.code || '',
      language: fields.language || '',
      idea: fields.methodIdea || '',
      complexity: fields.complexity || '',
    });
  }
  return serializeNote({
    id: fields.id || problem.id || '',
    title: fields.title || problem.title || '未命名笔记',
    slug: fields.slug || problem.slug || '',
    difficulty: fields.difficulty || problem.difficulty || '未标注',
    categories: fields.categories || problem.tags || [],
    hot100: fields.hot100 ?? problem.hot100 ?? false,
    idea: fields.idea || '',
    complexity: '',
    notes: fields.notes || '',
    description: fields.description || '',
    source: fields.source || problem.url || '',
    updatedAt: new Date().toISOString(),
    methods,
  });
}

export function ensureDescriptionMarkdown(content, description) {
  const text = normalizeNewlines(content);
  const value = String(description || '').trim();
  if (value === '' || /^##\s+题目描述\s*$/m.test(text)) return content;
  const firstSection = /^##\s+/m.exec(text);
  if (firstSection) {
    return `${text.slice(0, firstSection.index).replace(/\s*$/, '')}\n\n## 题目描述\n\n${value}\n\n${text.slice(firstSection.index)}`;
  }
  return `${text.replace(/\s*$/, '')}\n\n## 题目描述\n\n${value}\n`;
}

function stampUpdatedAt(content) {
  let updated = content;
  const stamp = new Date().toISOString();
  if (/^updatedAt\s*:/m.test(updated)) {
    updated = updated.replace(/^updatedAt\s*:.*$/m, `updatedAt: ${quoteYaml(stamp)}`);
  } else if (/^---\s*$/m.test(updated)) {
    const first = updated.indexOf('---');
    const second = updated.indexOf('\n---', first + 3);
    if (second > 0) updated = `${updated.slice(0, second)}\nupdatedAt: ${quoteYaml(stamp)}${updated.slice(second)}`;
  }
  return updated;
}

export function appendMethodMarkdown(content, method = {}) {
  const raw = normalizeNewlines(content);
  const note = parseNote(raw, 'note.md');
  const title = String(method.title || `方法${note.methods.length + 1}`).trim();
  const methodBody = methodMarkdown(
    {
      title,
      body: method.body || '',
      code: method.code || '',
      language: method.language || '',
      idea: method.idea || '',
      complexity: method.complexity || '',
    },
    note.methods.length,
  );

  let updated = raw;
  const hasWrapper = /^##\s+解题方法\s*$/m.test(updated);
  const hasSeparateMethods = /^##\s+方法/m.test(updated);

  if (!hasWrapper && hasSeparateMethods) {
    // A copied note may use one `## 方法一` section per method. Add another
    // sibling section instead of introducing a wrapper that would hide the
    // existing methods from the parser.
    const count = (updated.match(/^##\s+方法/gm) || []).length;
    const separateTitle = /^方法/.test(title) ? title : `方法${count + 1}：${title}`;
    const separateBody = methodMarkdown(
      {
        title: separateTitle,
        body: method.body || '',
        code: method.code || '',
        language: method.language || '',
        idea: method.idea || '',
        complexity: method.complexity || '',
      },
      count,
    ).replace(/^###\s+/, '## ');
    const complexity = /^##\s+复杂度分析\s*$/m.exec(updated);
    if (complexity) {
      updated = `${updated.slice(0, complexity.index).replace(/\s*$/, '')}\n\n${separateBody}\n\n${updated.slice(complexity.index)}`;
    } else {
      updated = `${updated.replace(/\s*$/, '')}\n\n${separateBody}\n`;
    }
    return stampUpdatedAt(updated);
  }

  const methodsHeading = /^##\s+解题方法\s*$/m.exec(updated);
  if (methodsHeading) {
    const after = updated.slice(methodsHeading.index + methodsHeading[0].length);
    const nextSection = /\n##\s+(?!#)/.exec(after);
    if (nextSection) {
      const insertAt = methodsHeading.index + methodsHeading[0].length + nextSection.index;
      updated = `${updated.slice(0, insertAt).replace(/\s*$/, '')}\n\n${methodBody}\n${updated.slice(insertAt)}`;
    } else {
      updated = `${updated.replace(/\s*$/, '')}\n\n${methodBody}\n`;
    }
  } else {
    const complexity = /^##\s+复杂度分析\s*$/m.exec(updated);
    if (complexity) {
      updated = `${updated.slice(0, complexity.index).replace(/\s*$/, '')}\n\n## 解题方法\n\n${methodBody}\n\n${updated.slice(complexity.index)}`;
    } else {
      updated = `${updated.replace(/\s*$/, '')}\n\n## 解题方法\n\n${methodBody}\n`;
    }
  }
  return stampUpdatedAt(updated);
}

/* -------------------------------------------------------------------------- *
 * AI partial edits
 *
 * The AI never rewrites the whole file by default. It returns a small list of
 * operations, and these functions patch only the requested front matter field
 * or section. Everything else, including custom formatting and code, is left
 * byte-for-byte intact.
 * -------------------------------------------------------------------------- */

function frontmatterSpan(text) {
  if (!text.startsWith('---')) return null;
  const start = 4;
  const end = text.indexOf('\n---', 3);
  if (end < 0) return null;
  return { start, end, close: end + 4 };
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ''));
}

function cleanCategory(value) {
  const text = String(value ?? '')
    .replace(/\s*\[\]\s*$/, '')
    .replace(/^\s*数据结构与算法\s*[-－—]\s*/, '')
    .trim();
  return text === '数据结构与算法' ? '' : text;
}

function cleanFrontmatterCategories(text) {
  const span = frontmatterSpan(text);
  if (!span) return text;
  const fm = text.slice(span.start, span.end);
  const match = /^categories:\s*\n((?:[ \t]+-.*\n?)*)/m.exec(fm);
  if (!match) return text;
  const values = match[1]
    .split('\n')
    .map((line) => /^\s*-\s+(.*)$/.exec(line)?.[1] || '')
    .map(cleanCategory)
    .filter(Boolean);
  if (values.length === 0) return text;
  const block = `categories:\n${values.map((value) => `  - ${value}`).join('\n')}\n`;
  if (fm.slice(match.index, match.index + match[0].length) === block) return text;
  const next = `${fm.slice(0, match.index)}${block}${fm.slice(match.index + match[0].length)}`;
  return `${text.slice(0, span.start)}${next}${text.slice(span.end)}`;
}

function legacyMetadataPrefix(text) {
  const span = frontmatterSpan(text);
  if (!span) return '';
  const body = text.slice(span.close);
  const legacy = parseLegacyMetadata(body);
  return legacy ? body.slice(0, legacy.end) : '';
}

function stripLegacyMetadataPrefix(text) {
  const span = frontmatterSpan(text);
  if (!span) return text;
  const body = text.slice(span.close);
  const legacy = parseLegacyMetadata(body);
  if (!legacy) return text;
  const rest = body.slice(legacy.end).replace(/^\s+/, '');
  return `${text.slice(0, span.close)}\n\n${rest}`;
}

/**
 * Older notes, or notes copied from another tool, may have no YAML
 * frontmatter and carry their metadata only in a blockquote or heading.
 * Before patching a frontmatter field, materialize the metadata that the
 * parser already found instead of rejecting the edit.
 */
function ensureCanonicalFields(text) {
  const { data } = parseFrontmatter(text);
  let current = text;
  if (!Object.prototype.hasOwnProperty.call(data, 'tags')) {
    current = patchFrontmatterField(current, 'tags', '数据结构与算法-leetcode');
  }
  if (!Object.prototype.hasOwnProperty.call(data, 'difficulty')) {
    current = patchFrontmatterField(current, 'difficulty', yamlString('未标注'));
  }
  if (!Object.prototype.hasOwnProperty.call(data, 'categories')) {
    current = patchFrontmatterList(current, 'categories', ['未分类']);
  }
  if (!Object.prototype.hasOwnProperty.call(data, 'hot100')) {
    current = patchFrontmatterField(current, 'hot100', 'false');
  }
  if (!Object.prototype.hasOwnProperty.call(data, 'updatedAt')) {
    current = patchFrontmatterField(current, 'updatedAt', yamlString(new Date().toISOString()));
  }
  return current;
}

function stripOrphanHeadingFragments(text) {
  const span = frontmatterSpan(text);
  if (!span) return text;
  const body = text.slice(span.close);
  const lines = body.split('\n');
  let changed = false;
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\s*(?:法|解|题|目)\s*$/.test(lines[index])) continue;
    const next = lines.slice(index + 1).find((line) => line.trim() !== '');
    if (next && /^-{3,}\s*$/.test(next.trim())) {
      lines.splice(index, 1);
      if (lines[index - 1]?.trim() === '' && lines[index]?.trim() === '') lines.splice(index, 1);
      changed = true;
      index -= 1;
    }
  }
  return changed ? `${text.slice(0, span.close)}${lines.join('\n')}` : text;
}

function quoteFromFrontmatter(text, note) {
  const { data } = parseFrontmatter(text);
  const difficulty =
    data.difficulty && data.difficulty !== '未标注' ? normalizeDifficulty(data.difficulty) : note.difficulty || '未标注';
  const frontmatterCategories = splitList(data.categories ?? data.category ?? [])
    .map(cleanCategory)
    .filter(Boolean);
  const categories = frontmatterCategories.length > 0 ? frontmatterCategories : note.categories.map(cleanCategory).filter(Boolean);
  const hot100 =
    data.hot100 === true || data.hot100 === 'true' || data.hot100 === '是'
      ? true
      : data.hot100 === false || data.hot100 === 'false' || data.hot100 === '否'
        ? false
        : note.hot100;
  return `> 难度：${difficulty} ｜ 分类：${categories.length > 0 ? categories.join('、') : '未分类'} ｜ Hot 100：${hot100 ? '是' : '否'}`;
}

function ensureStandardHeader(text, fileName) {
  text = stripOrphanHeadingFragments(text);
  const span = frontmatterSpan(text);
  if (!span) return text;
  const note = parseNote(text, fileName);
  if (!note.title) return text;
  let body = text.slice(span.close);
  let heading = /^#\s+(.+?)[ \t]*$/m.exec(body);
  let addedHeading = false;
  if (!heading) {
    const line = `# ${note.id ? `${note.id}. ` : ''}${note.title}`;
    body = `${line}\n\n${body.replace(/^\s+/, '')}`;
    heading = /^#\s+(.+?)[ \t]*$/m.exec(body);
    addedHeading = true;
  } else if (isPlaceholderTitle(heading[1])) {
    const line = `# ${note.id ? `${note.id}. ` : ''}${note.title}`;
    body = `${body.slice(0, heading.index)}${line}${body.slice(heading.index + heading[0].length)}`;
    heading = /^#\s+(.+?)[ \t]*$/m.exec(body);
  }
  if (!heading) return `${text.slice(0, span.close)}${body}`;
  const afterHeading = body.slice(heading.index + heading[0].length);
  const near = afterHeading.split('\n').slice(0, 12).join('\n');
  const hasQuote = /^\s*>\s*(?:难度|难易程度|difficulty)\s*[:：]/im.test(near);
  const quote = quoteFromFrontmatter(text, note);
  if (!hasQuote) {
    const insertAt = heading.index + heading[0].length;
    body = `${body.slice(0, insertAt)}\n\n${quote}${body.slice(insertAt)}`;
  } else {
    body = body.replace(/^(\s*)>\s*(?:难度|难易程度|difficulty)\s*[:：][^\n]*$/im, `$1${quote}`);
  }
  return `${text.slice(0, span.close)}${addedHeading ? '\n\n' : ''}${body}`;
}

function ensureFrontmatter(text, fileName = 'note.md') {
  if (frontmatterSpan(text)) {
    const span = frontmatterSpan(text);
    const legacy = parseLegacyMetadata(text.slice(span.close));
    let current = legacy ? mergeLegacyFrontmatter(text, legacy) : text;
    current = cleanFrontmatterCategories(current);
    current = stripLegacyMetadataPrefix(current);
    const data = parseFrontmatter(current).data;
    const note = parseNote(current, fileName);
    if (note.title && (!data.title || isPlaceholderTitle(data.title))) {
      current = patchFrontmatterField(current, 'title', yamlString(note.title));
    }
    if (note.id && data.id === undefined) {
      current = patchFrontmatterField(current, 'id', yamlString(note.id));
    }
    if ((!data.difficulty || data.difficulty === '未标注') && note.difficulty !== '未标注') {
      current = patchFrontmatterField(current, 'difficulty', yamlString(note.difficulty));
    }
    current = ensureCanonicalFields(current);
    return ensureStandardHeader(current, fileName);
  }
  const note = parseNote(text, fileName);
  const lines = ['---'];
  if (note.id) lines.push(`id: ${yamlString(note.id)}`);
  if (note.title) lines.push(`title: ${yamlString(note.title)}`);
  if (note.slug) lines.push(`slug: ${yamlString(note.slug)}`);
  lines.push(`difficulty: ${yamlString(note.difficulty || '未标注')}`);
  if (note.categories.length > 0) {
    lines.push('categories:');
    for (const category of note.categories.map(cleanCategory).filter(Boolean)) lines.push(`  - ${category}`);
  } else {
    lines.push('categories: []');
  }
  lines.push('tags: 数据结构与算法-leetcode');
  lines.push(`hot100: ${note.hot100 ? 'true' : 'false'}`);
  lines.push(`updatedAt: ${yamlString(note.updatedAt || new Date().toISOString())}`);
  if (note.source) lines.push(`source: ${yamlString(note.source)}`);
  lines.push('---', '');
  const rebuilt = stripLegacyMetadataPrefix(`${lines.join('\n')}\n${text}`);
  return ensureStandardHeader(rebuilt, fileName);
}

function patchFrontmatterField(text, key, value) {
  const span = frontmatterSpan(text);
  if (!span) throw new Error('笔记缺少 frontmatter，无法修改字段');
  const fm = text.slice(span.start, span.end);
  const pattern = new RegExp(`^${key}\\s*:.*$`, 'm');
  let next;
  if (pattern.test(fm)) {
    next = fm.replace(pattern, `${key}: ${value}`);
  } else if (key === 'id') {
    // Keep the canonical front matter order when adding a missing id.
    next = `id: ${value}\n${fm.replace(/^\n/, '')}`;
  } else {
    next = `${fm.replace(/\s*$/, '')}\n${key}: ${value}`;
  }
  return `${text.slice(0, span.start)}${next}${text.slice(span.end)}`;
}

function mergeLegacyFrontmatter(text, legacy) {
  const { data } = parseFrontmatter(text);
  let current = text;
  const legacyTitle = legacy?.data?.title ? String(legacy.data.title).trim() : '';
  const currentTitle = data.title === undefined ? '' : String(data.title).trim();
  if (legacyTitle && (!currentTitle || currentTitle === 'note')) {
    current = patchFrontmatterField(current, 'title', yamlString(legacyTitle));
  }
  const legacyTags = splitList(legacy?.data?.tags ?? legacy?.data?.categories ?? []);
  const currentCategories = splitList(data.categories ?? data.category ?? []);
  if (legacyTags.length > 0 && currentCategories.length === 0) {
    current = patchFrontmatterList(current, 'categories', legacyTags.map(cleanCategory).filter(Boolean));
  }
  if (data.id === undefined && legacy?.data?.id !== undefined) {
    current = patchFrontmatterField(current, 'id', yamlString(legacy.data.id));
  }
  if ((!data.difficulty || data.difficulty === '未标注') && legacy?.data?.difficulty) {
    current = patchFrontmatterField(current, 'difficulty', yamlString(normalizeDifficulty(legacy.data.difficulty)));
  }
  if (data.hot100 !== true && (legacy?.data?.hot100 === true || legacy?.data?.hot100 === 'true' || legacy?.data?.hot100 === '是')) {
    current = patchFrontmatterField(current, 'hot100', 'true');
  }
  return current;
}

function replaceFrontmatterField(text, key, value) {
  const current = ensureFrontmatter(text);
  return patchFrontmatterField(current, key, value);
}

function patchFrontmatterList(text, key, values) {
  const span = frontmatterSpan(text);
  if (!span) throw new Error('笔记缺少 frontmatter，无法修改字段');
  const fm = text.slice(span.start, span.end);
  const pattern = new RegExp(`^${key}\\s*:\\s*(?:\\[\\])?(?:\\n[ \\t]+-.*)*`, 'm');
  const block = [`${key}:`, ...values.map((value) => `  - ${value}`)].join('\n');
  let next;
  if (pattern.test(fm)) next = fm.replace(pattern, block);
  else next = `${fm.replace(/\s*$/, '')}\n${block}`;
  return `${text.slice(0, span.start)}${next}${text.slice(span.end)}`;
}

function replaceFrontmatterList(text, key, values) {
  const current = ensureFrontmatter(text);
  return patchFrontmatterList(current, key, values);
}

function replaceQuoteField(text, label, value) {
  const pattern = new RegExp(`^(>\\s*${label}\\s*[:：]\\s*)[^｜|\\n]+`, 'm');
  if (!pattern.test(text)) return text;
  return text.replace(pattern, `$1${value}`);
}

function methodSpans(text) {
  const spans = [];
  const wrapper = /^##\s+解题方法[ \t]*$/m.exec(text);
  if (wrapper) {
    const blockStart = wrapper.index + wrapper[0].length;
    const afterWrapper = text.slice(blockStart);
    const nextTop = /^##\s+(?!#)/m.exec(afterWrapper);
    const blockEnd = nextTop ? blockStart + nextTop.index : text.length;
    const block = text.slice(blockStart, blockEnd);
    let headings = [...block.matchAll(/^###\s+(.+?)[ \t]*$/gm)];
    if (headings.length === 0) {
      headings = [...block.matchAll(/^\*\*\s*(方法[^*\n]*|解法[^*\n]*)\*\*\s*[:：]?[ \t]*$/gm)];
    }
    headings.forEach((heading, index) => {
      const bodyStart = blockStart + heading.index + heading[0].length;
      const nextHeading = headings[index + 1];
      const bodyEnd = nextHeading ? blockStart + nextHeading.index : blockEnd;
      spans.push({ title: heading[1].trim(), bodyStart, bodyEnd });
    });
    return spans;
  }
  let headings = [...text.matchAll(/^##\s+(方法[^\n]*?)[ \t]*$/gm)];
  if (headings.length === 0) {
    headings = [...text.matchAll(/^\*\*\s*(方法[^*\n]*|解法[^*\n]*)\*\*\s*[:：]?[ \t]*$/gm)];
  }
  headings.forEach((heading, index) => {
    const bodyStart = heading.index + heading[0].length;
    const next = headings[index + 1];
    const bodyEnd = next ? next.index : text.length;
    spans.push({ title: heading[1].trim(), bodyStart, bodyEnd });
  });
  return spans;
}

function methodSpanAt(text, index) {
  const spans = methodSpans(text);
  const span = spans[Number(index) - 1];
  if (!span) throw new Error(`找不到第 ${index} 个方法`);
  return span;
}

function replaceMethodLabel(text, index, label, value) {
  const span = methodSpanAt(text, index);
  const body = text.slice(span.bodyStart, span.bodyEnd);
  const clean = String(value || '').trim().replace(/\r\n?/g, '\n').replace(/\n+/g, ' ').trim() || '待补充';
  const line = `**${label}**：${clean}`;
  const labels =
    label === '思路'
      ? ['思路', '方法思路', '思路及算法', '思路及方法']
      : ['复杂度分析', '复杂度'];
  const pattern = new RegExp(`^(\\s*)\\*\\*(?:${labels.join('|')})\\*\\*\\s*[:：].*$`, 'm');
  let nextBody;
  if (pattern.test(body)) {
    nextBody = body.replace(pattern, `$1${line}`);
  } else if (label === '思路') {
    nextBody = `\n\n${line}${body}`;
  } else {
    nextBody = `${body.replace(/\s*$/, '')}\n\n${line}\n`;
  }
  return `${text.slice(0, span.bodyStart)}${nextBody}${text.slice(span.bodyEnd)}`;
}

function replaceMethodCode(text, index, code, language) {
  const span = methodSpanAt(text, index);
  const body = text.slice(span.bodyStart, span.bodyEnd);
  const fence = /```[^\n`]*\n[\s\S]*?```/;
  const block = `\`\`\`${String(language || '').trim()}\n${String(code || '').trim()}\n\`\`\``;
  const nextBody = fence.test(body)
    ? body.replace(fence, block)
    : `${body.replace(/\s*$/, '')}\n\n${block}\n`;
  return `${text.slice(0, span.bodyStart)}${nextBody}${text.slice(span.bodyEnd)}`;
}

function setDescription(text, value) {
  const description = String(value || '').trim();
  const heading = /^##\s+题目描述\s*$/m.exec(text);
  if (heading) {
    const start = heading.index + heading[0].length;
    const next = /^##\s+/m.exec(text.slice(start));
    const end = next ? start + next.index : text.length;
    return `${text.slice(0, start)}\n\n${description}\n\n${text.slice(end)}`;
  }
  const methods = /^##\s+解题方法\s*$/m.exec(text);
  if (methods) {
    return `${text.slice(0, methods.index)}## 题目描述\n\n${description}\n\n${text.slice(methods.index)}`;
  }
  return `${text.replace(/\s*$/, '')}\n\n## 题目描述\n\n${description}\n`;
}

const EDIT_OPS = new Set([
  'set_id',
  'set_title',
  'set_difficulty',
  'set_categories',
  'set_hot100',
  'set_description',
  'set_method_idea',
  'set_method_complexity',
  'set_method_code',
  'add_method',
  'replace_whole_note',
]);

export function applyEditOperations(content, operations, instruction = '', fileName = 'note.md') {
  if (!Array.isArray(operations) || operations.length === 0 || operations.length > 20) {
    throw new Error('AI 没有返回有效的局部修改操作');
  }
  let text = ensureFrontmatter(normalizeNewlines(stripBom(content)), fileName);
  for (const operation of operations) {
    if (!operation || !EDIT_OPS.has(operation.op)) throw new Error(`不支持的修改操作：${operation?.op || 'unknown'}`);
    switch (operation.op) {
      case 'set_id': {
        const id = String(operation.value || '').trim();
        if (!/^\d+$/.test(id)) throw new Error('题号必须是数字');
        const note = parseNote(text, 'note.md');
        text = replaceFrontmatterField(text, 'id', yamlString(id));
        const heading = /^#\s+.*$/m.exec(text);
        if (heading) {
          const title = String(note.title || '').trim();
          const line = title ? `# ${id}. ${title}` : `# ${id}`;
          text = `${text.slice(0, heading.index)}${line}${text.slice(heading.index + heading[0].length)}`;
        }
        break;
      }
      case 'set_title': {
        const title = String(operation.value || '').trim();
        if (title === '') throw new Error('新标题不能为空');
        const id = parseNote(text, 'note.md').id;
        text = replaceFrontmatterField(text, 'title', yamlString(title));
        const heading = /^#\s+.*$/m.exec(text);
        if (heading) {
          text = `${text.slice(0, heading.index)}# ${id ? `${id}. ` : ''}${title}${text.slice(heading.index + heading[0].length)}`;
        }
        break;
      }
      case 'set_difficulty': {
        const difficulty = normalizeDifficulty(operation.value);
        text = replaceFrontmatterField(text, 'difficulty', yamlString(difficulty));
        text = replaceQuoteField(text, '难度', difficulty);
        break;
      }
      case 'set_categories': {
        const values = unique(
          (Array.isArray(operation.values) ? operation.values : [operation.value])
            .map(cleanCategory)
            .filter(Boolean),
        ).slice(0, 8);
        if (values.length === 0) throw new Error('分类不能为空');
        text = replaceFrontmatterList(text, 'categories', values);
        text = replaceQuoteField(text, '分类', values.join('、'));
        break;
      }
      case 'set_hot100': {
        const value = operation.value === true || operation.value === 'true' || operation.value === '是';
        text = replaceFrontmatterField(text, 'hot100', value ? 'true' : 'false');
        text = replaceQuoteField(text, 'Hot 100', value ? '是' : '否');
        break;
      }
      case 'set_description':
        text = setDescription(text, operation.value);
        break;
      case 'set_method_idea':
        text = replaceMethodLabel(text, operation.method, '思路', operation.value);
        break;
      case 'set_method_complexity':
        text = replaceMethodLabel(text, operation.method, '复杂度分析', operation.value);
        break;
      case 'set_method_code':
        text = replaceMethodCode(text, operation.method, operation.code, operation.language);
        break;
      case 'add_method':
        text = appendMethodMarkdown(text, {
          title: '',
          idea: operation.idea || '',
          complexity: operation.complexity || '',
          code: operation.code || '',
          language: operation.language || '',
        });
        break;
      case 'replace_whole_note': {
        if (!/全部|整篇|全文|整个笔记|整篇笔记|whole\s+(note|file)|entire\s+(note|file)/i.test(String(instruction || ''))) {
          throw new Error('只有明确要求覆盖整篇笔记时才允许整篇替换');
        }
        const replacement = String(operation.content || '').trim();
        if (replacement === '') throw new Error('整篇替换内容为空');
        text = replacement;
        break;
      }
      default:
        throw new Error('不支持的修改操作');
    }
  }
  return stampUpdatedAt(normalizeNewlines(text).replace(/\s*$/, '\n'));
}
