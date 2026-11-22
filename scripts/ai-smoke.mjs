/** AI service smoke test with a fake model stream, no network. */
import assert from 'node:assert/strict';
import { askAi, aiStatus, proposeEdit } from '../host/ai.mjs';

let checks = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  checks += 1;
};

function makeCtx(finishKind = 'stop', reply = '先看边界，再看复杂度。') {
  const calls = [];
  const llm = {
    async *stream(options) {
      calls.push(options);
      yield { type: 'block-start', index: 0, blockType: 'text' };
      yield { type: 'text-delta', index: 0, text: reply };
      yield {
        type: 'finish',
        reason:
          finishKind === 'error'
            ? { kind: 'error', failure: { code: 'RATE_LIMIT', message: 'slow down' } }
            : { kind: 'stop' },
      };
    },
  };
  const selection = { provider: 'test', model: 'test-model', reasoningEffort: 'low' };
  return {
    calls,
    ctx: {
      get(name) {
        if (name === 'llm') return llm;
        if (name === 'agentDefaultModel') return { currentSelection: () => selection };
        return undefined;
      },
    },
  };
}

const status = aiStatus(makeCtx().ctx);
ok(status.available === true && status.model === 'test-model', 'status reads the default model');

const first = makeCtx();
const answer = await askAi(first.ctx, {
  question: '为什么这里用哈希表？',
  note: { title: '1. 两数之和', content: '## 解题思路\n用哈希表。' },
});
ok(answer.ok === true && answer.text.includes('边界'), 'answer is assembled from text deltas');
ok(first.calls[0].system.includes('1. 两数之和'), 'note context is sent as system context');
ok(first.calls[0].messages.length === 1 && first.calls[0].messages[0].content[0].text.includes('哈希表'), 'question is sent');

const follow = makeCtx();
await askAi(follow.ctx, {
  question: '继续',
  messages: [{ role: 'assistant', content: '上一轮回答' }],
  note: { title: '1. 两数之和', content: '## 题目描述\nx' },
});
ok(
  follow.calls[0].messages[0].source?.kind === 'model' && follow.calls[0].messages[0].id,
  'assistant history carries the required model source and id',
);

const original = '---\nid: "1"\ntitle: "两数之和"\nslug: "two-sum"\nsource: "https://leetcode.cn/problems/two-sum/"\ntags: 数据结构与算法-leetcode\n---\n\n# 1. 两数之和\n\n## 解题方法\n\n### 方法一\n\n**思路**：待补充\n\n```cpp\nint x;\n```\n\n**复杂度分析**：待补充\n';
const edit = makeCtx(
  'stop',
  JSON.stringify({
    summary: '补全方法思路和复杂度',
    operations: [
      { op: 'set_method_idea', method: 1, value: '用哈希表。' },
      { op: 'set_method_complexity', method: 1, value: '时间 O(n)，空间 O(n)' },
    ],
  }),
);
const edited = await proposeEdit(edit.ctx, {
  question: '补全思路和复杂度',
  note: { title: '1. 两数之和', content: original },
});
ok(edited.ok === true && edited.operations.length === 2, 'edit proposal returns structured operations');
ok(edited.content.includes('source: "https://leetcode.cn/problems/two-sum/"'), 'edit preserves frontmatter source');
ok(edited.content.includes('**思路**：用哈希表。') && edited.content.includes('**复杂度分析**：时间 O(n)，空间 O(n)'), 'edit only patches requested method fields');
ok(edit.calls[0].system.includes('局部编辑助手'), 'partial edit prompt is used');

const failing = makeCtx('error');
let message = '';
try {
  await askAi(failing.ctx, { question: 'test', note: { title: 'x' } });
} catch (error) {
  message = error.message;
}
ok(message.includes('频繁') || message.includes('slow down'), 'rate limit failure is explained');

console.log(`ai smoke: ${checks} checks passed`);
