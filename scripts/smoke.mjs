/**
 * Dependency-free smoke test for the Host half. It never calls LeetCode.
 *
 *   node scripts/smoke.mjs
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

import {
  appendMethodMarkdown,
  applyEditOperations,
  createNoteMarkdown,
  ensureDescriptionMarkdown,
  ensureTagMarkdown,
  parseNote,
  readReviewNote,
  saveReviewNote,
  scanReviewDir,
  serializeNote,
} from '../host/review.mjs';
import { parseDataInput, parseMeta, runLocal } from '../host/runner.mjs';

const root = mkdtempSync(join(tmpdir(), 'dsh-leetcode-notebook-test-'));
let checks = 0;

function ok(condition, message) {
  assert.ok(condition, message);
  checks += 1;
}

try {
  const canonical = serializeNote({
    id: '1',
    title: '两数之和',
    slug: 'two-sum',
    difficulty: '简单',
    categories: ['数组', '哈希表'],
    hot100: true,
    idea: '用哈希表记录已经遍历过的值。',
    complexity: '时间 O(n)，空间 O(n)。',
    source: 'https://leetcode.cn/problems/two-sum/',
    methods: [
      {
        title: '方法一：一次遍历',
        code: 'var twoSum = function(nums, target) {\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (map.has(need)) return [map.get(need), i];\n    map.set(nums[i], i);\n  }\n};',
        language: 'javascript',
      },
    ],
  });
  const parsed = parseNote(canonical, '0001-two-sum.md');
  ok(parsed.id === '1', 'id is parsed');
  ok(parsed.title === '两数之和', 'title is parsed');
  ok(parsed.hot100 === true, 'hot100 is parsed');
  ok(parsed.categories.includes('哈希表'), 'categories are parsed');
  ok(parsed.methods.length === 1 && parsed.methods[0].code.includes('new Map'), 'method code is parsed');

  const crlf = parseNote(canonical.replace(/\n/g, '\r\n'), '0001-two-sum.md');
  ok(crlf.id === '1' && crlf.categories.includes('哈希表') && crlf.difficulty === '简单', 'CRLF notes are parsed');

  const loose = parseNote(
    [
      '# 206. 反转链表',
      '',
      '分类：链表、递归',
      '难度：简单',
      'Hot100：是',
      '',
      '## 解题思路',
      '',
      '迭代反转指针。',
      '',
      '## 解题方法',
      '',
      '### 方法一：迭代',
      '',
      '```python',
      'class Solution:',
      '    def reverseList(self, head):',
      '        prev = None',
      '        while head:',
      '            head.next, prev, head = prev, head, head.next',
      '        return prev',
      '```',
      '',
      '## 复杂度分析',
      '',
      '- 时间 O(n)',
      '- 空间 O(1)',
    ].join('\n'),
    '206-reverse-linked-list.md',
  );
  ok(loose.id === '206', 'loose id is parsed');
  ok(loose.title === '反转链表', 'loose title is parsed');
  ok(loose.categories.join(',') === '链表,递归', 'loose categories are parsed');
  ok(loose.hot100 === true, 'loose hot100 is parsed');
  ok(loose.methods[0].language === 'python', 'loose code fence language is parsed');
  ok(loose.complexity.includes('O(n)'), 'loose complexity is parsed');

  const separateMethods = parseNote(
    ['# 94. 二叉树的中序遍历', '', '## 方法一：递归', '', '左-根-右。', '', '## 方法二：栈', '', '手动维护栈。'].join('\n'),
    '94-binary-tree-inorder-traversal.md',
  );
  ok(separateMethods.methods.length === 2, 'separate ## 方法 sections are both parsed');
  const separateAppended = parseNote(
    appendMethodMarkdown(
      ['# 94. 二叉树的中序遍历', '', '## 方法一：递归', '', '左-根-右。', '', '## 复杂度分析', '', 'O(n)'].join('\n'),
      { title: '迭代', code: 'function inorderTraversal(root) { return []; }', language: 'javascript' },
    ),
    '94-binary-tree-inorder-traversal.md',
  );
  ok(separateAppended.methods.length === 2, 'append preserves separate ## 方法 sections');
  ok(separateAppended.methods[1].title.includes('迭代'), 'append adds a separate method heading');

  const created = createNoteMarkdown({
    problem: { id: '206', title: '反转链表', slug: 'reverse-linked-list', difficulty: '简单', tags: ['链表'], hot100: true, url: 'https://leetcode.cn/problems/reverse-linked-list/' },
    code: 'var reverseList = function(head) { return head; };',
    language: 'javascript',
    methodIdea: '练习方法思路。',
    description: '给你单链表的头节点 head，请你反转链表。',
    complexity: '时间 O(n)，空间 O(1)。',
  });
  ok(created.includes('tags: 数据结构与算法-leetcode'), 'frontmatter carries the fixed LeetCode tag');
  ok(created.includes('## 题目描述'), 'problem description is saved');
  ok(!created.includes('## 解题思路'), 'top-level idea section is not generated');
  ok(created.includes('**思路**：练习方法思路。'), 'method idea is saved with its method');
  ok(created.includes('**复杂度分析**：时间 O(n)，空间 O(1)。'), 'complexity is saved inside the method');
  ok(!created.includes('\n## 复杂度分析'), 'new notes do not add a top-level complexity section');
  const appended = appendMethodMarkdown(created, {
    title: '方法二：递归',
    code: 'var reverseList = function(head) { return head; };',
    language: 'javascript',
    idea: '递归到尾部再回指。',
  });
  const appendedNote = parseNote(appended, '206-reverse-linked-list.md');
  ok(appendedNote.methods.length === 2, 'append adds a second method');
  ok(appendedNote.methods[1].title.includes('递归'), 'appended title is preserved');
  ok(appendedNote.methods[0].idea.includes('练习方法思路'), 'method idea is parsed from the method body');
  ok(appendedNote.methods[0].complexity.includes('O(n)'), 'method complexity is parsed from the method body');

  const tagged = ensureTagMarkdown('---\nid: "1"\ntitle: "x"\n---\n\n# x\n');
  ok(tagged.includes('tags: 数据结构与算法-leetcode'), 'existing notes gain the fixed tag on save');
  ok(ensureTagMarkdown(tagged) === tagged, 'existing tag is not duplicated');

  const partial = applyEditOperations(
    [
      '---',
      'id: "1"',
      'title: "两数之和"',
      'slug: "two-sum"',
      'source: "https://leetcode.cn/problems/two-sum/"',
      'tags: 数据结构与算法-leetcode',
      '---',
      '',
      '# 1. 两数之和',
      '',
      '## 题目描述',
      '',
      '原描述',
      '',
      '## 解题方法',
      '',
      '### 方法一',
      '',
      '**思路**：待补充',
      '',
      '```cpp',
      'old code',
      '```',
      '',
      '**复杂度分析**：待补充',
    ].join('\n'),
    [
      { op: 'set_method_idea', method: 1, value: '用哈希表。' },
      { op: 'set_method_complexity', method: 1, value: 'O(n)' },
      { op: 'set_method_code', method: 1, language: 'cpp', code: 'new code' },
    ],
    '补全思路和复杂度',
  );
  ok(partial.includes('source: "https://leetcode.cn/problems/two-sum/"'), 'partial edit keeps unrelated frontmatter');
  ok(partial.includes('**思路**：用哈希表。') && partial.includes('**复杂度分析**：O(n)'), 'partial edit replaces labels');
  ok(partial.includes('new code') && !partial.includes('old code'), 'partial edit replaces only the code fence');

  const titled = applyEditOperations(partial, [{ op: 'set_title', value: '新标题' }], '只修改标题');
  ok(titled.includes('title: "新标题"') && titled.includes('# 1. 新标题'), 'title edit updates frontmatter and heading');
  ok(titled.includes('source: "https://leetcode.cn/problems/two-sum/"') && titled.includes('new code'), 'title edit preserves unrelated content');

  const missingId = [
    '---',
    'title: "相同的树"',
    'difficulty: "简单"',
    'categories:',
    '  - 二叉树',
    'tags: 数据结构与算法-leetcode',
    'hot100: true',
    '---',
    '',
    '# 相同的树',
    '',
    '## 解题方法',
    '',
    '### 方法一',
    '',
    '**思路**：待补充',
  ].join('\n');
  const withId = applyEditOperations(missingId, [{ op: 'set_id', value: '100' }], '补充题号');
  ok(withId.includes('id: "100"') && withId.includes('# 100. 相同的树'), 'id edit adds frontmatter id and updates heading');

  const legacy = [
    '# 1. 两数之和',
    '',
    '> 难度：简单 ｜ 分类：数组 ｜ Hot 100：是',
    '',
    '## 题目描述',
    '',
    '旧描述',
    '',
    '## 解题方法',
    '',
    '### 方法一',
    '',
    '**思路**：待补充',
    '',
    '**复杂度分析**：待补充',
  ].join('\n');
  const migrated = applyEditOperations(legacy, [{ op: 'set_method_idea', method: 1, value: '用哈希表。' }], '补全思路');
  ok(migrated.startsWith('---\n') && migrated.includes('tags: 数据结构与算法-leetcode'), 'legacy notes gain frontmatter');
  ok(migrated.includes('categories:\n  - 数组') && migrated.includes('**思路**：用哈希表。'), 'legacy metadata and edit are preserved');

  const withLegacyBlock = [
    '---',
    'id: "100"',
    'title: "相同的树"',
    'difficulty: "简单"',
    'categories:',
    '  - 二叉树',
    '  - 广度优先搜索[]',
    'tags: 数据结构与算法-leetcode',
    'hot100: true',
    '---',
    '',
    'title: 相同的树',
    '',
    'date: 2025-04-24',
    '',
    'tags:',
    '- 二叉树',
    '',
    'categories:',
    '- 数据结构与算法',
    '',
    '-----',
    '',
    '# 100. 相同的树',
    '',
    '> 难度：简单 ｜ 分类：二叉树 ｜ Hot 100：是',
    '',
    '## 解题方法',
    '',
    '### 方法一',
    '',
    '**思路**：待补充',
  ].join('\n');
  ok(parseNote(withLegacyBlock, '0100-same-tree.md').hasLegacyMetadata === true, 'legacy metadata block is detected');
  const cleaned = applyEditOperations(withLegacyBlock, [{ op: 'set_method_idea', method: 1, value: '用递归。' }], '补全思路');
  ok(!cleaned.includes('广度优先搜索[]') && cleaned.includes('广度优先搜索'), 'category brackets are cleaned in frontmatter');
  ok(!cleaned.includes('date: 2025-04-24') && !cleaned.includes('title: 相同的树\n\ndate'), 'legacy metadata block is removed');
  ok(cleaned.includes('# 100. 相同的树') && cleaned.includes('> 难度：简单 ｜ 分类：二叉树、广度优先搜索 ｜ Hot 100：是'), 'heading and metadata hint stay in sync');
  ok(cleaned.includes('**思路**：用递归。'), 'body is preserved after metadata cleanup');

  const badGenerated = [
    '---',
    'title: "note"',
    'difficulty: "未标注"',
    'categories: []',
    'tags: 数据结构与算法-leetcode',
    'hot100: false',
    '---',
    '',
    'title: 对称二叉树',
    '',
    'date: 2025-04-24',
    '',
    'tags:',
    '',
    '- 二叉树',
    '',
    'categories:',
    '',
    '- 数据结构与算法',
    '',
    '------',
    '',
    '给你一个二叉树的根节点 root，检查它是否轴对称。',
    '',
    '------',
    '',
    '**方法一：递归**：',
  ].join('\n');
  const repaired = applyEditOperations(badGenerated, [{ op: 'set_id', value: '101' }], '补充题号', '101对称二叉树.md');
  ok(repaired.includes('id: "101"') && repaired.includes('title: "对称二叉树"'), 'legacy title repairs a bad generated title');
  ok(repaired.includes('categories:\n  - 二叉树') && !repaired.includes('- 数据结构与算法'), 'legacy tags become categories and old metadata is removed');
  ok(repaired.includes('# 101. 对称二叉树') && repaired.includes('> 难度：未标注 ｜ 分类：二叉树 ｜ Hot 100：否'), 'missing heading and metadata hint are generated');
  ok(repaired.includes('给你一个二叉树的根节点 root') && !repaired.includes('date: 2025-04-24'), 'description remains and legacy metadata is gone');

  const idOnly = parseNote('正文内容。', '101.md');
  ok(idOnly.id === '101' && idOnly.title === '' && idOnly.needsInfo === true, 'id-only filename still asks for a title');

  const filenameTitle = parseNote('正文内容。', '对称二叉树.md');
  ok(filenameTitle.title === '对称二叉树' && filenameTitle.needsInfo === false, 'filename provides a title fallback');

  const chineseLegacy = parseNote('题号：104\n题目：二叉树的最大深度\n难度：简单\n', 'note.md');
  ok(chineseLegacy.id === '104' && chineseLegacy.title === '二叉树的最大深度', 'legacy metadata accepts Chinese field names');

  const filenameRepair = applyEditOperations(
    '---\ntitle: "note"\ncategories: []\n---\n\n给你一棵二叉树。\n',
    [{ op: 'set_title', value: '对称二叉树' }],
    '补全',
    '101对称二叉树.md',
  );
  ok(filenameRepair.includes('id: "101"') && filenameRepair.includes('title: "对称二叉树"'), 'filename repairs missing id and placeholder title');
  ok(filenameRepair.includes('# 101. 对称二叉树') && filenameRepair.includes('> 难度：未标注'), 'filename repair also builds heading and hint');

  const sparse = applyEditOperations('---\ntitle: "两数之和"\n---\n\n## 解题方法\n\n### 方法一\n', [{ op: 'set_title', value: '两数之和' }], '补全');
  ok(sparse.includes('tags: 数据结构与算法-leetcode') && sparse.includes('difficulty: "未标注"'), 'sparse frontmatter gains canonical fields');
  ok(sparse.includes('categories:\n  - 未分类') && sparse.includes('hot100: false'), 'sparse frontmatter gains categories and hot100');

  const recoveredDifficulty = applyEditOperations(
    '---\ntitle: "二叉树的所有路径"\ndifficulty: "未标注"\n---\n\n# 257. 二叉树的所有路径\n\n> 难度：简单 ｜ 分类：二叉树 ｜ Hot 100：否\n\n描述\n',
    [{ op: 'set_id', value: '257' }],
    '补全',
    '257二叉树的所有路径.md',
  );
  ok(recoveredDifficulty.includes('difficulty: "简单"') && !recoveredDifficulty.includes('difficulty: "未标注"'), 'body difficulty repairs an unknown frontmatter difficulty');
  ok(recoveredDifficulty.includes('> 难度：简单'), 'repaired hint uses the recovered difficulty');

  const orphan = applyEditOperations(
    '---\ntitle: "二叉树的所有路径"\n---\n\n# 257. 二叉树的所有路径\n\n> 难度：未标注 ｜ 分类：二叉树 ｜ Hot 100：否\n\n法\n\n------\n\n描述\n',
    [{ op: 'set_id', value: '257' }],
    '补全',
    '257二叉树的所有路径.md',
  );
  ok(!/\n法\n/.test(orphan) && orphan.includes('------'), 'orphan heading fragment is removed');

  const prefixedCategory = applyEditOperations(
    '---\ntitle: "二叉树的最大深度"\ncategories:\n  - 数据结构与算法-二叉树\n---\n\n# 104. 二叉树的最大深度\n',
    [{ op: 'set_categories', values: ['数据结构与算法-二叉树', '数据结构与算法 - 深度优先搜索'] }],
    '整理分类',
  );
  ok(prefixedCategory.includes('categories:\n  - 二叉树\n  - 深度优先搜索'), 'category prefix is removed before writing');

  let fullRejected = false;
  try {
    applyEditOperations('# x\n', [{ op: 'replace_whole_note', content: '# y\n' }], '优化一下');
  } catch {
    fullRejected = true;
  }
  ok(fullRejected, 'whole-note replace is refused without explicit instruction');

  const withDescription = ensureDescriptionMarkdown('## 解题方法\n\n### 方法一\n\ncode', '题目描述内容');
  ok(withDescription.includes('## 题目描述\n\n题目描述内容'), 'missing description is inserted before the first section');
  ok(!ensureDescriptionMarkdown(withDescription, '另一段').includes('另一段'), 'existing description is not duplicated');

  const name = '0001-two-sum.md';
  saveReviewNote(root, name, canonical);
  const saved = readReviewNote(root, name);
  ok(saved.name === name && saved.note.id === '1', 'save/read round trip');

  const mismatch = [
    '---',
    'id: "543"',
    'title: "二叉树的直径"',
    'difficulty: "简单"',
    'categories:',
    '  - 二叉树',
    'hot100: true',
    '---',
    '',
    '# 543. 二叉树的直径',
    '',
    '> 难度：简单 ｜ 分类：二叉树 ｜ Hot 100：否',
  ].join('\n');
  saveReviewNote(root, '0543-diameter.md', mismatch);
  const synced = readReviewNote(root, '0543-diameter.md');
  ok(synced.content.includes('> 难度：简单 ｜ 分类：二叉树 ｜ Hot 100：是'), 'save synchronizes the hint with frontmatter');
  const listing = scanReviewDir(root);
  ok(listing.notes.some((item) => item.name === name && item.hot100), 'scan lists the saved note');

  let escaped = false;
  try {
    saveReviewNote(root, '../escape.md', '# nope');
  } catch {
    escaped = true;
  }
  ok(escaped, 'path traversal is rejected');

  const meta = {
    name: 'twoSum',
    params: [
      { name: 'nums', type: 'integer[]' },
      { name: 'target', type: 'integer' },
    ],
    return: { type: 'integer[]' },
  };
  const parsedMeta = parseMeta(meta);
  ok(parsedMeta.name === 'twoSum' && parsedMeta.params.length === 2, 'metadata is parsed');
  const args = parseDataInput('[2,7,11,15]\n9', parsedMeta.params);
  ok(args[0].length === 4 && args[1] === 9, 'test input is parsed');

  const jsCode = `var twoSum = function(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i += 1) {
    if (map.has(target - nums[i])) return [map.get(target - nums[i]), i];
    map.set(nums[i], i);
  }
};`;
  const jsRun = await runLocal({ lang: 'javascript', code: jsCode, dataInput: '[2,7,11,15]\n9', metaData: meta });
  ok(jsRun.ok === true, `javascript local run succeeds: ${jsRun.error || ''}`);
  ok(Array.isArray(jsRun.output) && jsRun.output[0] === 0 && jsRun.output[1] === 1, 'javascript output is correct');

  const pyCode = `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, value in enumerate(nums):
            if target - value in seen:
                return [seen[target - value], i]
            seen[value] = i
`;
  try {
    const pyRun = await runLocal({ lang: 'python3', code: pyCode, dataInput: '[2,7,11,15]\n9', metaData: meta });
    ok(pyRun.ok === true, `python local run succeeds: ${pyRun.error || ''}`);
    ok(Array.isArray(pyRun.output) && pyRun.output[0] === 0 && pyRun.output[1] === 1, 'python output is correct');
  } catch (error) {
    if (!String(error.message).includes('没有找到 Python')) throw error;
    console.log('python local run skipped: Python is not installed');
  }

  console.log(`smoke: ${checks} checks passed`);
} finally {
  try {
    rmSync(root, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
}
