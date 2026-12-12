# Changelog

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
