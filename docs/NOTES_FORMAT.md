# 笔记格式 / Note format

复习题库就是普通 Markdown 文件。插件生成的文件带一小段 YAML front matter，
但解析器并不要求它：旧的、手写的、从别处复制来的笔记只要包含标题和几个正文段落，
也能直接显示。打开没有 front matter 的笔记时，页面会提示补全格式，可以一键迁移，
也可以让 AI 补全或查看标准模板。如果 front matter 前还残留旧的 `title/date/tags/categories`
块，一键修复会删除该块，保留正文和代码。

The review bank is plain Markdown. Generated notes include a small YAML front
matter, but the parser is deliberately forgiving: copied or hand-written notes
without front matter still show up.

## 推荐格式 / Recommended shape

````markdown
---
id: "206"
title: "反转链表"
slug: "reverse-linked-list"
difficulty: "简单"
categories:
  - 链表
  - 递归
tags: 数据结构与算法-leetcode
hot100: true
updatedAt: "2026-11-21T10:00:00.000Z"
source: "https://leetcode.cn/problems/reverse-linked-list/"
---

# 206. 反转链表

> 难度：简单 ｜ 分类：链表、递归 ｜ Hot 100：是

## 题目描述

给你单链表的头节点 head，请你反转链表，并返回反转后的链表。

## 解题方法

### 方法一

**思路**：用 prev 指针迭代反转，每一步先保存 next。

```python
class Solution:
    def reverseList(self, head):
        prev = None
        while head:
            head.next, prev, head = prev, head, head.next
        return prev
```

**复杂度分析**：时间 O(n)，空间 O(1)。

### 方法二

**思路**：递归到链表尾部，再逐层把 next 指回前一个节点。

```python
class Solution:
    def reverseList(self, head):
        if not head or not head.next:
            return head
        node = self.reverseList(head.next)
        head.next.next = head
        head.next = None
        return node
```

**复杂度分析**：时间 O(n)，空间 O(n)。
````

## 字段 / Fields

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 否 | 题号；也可以从 `# 206. 标题` 读取 |
| `title` | 否 | 标题；没有时从第一个一级标题读取 |
| `slug` | 否 | LeetCode titleSlug，用于匹配已有笔记 |
| `difficulty` | 否 | `简单` / `中等` / `困难`，也接受 `Easy` / `Medium` / `Hard` |
| `categories` | 否 | 字符串数组；也接受 `分类：链表、递归` |
| `tags` | 否 | 插件生成时固定为 `数据结构与算法-leetcode` |
| `hot100` | 否 | `true` / `false`；也接受 `Hot100：是` |
| `updatedAt` | 否 | ISO 时间；没有时用文件修改时间 |
| `source` | 否 | 原题链接 |
| `## 题目描述` | 否 | 题目描述正文；新建笔记时自动写入 |

## 解析规则 / Parsing rules

- 标题：第一个 `# …` 一级标题，支持 `# 206. 反转链表`、`# 206 反转链表`。
- 元信息：front matter 优先；否则读取正文前 80 行里的旧 metadata 块或 `分类：`、`难度：`、`Hot100：`。
- 标题/题号：front matter → 旧 metadata → `#` 标题 → 文件名；都没有时会提示补全，不会用 `note` 冒充标题。
- 修复时会补全固定的 H1 标题和 `> 难度：… ｜ 分类：… ｜ Hot 100：…` 提示行；已有的保留，不重复插入。
- 题目描述：`## 题目描述`；插件新建笔记时会自动写入。
- 解题方法：`## 解题方法` / `## 解法`，下面用 `### 方法一`、`### 方法二` 分多个方法；
  每种方法用自己的 `**思路**：…` 说明，也兼容每个方法直接写成 `## 方法一：…`。
- 旧的 `## 解题思路` 仍可读取，但新建笔记不再生成这个顶层段落。
- 方法复杂度：方法内的 `**复杂度分析**：…`，和 `**思路**：…` 同级。
- 旧的顶层 `## 复杂度分析` 仍可读取，但新建笔记会把复杂度写在对应方法里。
- 代码：方法里的第一个 fenced code block（``` 围起来的部分）。
- 备注：`## 备注` / `## 总结` / `## 复盘`。
- 换行：支持 UTF-8 的 LF 和 Windows CRLF。

## 文件名 / File names

生成时使用 `0001-two-sum.md` 这样的名字，方便排序和跨平台同步。已有文件不会被
自动改名的逻辑覆盖：加入复习时按题号查找，找到就追加方法，找不到才新建。

## 限制 / Limits

- 读取上限 2 MB，保存上限 4 MB。
- 只读取配置目录内、扩展名为 `.md` 的文件；递归深度最多 3 层，最多 1500 个文件。
- 删除是直接删除文件，没有回收站。
