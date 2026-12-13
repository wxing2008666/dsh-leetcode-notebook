# LeetCode Notebook

A LeetCode practice bench and a Markdown review notebook for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH). Fetch the full problem bank or Hot 100, run code in the page, and keep editable notes in a folder you own.

[English](#english) · [中文](#中文)

![LeetCode Notebook: practice on the left and a review note on the right](docs/preview.svg)

## 中文

### 功能

- **练习**：从 leetcode.cn 实时读取**全部题库**或 **Hot 100**；支持搜索、难度筛选、分页加载。
- **在页面运行代码**：官方判题（可选 LeetCode Cookie）或本地运行（JavaScript / Python3，无需登录）。
- **加入复习**：运行成功后，一键生成 Markdown 笔记；同一道题已有笔记时，可把本次解法追加为新的方法。
- **复习题库**：指定一个本地目录，页面读取目录里的 `.md` 文件，支持查看、原文编辑、保存、删除、按 Hot 100 / 分类 / 关键词筛选。
- **自带笔记兼容**：直接把自己整理的 `.md` 复制进目录，页面即可显示；解析器兼容有/无 YAML front matter 的常见写法。
- **AI 答疑**：基于当前笔记，用 DSH 当前默认模型回答问题；不会修改文件。
- **可配置**：复习目录、登录 Cookie 都在页面设置里修改；题库来自 leetcode.cn。

### 安装

需要 DSH `0.2.x` 和 Node.js 22+。

**从本地目录安装：**

1. 打开 DSH 的 **Plugins** 页面。
2. 选择 **Add plugin**，选中本目录（包含 `package.json` 的目录）。
3. 启用 **LeetCode Notebook**。
4. 点击左侧栏的笔记本图标打开页面。

也可以让 DSH 安装：

```text
plugin_manager install_bundle target=<this-directory>
```

**从 npm 安装（发布后）：**

```text
plugin_manager install_bundle target=dsh-leetcode-notebook
```

**从 GitHub 安装：**

```bash
git clone https://github.com/wxing2008666/dsh-leetcode-notebook.git
```

然后在 DSH 的 **Plugins → Add plugin** 中选择克隆下来的目录。

插件进入 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 目录后，也可以直接在 **插件市场** 搜索安装。

### 使用

#### 1. 练习

- 顶部切换 **练习 / 复习**。
- 左侧在 **全部** 和 **Hot 100** 之间切换。
- 搜索题号或标题；分类用独立的 **分类** 下拉框筛选，难度可叠加。
- 选中题目后，右侧显示题目描述和代码编辑区。
- 选择语言、选择示例或填写自定义用例，点 **运行**。

题库来源：

- **全部题库**：实时请求 `leetcode.cn` 的 `problemsetQuestionList`，不是本地硬编码题库。
- **Hot 100**：实时请求 `studyPlanV2Detail(planSlug: "top-100-liked")`。
- 题目详情、代码模板、示例用例来自 `question(titleSlug)`。
- 分类筛选映射到 LeetCode 的 topic tag（例如 `数学` → `math`），不是把中文分类当标题搜索。

Hot 100 本身只有 100 道题，因此“Hot 100 + 数学 + 困难”可能确实是 0 道；页面会提供 **在全部题库中查找** 按钮。全部题库中同样的分类和难度条件会返回完整结果。

运行模式：

| 模式 | 是否需要登录 | 说明 |
| --- | --- | --- |
| 本地运行 | 否 | 只执行代码并显示返回值，**不判对错**；支持 JavaScript / Python3。 |
| 官方运行 | 是 | 调用 LeetCode 的 `interpret_solution` 接口，只验证当前测试用例，**不代表整题通过**。 |
| 全例判题 | 是 | 跑完全部公开示例，不生成 LeetCode 提交记录；隐藏用例仍无法覆盖。 |
| 官方提交 | 是 | 调用 LeetCode 的 `submit` 接口，跑完整测试集，返回真实通过/未通过，并生成提交记录。 |

本地运行会在临时目录启动一个短生命周期子进程，设置超时；不会在 DSH 主进程里直接执行用户代码。

自定义测试用例按函数参数顺序**一行一个值**（例如 `nums`、`target` 两个参数就写两行），代码块里的示例下拉框会自动填入 LeetCode 的原始用例。

#### 2. 加入复习题库

运行成功后点 **加入复习**，填写方法思路、复杂度等。插件会把当前题目的描述、代码和分类一起保存到复习目录：

```text
0001-two-sum.md
```

如果同题号已有笔记，默认把本次代码追加成新的解法，不会覆盖原有内容。

#### 3. 复习

- 在 **复习** 页查看目录中的全部 `.md`，文件仍保存在同一个目录。
- 页面按 **主分类 → 难度** 分组展示，可折叠；主分类取题目的第一个分类。
- 支持 Hot 100、分类、难度筛选和关键词搜索。
- 点 **编辑** 可以直接编辑 Markdown 原文，保存即写回磁盘。
- 解法标题同时兼容 `### 方法一` 和 `**方法一：…**` 两种写法，旧笔记不需要手动改格式。
- 分类名会自动去掉冗余的 `数据结构与算法-` 前缀，例如 `数据结构与算法-二叉树` 会保存为 `二叉树`。
- 打开没有 YAML frontmatter 的旧笔记时，会提示补全格式；可以一键补全、让 AI 补全，或查看标准模板。修复时会清理 heading 前残留的旧 metadata 块，并补全缺少的 H1 标题和难度/分类/Hot 100 提示行；已有的标题、提示、正文和代码都会保留。
- 如果修复后难度仍是“未标注”，或 Hot 100 标记不正确，但笔记有题号，插件会尝试从 LeetCode 公共题库补全难度和 Hot 100 标记。
- 点 **AI 答疑** 打开右侧对话，可问“解释这段代码”“帮我找 bug”“还有更优解吗”。
- 页面每 15 秒、窗口重新获得焦点时刷新目录；外部编辑器保存的修改会自动出现（正在编辑时不会覆盖草稿）。

#### 4. 复习目录

默认目录：`~/LeetCode-Notes`（Windows 通常是 `C:\Users\<you>\LeetCode-Notes`）。

在 **设置 → 常规** 中修改。目录不存在时会自动创建。所有读写都限制在该目录内，拒绝 `..` 和绝对路径。

分类和难度只用于页面分组，不会移动或重命名文件。这样一道题属于多个分类、或者之后修改难度时，不会打乱文件路径、Obsidian 双链和 Git 历史。

#### 5. LeetCode 登录（可选）

只有官方判题需要。设置里填入：

- `LEETCODE_SESSION`
- `csrftoken`

获取方式：浏览器登录 LeetCode → 开发者工具 → Application → Cookies → 复制这两个值。

Cookie 保存在本机 `~/.dsh/dsh-leetcode-notebook/config.json`，文件权限尽量设为 `0600`；页面只读取“是否已配置”，不会拿到 Cookie 原文。清除登录会删除本机保存的值。

#### 6. AI 答疑

AI 使用 DSH 当前默认模型，不需要在插件里另填 API Key。若默认模型没有凭据或不可用，设置页会显示具体原因。笔记内容会随问题发送给模型提供方；插件不会把笔记写入其他位置。

AI 面板有两个模式：

- **问答**：只回答，不改文件。
- **改笔记**：告诉 AI 要修改什么（例如“补全每个方法的思路和复杂度”）。AI 只返回局部修改操作，预览里会列出要改的部分；确认 **应用到笔记** 才写入文件。

局部修改只替换指定位置，frontmatter 中的 id/title/slug/categories/tags/source 等字段、题目描述、其他方法和代码都会保留。只有你明确要求“覆盖整篇/全文重写”时，才允许整篇替换。

写入动作由用户确认，不会在后台静默修改笔记。

### Markdown 笔记格式

推荐格式（插件生成的文件就是这个形状）：

````markdown
---
id: "1"
title: "两数之和"
slug: "two-sum"
difficulty: "简单"
categories:
  - 数组
  - 哈希表
tags: 数据结构与算法-leetcode
hot100: true
updatedAt: "2026-11-21T10:00:00.000Z"
source: "https://leetcode.cn/problems/two-sum/"
---

# 1. 两数之和

> 难度：简单 ｜ 分类：数组、哈希表 ｜ Hot 100：是

## 题目描述

给定一个整数数组 nums 和一个整数目标值 target，请你在该数组中找出和为目标值的两个整数，并返回它们的数组下标。

## 解题方法

### 方法一

**思路**：用哈希表记录已经遍历过的值和下标。

```javascript
var twoSum = function(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i += 1) {
    if (map.has(target - nums[i])) return [map.get(target - nums[i]), i];
    map.set(nums[i], i);
  }
};
```

**复杂度分析**：时间复杂度 O(n)，空间复杂度 O(n)。
````

也兼容没有 front matter 的写法：标题从第一个 `#` 读取，`分类：`、`难度：`、`Hot100：` 写在正文前 80 行内即可。多个方法用 `### 方法一：…`、`### 方法二：…` 分隔。详细说明见 [docs/NOTES_FORMAT.md](docs/NOTES_FORMAT.md)。

支持 UTF-8 和 Windows CRLF 换行；从 VS Code、Obsidian 等工具保存后不需要转成 LF。

### 设置与数据位置

| 内容 | 位置 |
| --- | --- |
| 插件设置、Cookie | `~/.dsh/dsh-leetcode-notebook/config.json` |
| 复习笔记 | 用户选择的目录，默认 `~/LeetCode-Notes` |
| 页面 UI 偏好 / AI 对话缓存 | 浏览器 localStorage（仅当前浏览器） |

### 隐私与边界

- 题目列表和题目内容从 LeetCode 实时读取，需要能访问对应站点。
- 官方运行只测试当前用例；**提交判题**才会把代码发送给 LeetCode 完整测试集，并生成正式提交记录。
- AI 答疑会把当前笔记和问题发送给 DSH 配置的模型提供方。
- 本地运行不是安全沙箱：它执行的是你自己写的代码。插件用子进程 + 超时降低风险，但不应运行不可信代码。
- 笔记是普通文件；删除操作会直接删除磁盘文件，没有回收站。

### 已知限制

- leetcode.cn 的接口可能变化；若题目列表或判题失败，请先确认站点可访问。
- 本地运行只支持 JavaScript / Python3，且不判断答案正确性。
- 交互题、设计题等没有普通入口函数的题目，本地运行会拒绝，请用官方判题。
- 官方运行/提交依赖登录态，未在本仓库 CI 中使用真实账号测试。
- 页面 UI 的浏览器端到端测试需要 DSH 的已认证页面；本仓库的 CI 只做语法、Host 单元测试和打包检查。

### 开发

```bash
npm run check   # node --check
npm test        # Host、路由、AI、判题解析的 smoke tests（不访问 LeetCode）
npm pack --dry-run
```

目录：

```text
index.js              Host 入口
host/                  LeetCode / 笔记 / 本地运行 / AI / 路由
client.js             页面 Bundle（直接由 DSH Client loader 加载）
locale/               插件管理器显示文案
docs/                 说明和预览图
scripts/smoke.mjs     Host 测试
```

### 发布到 GitHub / npm

GitHub 仓库：

```text
https://github.com/wxing2008666/dsh-leetcode-notebook
```

发布 npm：

```bash
npm login
npm run check
npm test
npm publish --access public
```

`prepublishOnly` 会再跑一次语法、单测和仓库元数据检查。

上架插件市场：市场目录来自
[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)，
到该仓库按格式添加一条插件记录并提 PR；合并后
[awesome-dsh-plugin.com](https://awesome-dsh-plugin.com) 和 DSH 插件市场会自动收录。
不要向 `dsh-market/dsh-market` 仓库提交插件条目。

仓库已经包含 MIT License、Issue 模板、GitHub Actions（Node 22 语法/单测/打包检查）。

### License

MIT

---

## English

### What it does

- Browse the **full LeetCode problem bank** or **Hot 100** from leetcode.cn.
- Run JavaScript/Python3 locally without an account, or use the official LeetCode judge with an optional cookie.
- Turn a successful run into a Markdown review note in a folder you choose.
- Read, edit, filter, and search those notes in the page; notes copied in from other tools are parsed too.
- Ask the AI coach about the currently selected note using DSH's default model.

### Install

Requires DSH 0.2.x and Node.js 22+.

1. Open **Plugins** in DSH.
2. Choose **Add plugin** and select this directory.
3. Enable **LeetCode Notebook**.
4. Open it from the notebook icon in the sidebar.

### Run modes

| Mode | Login | Notes |
| --- | --- | --- |
| Local | No | Executes code and prints the return value; **does not judge correctness**. JavaScript / Python3 only. |
| Official run | Yes | Calls LeetCode's `interpret_solution`; checks only the current case, not the whole problem. |
| Official submit | Yes | Calls LeetCode's full `submit` judge and reports the real result. |

The cookie is stored locally at `~/.dsh/dsh-leetcode-notebook/config.json`; the page never receives its value. Review notes live in the folder you choose (default `~/LeetCode-Notes`). The AI coach sends the selected note and your question to the provider configured for DSH's default model.

### Publish

```bash
npm login
npm run check
npm test
npm publish --access public
```

The npm package is `dsh-leetcode-notebook`. To list it in the DSH plugin market, add one entry to the curated
[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) catalog and open a PR there; the
[dshmarket](https://github.com/dsh-market/dsh-market) app reads that catalog. Do not submit plugin entries to the
market app repository.

The repository includes an MIT license, issue templates, and a GitHub Actions workflow that runs syntax checks,
Host smoke tests, and a package dry run.

### License

MIT
