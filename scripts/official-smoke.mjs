/** Official-run parsing smoke test with a mocked LeetCode transport. */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const home = mkdtempSync(join(tmpdir(), 'dsh-lc-official-'));
const reviewDir = join(home, 'notes');
mkdirSync(reviewDir, { recursive: true });
writeFileSync(
  join(home, 'config.json'),
  JSON.stringify({ reviewDir, site: 'leetcode.cn', session: 'session-value', csrf: 'csrf-value' }),
  'utf8',
);
process.env.LEETCODE_NOTEBOOK_HOME = home;

const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options = {}) => {
  const text = String(url);
  if (text.endsWith('/graphql/')) {
    const body = JSON.parse(options.body || '{}');
    if (String(body.query).includes('studyPlanV2Detail')) {
      return new Response(
        JSON.stringify({
          data: {
            studyPlanV2Detail: {
              name: 'LeetCode 热题 100',
              questionNum: 1,
              planSubGroups: [
                {
                  name: '哈希',
                  questions: [
                    {
                      questionFrontendId: '1',
                      title: 'Two Sum',
                      translatedTitle: '两数之和',
                      titleSlug: 'two-sum',
                      difficulty: 'EASY',
                      paidOnly: false,
                      topicTags: [{ name: 'Array', nameTranslated: '数组', slug: 'array' }],
                    },
                  ],
                },
              ],
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({
        data: {
          question: {
            questionId: '1',
            questionFrontendId: '1',
            title: 'Two Sum',
            translatedTitle: '两数之和',
            titleSlug: 'two-sum',
            difficulty: 'Easy',
            content: '<p>Find two numbers.</p>',
            translatedContent: '<p>找到两个数。</p>',
            codeSnippets: [{ lang: 'JavaScript', langSlug: 'javascript', code: 'var twoSum = function(nums, target) {};' }],
            sampleTestCase: '[2,7,11,15]\n9',
            exampleTestcases: '[2,7,11,15]\n9',
            jsonExampleTestcases: '["[2,7,11,15]\\n9"]',
            metaData: JSON.stringify({
              name: 'twoSum',
              params: [
                { name: 'nums', type: 'integer[]' },
                { name: 'target', type: 'integer' },
              ],
              return: { type: 'integer[]' },
            }),
            hints: [],
            topicTags: [{ name: 'Array', translatedName: '数组', slug: 'array' }],
          },
        },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }
  if (text.includes('/interpret_solution/')) {
    const id = globalThis.__wrongOfficialRun ? 'run-wrong' : 'run-1';
    return new Response(JSON.stringify({ interpret_id: id }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (text.includes('/problems/two-sum/submit/')) {
    return new Response(JSON.stringify({ submission_id: 'submit-1' }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (text.includes('/submissions/detail/submit-1/check/')) {
    return new Response(
      JSON.stringify({
        state: 'SUCCESS',
        status_code: 11,
        status_msg: '解答错误',
        total_correct: 1,
        total_testcases: 5,
        full_compile_error: null,
        runtime_error: null,
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }
  if (text.includes('/submissions/detail/run-wrong/check/')) {
    return new Response(
      JSON.stringify({
        state: 'SUCCESS',
        status_code: 10,
        status_msg: 'Accepted',
        code_answer: ['[0]'],
        expected_code_answer: ['[0,1]'],
        compare_result: '0',
        run_success: false,
        status_runtime: '0 ms',
        status_memory: 0,
        total_correct: 0,
        total_testcases: 1,
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }
  if (text.includes('/submissions/detail/run-1/check/')) {
    return new Response(
      JSON.stringify({
        state: 'SUCCESS',
        status_code: 10,
        status_msg: '通过',
        code_answer: ['[0,1]'],
        expected_code_answer: ['[0,1]'],
        compare_result: '1',
        status_runtime: '2 ms',
        status_memory: 10485760,
        total_correct: 1,
        total_testcases: 1,
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }
  throw new Error(`unexpected fetch: ${text}`);
};

let checks = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  checks += 1;
};

try {
  const { runOfficial, submitOfficial, judgeExamples } = await import('../host/leetcode.mjs');
  const result = await runOfficial({
    slug: 'two-sum',
    lang: 'javascript',
    code: 'var twoSum = function(nums, target) { return [0,1]; };',
    dataInput: '[2,7,11,15]\n9',
  });
  ok(result.ok === true, 'official run returns ok');
  ok(result.passed === true && result.statusCode === 10, 'accepted status is parsed');
  ok(result.output[0] === '[0,1]' && result.expected[0] === '[0,1]', 'answers are parsed');
  ok(result.runtime === '2 ms' && result.memory === '10.0 MB', 'runtime and memory are parsed');

  globalThis.__wrongOfficialRun = true;
  const wrong = await runOfficial({
    slug: 'two-sum',
    lang: 'javascript',
    code: 'var twoSum = function(nums, target) { return [0]; };',
    dataInput: '[2,7,11,15]\n9',
  });
  ok(wrong.passed === false && wrong.compare === '0', 'failed compare_result overrides status_code 10');
  delete globalThis.__wrongOfficialRun;

  const submitted = await submitOfficial({
    slug: 'two-sum',
    lang: 'javascript',
    code: 'var twoSum = function(nums, target) { return [0]; };',
  });
  ok(submitted.kind === 'submit' && submitted.passed === false && submitted.totalCorrect === 1, 'full submit reports a wrong answer');

  const examples = await judgeExamples({
    slug: 'two-sum',
    lang: 'javascript',
    code: 'var twoSum = function(nums, target) { return [0,1]; };',
  });
  ok(examples.kind === 'examples' && examples.passed === true && examples.totalCases === 1, 'example judging does not create a submission');

  console.log(`official smoke: ${checks} checks passed`);
} finally {
  globalThis.fetch = originalFetch;
  try {
    rmSync(home, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
}
