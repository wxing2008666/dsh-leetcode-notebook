/**
 * Route-level smoke test with a fake Host context. It exercises the same
 * handlers the page calls, without touching the user's real review folder.
 */
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const home = mkdtempSync(join(tmpdir(), 'dsh-lc-routes-'));
const reviewDir = join(home, 'notes');
mkdirSync(reviewDir, { recursive: true });
writeFileSync(
  join(home, 'config.json'),
  JSON.stringify({
    version: 1,
    reviewDir,
    site: 'leetcode.cn',
    session: '',
    csrf: '',
  }),
  'utf8',
);
process.env.LEETCODE_NOTEBOOK_HOME = home;

const { registerRoutes, ROUTE_PREFIX } = await import('../host/routes.mjs');

const routes = new Map();
const ctx = {
  connection: {
    fetch: {
      register(route) {
        assert.ok(route.path.startsWith(ROUTE_PREFIX));
        routes.set(`${route.methods.join(',')}:${route.path}`, route.fetch);
        return () => routes.delete(`${route.methods.join(',')}:${route.path}`);
      },
    },
  },
  get() {
    return undefined;
  },
  effect() {
    return () => {};
  },
};

const dispose = registerRoutes(ctx);
assert.equal(routes.size > 10, true, 'routes were registered');
let checks = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  checks += 1;
};

async function call(method, path, body) {
  const url = `http://localhost${ROUTE_PREFIX}${path}`;
  const init = { method };
  if (body !== undefined) {
    init.headers = { 'content-type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const request = new Request(url, init);
  const handler = routes.get(`${method}:${ROUTE_PREFIX}${path.split('?')[0]}`);
  assert.ok(handler, `route ${method} ${path}`);
  const response = await handler(request);
  const payload = await response.json();
  return { response, payload };
}

try {
  const state = await call('GET', '/state');
  ok(state.payload.reviewDir === reviewDir, 'state returns configured review dir');
  ok(state.payload.ai.available === false, 'AI is reported unavailable without services');

  const nextDir = join(home, 'notes-2');
  const changed = await call('POST', '/config', { reviewDir: nextDir, site: 'leetcode.cn' });
  ok(changed.payload.reviewDir === nextDir, 'config route changes the review dir');

  mkdirSync(nextDir, { recursive: true });
  writeFileSync(
    join(nextDir, '0100-same-tree.md'),
    [
      '# 100. 相同的树',
      '',
      '> 难度：简单 ｜ 分类：二叉树 ｜ Hot 100：是',
      '',
      '## 解题方法',
      '',
      '### 方法一',
      '',
      '**思路**：待补充',
    ].join('\n'),
    'utf8',
  );
  const normalized = await call('POST', '/review/normalize', { name: '0100-same-tree.md' });
  ok(normalized.payload.changed === true, 'normalize reports a change');
  ok(normalized.payload.note.hasFrontmatter === true && normalized.payload.content.includes('id: "100"'), 'normalize adds frontmatter and id');
  unlinkSync(join(nextDir, '0100-same-tree.md'));

  const list = await call('GET', '/review/list');
  ok(list.payload.ok === true && list.payload.total === 0, 'review list starts empty');

  const created = await call('POST', '/review/create', {
    problem: {
      id: '206',
      title: '反转链表',
      slug: 'reverse-linked-list',
      difficulty: '简单',
      tags: ['链表'],
      hot100: true,
      url: 'https://leetcode.cn/problems/reverse-linked-list/',
    },
    code: 'var reverseList = function(head) { return head; };',
    language: 'javascript',
    methodIdea: '练习方法思路。',
    description: '题目描述内容。',
    complexity: '时间 O(n)，空间 O(1)。',
  });
  ok(created.payload.ok === true && created.payload.created === true, 'review create writes a note');
  ok(created.payload.name === '0206-reverse-linked-list.md', 'file name is canonical');
  ok(created.payload.content.includes('tags: 数据结构与算法-leetcode'), 'created note includes the fixed tag');
  ok(created.payload.content.includes('## 题目描述'), 'created note includes the problem description');
  ok(!created.payload.content.includes('## 解题思路'), 'created note has no top-level idea section');
  ok(created.payload.content.includes('**复杂度分析**：时间 O(n)，空间 O(1)。'), 'complexity is nested in the method');
  ok(!created.payload.content.includes('\n## 复杂度分析'), 'created note has no top-level complexity section');

  const list2 = await call('GET', '/review/list');
  ok(list2.payload.total === 1 && list2.payload.hot100 === 1, 'created note is listed and marked hot');

  const file = await call('GET', `/review/file?name=${encodeURIComponent(created.payload.name)}`);
  ok(file.payload.note.id === '206' && file.payload.note.methods.length === 1, 'note file parses');

  const saved = await call('POST', '/review/save', {
    name: created.payload.name,
    content: file.payload.content.replace('练习方法思路。', '编辑后的方法思路。'),
  });
  ok(saved.payload.content.includes('编辑后的方法思路。'), 'saved edit is reflected');

  const appended = await call('POST', '/review/append', {
    name: created.payload.name,
    methodTitle: '方法二：递归',
    code: 'var reverseList = function(head) { return head; };',
    language: 'javascript',
    methodIdea: '递归到尾部。',
    description: '这段描述已存在，不应重复。',
  });
  ok(appended.payload.note.methods.length === 2, 'append adds a method');

  const createdAgain = await call('POST', '/review/create', {
    problem: {
      id: '206',
      title: '反转链表',
      slug: 'reverse-linked-list',
      difficulty: '简单',
      tags: ['链表'],
      hot100: true,
    },
    code: 'var reverseList = function(head) { return head; };',
    language: 'javascript',
  });
  ok(createdAgain.payload.existed === true && createdAgain.payload.appended === true, 'same problem appends instead of overwriting');
  ok(createdAgain.payload.note.methods.length === 3, 'auto-numbered append adds a third method');
  ok(createdAgain.payload.note.methods[2].title.includes('方法3'), 'method title is auto-numbered');

  const escaped = await call('POST', '/review/save', { name: '../escape.md', content: '# no' });
  ok(escaped.payload.ok === false, 'route rejects path traversal');

  console.log(`route smoke: ${checks} checks passed`);
} finally {
  dispose();
  try {
    rmSync(home, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
}
