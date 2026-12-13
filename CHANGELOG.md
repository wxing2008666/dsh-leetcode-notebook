# Changelog

## 0.1.19 — 2026-12-12

- The main **Run** action now sends all public examples in one `interpret_solution` request, matching LeetCode's own Run button.
- The redundant **Judge examples** button was removed; the toolbar now has only **Run** and **Submit**.

## 0.1.18 — 2026-12-12

- Judge examples spaces requests between cases and reports LeetCode HTTP 429 as a clear rate-limit message instead of a generic failure.

## 0.1.17 — 2026-12-12

- Add **Judge examples**: runs every public example through LeetCode's `interpret_solution` without creating a submission record.
- Full hidden-test judging remains available through **Submit** and creates a normal LeetCode submission.

## 0.1.16 — 2026-12-12

- Fix the Practice page blank screen caused by the Submit button referencing a callback that was not passed into the code panel.

## 0.1.15 — 2026-12-12

- Add a separate **Submit** action that sends the code to LeetCode's full judge and reports wrong answers across all tests.
- The existing **Run** action is explicitly a current-test-case check and now shows that limitation in its result.

## 0.1.14 — 2026-12-12

- Official judging now treats `compare_result` and `total_correct` as authoritative, so a wrong answer with `status_code=10` is reported as failed.

## 0.1.13 — 2026-12-12

- Category values such as `数据结构与算法-二叉树` are reduced to `二叉树`; the redundant `数据结构与算法` prefix is removed.

## 0.1.12 — 2026-12-12

- Saving a note now synchronizes the difficulty/category/Hot 100 hint with frontmatter, so manual edits and older files cannot stay contradictory.
- The AI panel's Chat / Edit switch stays on one line in narrow panels.

## 0.1.11 — 2026-12-12

- The difficulty/category/Hot 100 hint line is synchronized with frontmatter during repair, so the file cannot keep contradictory values.
- One-click repair always checks the public LeetCode metadata by id, correcting either a stale frontmatter value or a stale hint.

## 0.1.10 — 2026-12-12

- The reader no longer repeats the difficulty/category/Hot 100 hint line below the title; it remains in the Markdown file as the fixed format.

## 0.1.9 — 2026-12-12

- Notes that use bold paragraphs such as `**方法一：深度优先搜索**` as method headings are now parsed as methods, including their idea, code, and complexity.
- AI method edits recognize the same bold-heading shape and replace existing `思路及算法` / `思路及方法` fields instead of adding a duplicate.

## 0.1.8 — 2026-12-12

- Markdown code fences with language names such as `c++`, `c#`, and `objective-c` now render as code instead of being parsed as plain text.

## 0.1.7 — 2026-12-12

- One-click repair now looks up both difficulty and the Hot 100 flag by id when the note is missing either value.

## 0.1.6 — 2026-12-12

- When repair still leaves `未标注` but the note has an id, the plugin looks up the public LeetCode metadata and fills the difficulty.

## 0.1.5 — 2026-12-12

- A non-placeholder body difficulty (for example `> 难度：简单`) is preferred over a stale `未标注` frontmatter value.
- Orphan heading fragments such as a leftover `法` before a separator are cleaned during repair.

## 0.1.4 — 2026-12-12

- Repair recovers `title`, `id`, `categories`, `difficulty`, and `hot100` from legacy metadata blocks, including notes with no markdown heading.
- Title and id fall back through frontmatter, legacy metadata, H1, and filename; if none can provide a title, the note prompts for one instead of showing `note`.
- Repair fills missing canonical fields and generates the H1 title plus the difficulty/category/Hot 100 hint line, while preserving an existing heading and hint.
- Legacy Chinese field names such as `题目：` and `题号：` are recognized.
- Format cleanup is available from the format banner for both missing frontmatter and leftover legacy metadata.

## 0.1.3 — 2026-12-12

- Existing frontmatter categories ending in `[]` are cleaned, not only newly set categories.
- A leftover legacy metadata block is detected and removed when the format is repaired; the body and code are preserved.

## 0.1.2 — 2026-12-12

- AI edit supports adding or changing the problem id, including notes whose heading has no number.
- Category names accidentally ending in `[]` are normalized when categories are set.
- Opening a note without frontmatter now shows a format banner with one-click repair, AI repair, and a standard template.

## 0.1.1 — 2026-12-12

- AI edit now supports notes without YAML frontmatter by materializing metadata from the heading and legacy blockquote.
- Legacy combined metadata lines such as `难度：简单 ｜ 分类：数组 ｜ Hot 100：是` are parsed correctly.

## 0.1.0 — 2026-11-21

- Initial release.
- Practice the full LeetCode CN problem bank or Hot 100.
- Local JavaScript/Python3 runner and optional official LeetCode judge.
- Markdown review bank with create, import, view, edit, delete, filter, and Hot 100 filter.
- Review page groups notes by primary category and difficulty without moving files.
- New notes include the problem description; each method carries its own approach note and complexity, with automatic method numbering.
- Generated front matter includes `tags: 数据结构与算法-leetcode`.
- AI coach backed by DSH's default model, with chat and preview-before-write **partial** note editing (title, description, method idea/complexity/code, add method).
- Settings for review folder, site, and optional LeetCode cookie.
