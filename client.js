/**
 * Client half of the LeetCode Notebook bundle.
 *
 * A full-page panel registered in `main` plus a rail icon in
 * `sidebar.panellist`. The page talks to its Host half over same-origin
 * `/api/dsh-leetcode-notebook/*` routes.
 */
window.__ModuleLoader__.load({
  id: 'dsh-leetcode-notebook',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef, useCallback } = React;

    const NS = 'leetcode-notebook';
    const API = '/api/dsh-leetcode-notebook';
    const STORAGE_KEY = 'dsh.leetcode-notebook.ui.v1';
    const LANG_KEY = 'dsh.leetcode-notebook.lang';

    const CATEGORY_OPTIONS = [
      { slug: 'array', zh: '数组', en: 'Array' },
      { slug: 'linked-list', zh: '链表', en: 'Linked list' },
      { slug: 'binary-tree', zh: '二叉树', en: 'Binary tree' },
      { slug: 'hash-table', zh: '哈希表', en: 'Hash table' },
      { slug: 'string', zh: '字符串', en: 'String' },
      { slug: 'two-pointers', zh: '双指针', en: 'Two pointers' },
      { slug: 'sliding-window', zh: '滑动窗口', en: 'Sliding window' },
      { slug: 'stack', zh: '栈', en: 'Stack' },
      { slug: 'queue', zh: '队列', en: 'Queue' },
      { slug: 'heap-priority-queue', zh: '堆', en: 'Heap' },
      { slug: 'graph', zh: '图', en: 'Graph' },
      { slug: 'dynamic-programming', zh: '动态规划', en: 'Dynamic programming' },
      { slug: 'greedy', zh: '贪心', en: 'Greedy' },
      { slug: 'backtracking', zh: '回溯', en: 'Backtracking' },
      { slug: 'binary-search', zh: '二分查找', en: 'Binary search' },
      { slug: 'sorting', zh: '排序', en: 'Sorting' },
      { slug: 'math', zh: '数学', en: 'Math' },
      { slug: 'bit-manipulation', zh: '位运算', en: 'Bit manipulation' },
      { slug: 'recursion', zh: '递归', en: 'Recursion' },
      { slug: 'trie', zh: '字典树', en: 'Trie' },
      { slug: 'union-find', zh: '并查集', en: 'Union find' },
      { slug: 'design', zh: '设计', en: 'Design' },
      { slug: 'database', zh: '数据库', en: 'Database' },
      { slug: 'matrix', zh: '矩阵', en: 'Matrix' },
      { slug: 'simulation', zh: '模拟', en: 'Simulation' },
    ];

    /* ------------------------------------------------------------------ *
     * Locale
     * ------------------------------------------------------------------ */

    const ZH = {
  panelTitle: "力扣笔记",
  subtitle: "练习、运行、整理成自己的题解笔记",
  practice: "练习",
  review: "复习",
  settings: "设置",
  close: "关闭",
  save: "保存",
  saving: "保存中…",
  saved: "已保存",
  cancel: "取消",
  retry: "重试",
  refresh: "刷新",
  searchProblems: "搜索题号或标题",
  searchNotes: "搜索笔记",
  all: "全部",
  hot100: "Hot 100",
  hot100Only: "只看 Hot 100",
  difficulty: "难度",
  allDifficulties: "全部难度",
  easy: "简单",
  medium: "中等",
  hard: "困难",
  loadMore: "加载更多",
  problems: "道题",
  problemTitle: "题目标题",
  loading: "加载中…",
  noResults: "没有匹配的题目",
  searchAll: "在全部题库中查找",
  hot100Hint: "Hot 100 只有 100 道题；更多分类请使用“全部”。",
  noNotes: "复习题库还是空的",
  noNotesHint: "运行成功一道题后点“加入复习”，或把整理好的 .md 文件放进复习目录。",
  selectProblem: "选一道题开始",
  selectProblemHint: "左侧选择题目；支持全部题库和 Hot 100。",
  run: "运行",
  running: "运行中…",
  submit: "提交判题",
  submitting: "提交中…",
  submitRun: "提交判题",
  judgeExamples: "全例判题",
  judgingExamples: "判题中…",
  examplesRun: "全例判题",
  sampleOnlyHint: "仅验证当前测试用例；整题请点“提交判题”。",
  examplesHint: "跑完全部公开示例，不生成 LeetCode 提交记录；隐藏用例仍需“提交判题”。",
  reset: "重置代码",
  resetTemplate: "重置为模板",
  testCase: "测试用例",
  caseN: "示例 {n}",
  customCase: "自定义用例",
  restoreExample: "恢复示例",
  output: "输出",
  expected: "期望",
  passed: "通过",
  failed: "未通过",
  runError: "运行失败",
  compileError: "编译错误",
  runtimeError: "运行时错误",
  runtime: "耗时",
  memory: "内存",
  localRun: "本地运行",
  officialRun: "官方判题",
  localHint: "未配置 Cookie：本地运行只验证代码能跑通，不判题。",
  localUnsupported: "本地只支持 JavaScript / Python3。配置 Cookie 后可运行更多语言。",
  officialHint: "将使用你的 LeetCode 登录态执行官方判题。",
  engineAuto: "自动",
  engineLocal: "本地",
  engineOfficial: "官方",
  fallbackLocal: "改用本地运行",
  fallbackOfficial: "改用官方判题",
  addToReview: "加入复习",
  addToReviewHint: "运行成功后可以保存到复习题库。",
  openLeetCode: "在 LeetCode 打开",
  code: "代码",
  language: "语言",
  notes: "笔记",
  reviewBank: "复习题库",
  reviewDir: "复习目录",
  reviewDirHint: "所有 .md 文件都保存在这个目录；支持直接复制已有笔记进来。",
  pickDir: "选择目录",
  auth: "LeetCode 登录（可选）",
  cookieSession: "LEETCODE_SESSION",
  cookieCsrf: "csrftoken",
  authHint: "Cookie 只保存在本机设置文件，不会发送到页面或第三方。",
  saveAuth: "保存并验证",
  clearAuth: "清除登录",
  checkAuth: "检测登录",
  authOk: "登录有效：{name}",
  authFailed: "登录无效",
  configured: "已配置",
  notConfigured: "未配置",
  aiCoach: "AI 答疑",
  aiHint: "基于当前笔记回答，不会改动你的文件。",
  aiChat: "问答",
  aiEdit: "改笔记",
  aiEditHint: "告诉 AI 要改什么，生成后先预览，再决定是否写入文件。",
  aiEditPlaceholder: "例如：补全每个方法的思路和复杂度分析",
  aiEditGenerate: "生成修改",
  aiEditPreview: "AI 修改预览",
  aiEditInstruction: "修改要求",
  aiEditWarning: "应用后只会替换上面列出的部分；请先检查下面的完整预览。",
  aiEditApply: "应用到笔记",
  aiEditApplying: "应用中…",
  aiEditApplied: "已写入笔记",
  aiEditFailed: "AI 修改失败",
  frontmatterTitle: "笔记格式不完整",
  frontmatterHint: "缺少 YAML frontmatter，分类、难度和 Hot 100 可能无法正确筛选。可以一键补全，或让 AI 补全。",
  missingInfoTitle: "缺少题目信息",
  missingInfoHint: "无法从 frontmatter、旧 metadata、H1 标题或文件名中确定题目标题。请手动编辑补全，或提供题号/题目名称让 AI 补全。",
  missingInfoAiPrompt: "这篇笔记缺少题目标题或题号。请根据正文、旧 metadata 或文件名推断；如果无法可靠推断，请不要编造，要求我提供题号或题目名称。",
  legacyTitle: "检测到旧格式元数据",
  legacyHint: "frontmatter 前面还留着旧的 title/date/tags/categories 块。清理后会只保留新的 frontmatter，正文和代码不动。",
  cleanLegacy: "清理旧格式",
  fixFrontmatter: "一键补全格式",
  fixingFrontmatter: "补全中…",
  fixWithAi: "让 AI 补全",
  viewFormat: "查看标准格式",
  formatTemplateTitle: "标准 frontmatter 格式",
  copyTemplate: "复制模板",
  copied: "已复制",
  frontmatterFixed: "已补全笔记格式",
  frontmatterAiPrompt: "这篇笔记缺少 YAML frontmatter。请根据标题和正文中的难度、分类、Hot 100 信息补全 frontmatter，保留 id、title、slug、difficulty、categories、tags、hot100、source 字段；不要改动正文和代码。",
  aiEditQuickFill: "补全思路和复杂度",
  aiEditQuickTidy: "整理上面的讨论进笔记",
  aiEditOperations: "只修改以下部分",
  aiEditSummary: "说明",
  opSetId: "题号",
  opSetTitle: "标题",
  opSetDifficulty: "难度",
  opSetCategories: "分类",
  opSetHot100: "Hot 100",
  opSetDescription: "题目描述",
  opSetMethodIdea: "方法 {n} 的思路",
  opSetMethodComplexity: "方法 {n} 的复杂度",
  opSetMethodCode: "方法 {n} 的代码",
  opAddMethod: "新增一个方法",
  opReplaceWhole: "整篇替换",
  ask: "提问",
  askPlaceholder: "问一个关于这道题的问题…",
  thinking: "思考中…",
  quickExplain: "解释这段代码",
  quickBug: "帮我找找 bug",
  quickBetter: "还有更优解吗",
  quickComplexity: "分析复杂度",
  edit: "编辑",
  delete: "删除",
  saveNote: "保存笔记",
  unsaved: "有未保存的改动",
  deleteConfirm: "确定删除《{title}》？此操作会删除磁盘上的 .md 文件。",
  noteSaved: "笔记已保存",
  added: "已加入复习题库",
  existsAppend: "已有笔记，已追加本次解法",
  openNote: "打开笔记",
  methodTitle: "方法标题",
  methodIdea: "方法思路",
  methodIdeaPlaceholder: "这个方法的关键是？也可以后期让AI帮助总结思路或关键点",
  idea: "解题思路",
  complexity: "复杂度分析",
  categories: "分类",
  difficultyLabel: "难度",
  hot100Label: "Hot 100",
  yes: "是",
  no: "否",
  source: "来源",
  updated: "更新于",
  charCount: "{n} 字",
  selectNote: "选择一篇笔记",
  noteEmpty: "左侧选择笔记，或从练习页加入一道题。",
  settingsTitle: "设置",
  site: "站点",
  siteCn: "leetcode.cn（中文）",
  siteCom: "leetcode.com（英文）",
  general: "常规",
  account: "账号",
  aiSection: "AI",
  aiUnavailable: "AI 不可用：{reason}",
  modelLabel: "模型",
  openSettings: "打开设置",
  toastSaved: "设置已保存",
  toastDeleted: "笔记已删除",
  toastCopied: "已复制",
  copy: "复制",
  copyCode: "复制代码",
  copyFail: "复制失败，请手动选择代码",
  unknownError: "发生未知错误",
  reviewFilter: "筛选",
  categoryAll: "全部分类",
  mine: "我的笔记",
  noCategory: "未分类",
  unrated: "未标注",
  expand: "展开",
  collapse: "收起",
  statement: "题目描述",
  hints: "提示",
  methodCount: "{n} 个解法",
  openDir: "打开目录",
  pathLabel: "路径",
  notConfiguredHint: "还没有登录。配置 Cookie 后可使用官方判题；不配置也可以本地运行 JavaScript/Python。",
  loginHelp: "在浏览器登录 LeetCode，打开开发者工具 → Application → Cookies，复制 LEETCODE_SESSION 和 csrftoken。",
  clearConfirm: "确定清除本机保存的 LeetCode 登录信息？",
  discardConfirm: "当前笔记有未保存的改动，切换会丢失。继续？",
  inputHint: "每个参数一行，顺序与函数签名一致。",
  lines: "{n} 行",
  noCode: "还没有代码",
  runToAdd: "先运行成功，再添加到复习题库。",
  reviewCount: "{n} 篇",
  hotCount: "{n} 篇 Hot 100",
  backToPractice: "去练习",
  duplicateHint: "同名笔记已存在，本次解法会追加为新的方法。",
  addedMethod: "已追加解法",
  emptyDir: "目录中还没有 .md 文件",
  useLocalTitle: "本地运行",
  useOfficialTitle: "官方判题",
  authExpired: "登录可能已过期，请到设置中检测或重新保存 Cookie。",
  noAI: "未选择默认模型",
  notePath: "文件名",
  examples: "示例",
  statementLoading: "正在加载题目…",
  listError: "题目列表加载失败",
  detailError: "题目加载失败",
  reviewError: "复习题库加载失败",
  noteError: "笔记打开失败",
  saveError: "保存失败",
  aiError: "AI 请求失败",
  cookiePrivacy: "Cookie 以 0600 权限保存在本机，页面只读取“是否已配置”。",
  version: "版本",
  stars: "如果这个插件帮到你，欢迎在 GitHub 点个 Star。"
};

    const EN = {
  panelTitle: "LeetCode Notebook",
  subtitle: "Practice, run, and turn solutions into notes you own",
  practice: "Practice",
  review: "Review",
  settings: "Settings",
  close: "Close",
  save: "Save",
  saving: "Saving…",
  saved: "Saved",
  cancel: "Cancel",
  retry: "Retry",
  refresh: "Refresh",
  searchProblems: "Search number or title",
  searchNotes: "Search notes",
  all: "All",
  hot100: "Hot 100",
  hot100Only: "Hot 100 only",
  difficulty: "Difficulty",
  allDifficulties: "All difficulties",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  loadMore: "Load more",
  problems: "problems",
  problemTitle: "Problem title",
  loading: "Loading…",
  noResults: "No problems match",
  searchAll: "Search the full bank",
  hot100Hint: "Hot 100 contains only 100 problems; switch to All for the full bank.",
  noNotes: "Your review bank is empty",
  noNotesHint: "Run a problem successfully and choose “Add to review”, or copy an existing .md file into the review folder.",
  selectProblem: "Pick a problem",
  selectProblemHint: "Choose a problem on the left. The full bank and Hot 100 are available.",
  run: "Run",
  running: "Running…",
  submit: "Submit",
  submitting: "Submitting…",
  submitRun: "Submit",
  judgeExamples: "Judge examples",
  judgingExamples: "Judging…",
  examplesRun: "Examples",
  sampleOnlyHint: "Only the current test case is checked; use Submit for the full judge.",
  examplesHint: "Runs every public example without creating a submission record; hidden tests still need Submit.",
  reset: "Reset code",
  resetTemplate: "Reset to template",
  testCase: "Test case",
  caseN: "Example {n}",
  customCase: "Custom input",
  restoreExample: "Restore example",
  output: "Output",
  expected: "Expected",
  passed: "Passed",
  failed: "Failed",
  runError: "Run failed",
  compileError: "Compile error",
  runtimeError: "Runtime error",
  runtime: "Runtime",
  memory: "Memory",
  localRun: "Local run",
  officialRun: "Official run",
  localHint: "No cookie configured: local runs only check that the code executes; they do not judge correctness.",
  localUnsupported: "Local runs support JavaScript / Python3 only. Add a cookie to run more languages.",
  officialHint: "Runs with your LeetCode login and returns the official judge result.",
  engineAuto: "Auto",
  engineLocal: "Local",
  engineOfficial: "Official",
  fallbackLocal: "Retry locally",
  fallbackOfficial: "Retry officially",
  addToReview: "Add to review",
  addToReviewHint: "A successful run can be saved to your review bank.",
  openLeetCode: "Open on LeetCode",
  code: "Code",
  language: "Language",
  notes: "Notes",
  reviewBank: "Review bank",
  reviewDir: "Review folder",
  reviewDirHint: "Every .md file lives in this folder. You can copy prepared notes in directly.",
  pickDir: "Choose folder",
  auth: "LeetCode login (optional)",
  cookieSession: "LEETCODE_SESSION",
  cookieCsrf: "csrftoken",
  authHint: "The cookie is stored only in a local settings file; it is never sent to the page or a third party.",
  saveAuth: "Save and verify",
  clearAuth: "Clear login",
  checkAuth: "Check login",
  authOk: "Signed in as {name}",
  authFailed: "Login invalid",
  configured: "Configured",
  notConfigured: "Not configured",
  aiCoach: "AI coach",
  aiHint: "Answers from the current note without changing your files.",
  aiChat: "Chat",
  aiEdit: "Edit note",
  aiEditHint: "Tell the AI what to change; preview the result before writing it to the file.",
  aiEditPlaceholder: "Example: fill in each method's approach and complexity",
  aiEditGenerate: "Generate edit",
  aiEditPreview: "AI edit preview",
  aiEditInstruction: "Instruction",
  aiEditWarning: "Applying replaces only the listed parts; review the full preview below first.",
  aiEditApply: "Apply to note",
  aiEditApplying: "Applying…",
  aiEditApplied: "Note updated",
  aiEditFailed: "AI edit failed",
  frontmatterTitle: "Incomplete note format",
  frontmatterHint: "This note has no YAML frontmatter, so category, difficulty, and Hot 100 filtering may be incomplete. Fill it in automatically or with AI.",
  missingInfoTitle: "Missing problem information",
  missingInfoHint: "The title cannot be determined from frontmatter, legacy metadata, the H1 heading, or the filename. Edit it manually, or provide a problem id/name for AI.",
  missingInfoAiPrompt: "This note is missing a problem title or id. Infer it from the body, legacy metadata, or filename; if you cannot infer it reliably, do not invent one; ask me for the problem id or title.",
  legacyTitle: "Legacy metadata found",
  legacyHint: "An old title/date/tags/categories block remains before the frontmatter. Cleaning keeps the new frontmatter and leaves the body and code untouched.",
  cleanLegacy: "Clean legacy format",
  fixFrontmatter: "Fill in format",
  fixingFrontmatter: "Filling in…",
  fixWithAi: "Fix with AI",
  viewFormat: "View standard format",
  formatTemplateTitle: "Standard frontmatter format",
  copyTemplate: "Copy template",
  copied: "Copied",
  frontmatterFixed: "Note format filled in",
  frontmatterAiPrompt: "This note lacks YAML frontmatter. Infer the difficulty, categories, and Hot 100 flag from the heading and body, then add frontmatter with id, title, slug, difficulty, categories, tags, hot100, and source. Do not change the body or code.",
  aiEditQuickFill: "Fill approach + complexity",
  aiEditQuickTidy: "Tidy the discussion into the note",
  aiEditOperations: "Only these parts will change",
  aiEditSummary: "Summary",
  opSetId: "Problem ID",
  opSetTitle: "Title",
  opSetDifficulty: "Difficulty",
  opSetCategories: "Categories",
  opSetHot100: "Hot 100",
  opSetDescription: "Problem description",
  opSetMethodIdea: "Method {n} approach",
  opSetMethodComplexity: "Method {n} complexity",
  opSetMethodCode: "Method {n} code",
  opAddMethod: "Add a method",
  opReplaceWhole: "Replace the whole note",
  ask: "Ask",
  askPlaceholder: "Ask a question about this problem…",
  thinking: "Thinking…",
  quickExplain: "Explain this code",
  quickBug: "Find a bug",
  quickBetter: "Any better approach?",
  quickComplexity: "Analyze complexity",
  edit: "Edit",
  delete: "Delete",
  saveNote: "Save note",
  unsaved: "Unsaved changes",
  deleteConfirm: "Delete “{title}”? This removes the .md file from disk.",
  noteSaved: "Note saved",
  added: "Added to review",
  existsAppend: "Existing note found; this solution was appended as a new method",
  openNote: "Open note",
  methodTitle: "Method title",
  methodIdea: "Method explanation",
  methodIdeaPlaceholder: "What is the key idea? You can ask the AI to summarize it later.",
  idea: "Approach",
  complexity: "Complexity",
  categories: "Categories",
  difficultyLabel: "Difficulty",
  hot100Label: "Hot 100",
  yes: "Yes",
  no: "No",
  source: "Source",
  updated: "Updated",
  charCount: "{n} chars",
  selectNote: "Select a note",
  noteEmpty: "Choose a note on the left, or add one from Practice.",
  settingsTitle: "Settings",
  site: "Site",
  siteCn: "leetcode.cn (Chinese)",
  siteCom: "leetcode.com (English)",
  general: "General",
  account: "Account",
  aiSection: "AI",
  aiUnavailable: "AI unavailable: {reason}",
  modelLabel: "Model",
  openSettings: "Open settings",
  toastSaved: "Settings saved",
  toastDeleted: "Note deleted",
  toastCopied: "Copied",
  copy: "Copy",
  copyCode: "Copy code",
  copyFail: "Copy failed; select the code manually",
  unknownError: "Something went wrong",
  reviewFilter: "Filter",
  categoryAll: "All categories",
  mine: "My notes",
  noCategory: "Uncategorized",
  unrated: "Unrated",
  expand: "Expand",
  collapse: "Collapse",
  statement: "Problem",
  hints: "Hints",
  methodCount: "{n} methods",
  openDir: "Open folder",
  pathLabel: "Path",
  notConfiguredHint: "Not signed in. Add a cookie for official judging, or run JavaScript/Python locally.",
  loginHelp: "Sign in to LeetCode in a browser, open DevTools → Application → Cookies, and copy LEETCODE_SESSION and csrftoken.",
  clearConfirm: "Clear the LeetCode login saved on this machine?",
  discardConfirm: "This note has unsaved changes; switching will discard them. Continue?",
  inputHint: "One value per parameter, in function-signature order.",
  lines: "{n} lines",
  noCode: "No code yet",
  runToAdd: "Run successfully first, then add it to your review bank.",
  reviewCount: "{n} notes",
  hotCount: "{n} Hot 100",
  backToPractice: "Go to practice",
  duplicateHint: "A note with this number exists; the new solution will be appended as another method.",
  addedMethod: "Method appended",
  emptyDir: "No .md files in this folder yet",
  useLocalTitle: "Local run",
  useOfficialTitle: "Official run",
  authExpired: "Your login may have expired. Check or save the cookie again in Settings.",
  noAI: "No default model selected",
  notePath: "File",
  examples: "Examples",
  statementLoading: "Loading problem…",
  listError: "Could not load the problem list",
  detailError: "Could not load the problem",
  reviewError: "Could not load the review bank",
  noteError: "Could not open the note",
  saveError: "Could not save",
  aiError: "AI request failed",
  cookiePrivacy: "The cookie is stored locally with 0600 permissions; the page only reads whether it is configured.",
  version: "Version",
  stars: "If this plugin helps you, a GitHub star is appreciated."
};

    function createI18n(ctx) {
      const locale = ctx && typeof ctx.get === 'function' ? ctx.get('locale') : undefined;
      const canRegister = !!locale && typeof locale.register === 'function';
      if (canRegister && ctx && typeof ctx.effect === 'function') {
        ctx.effect(function () {
          const disposers = [];
          try {
            disposers.push(locale.register(NS, 'en', EN));
          } catch {
            /* duplicate registration or locale service unavailable */
          }
          try {
            disposers.push(locale.register(NS, 'zh', ZH));
          } catch {
            /* duplicate registration or locale service unavailable */
          }
          return function () {
            for (const dispose of disposers) {
              try {
                dispose();
              } catch {
                /* already disposed */
              }
            }
          };
        });
      }
      const bound = locale && typeof locale.bind === 'function' ? locale.bind(NS) : null;
      const fallbackZh = /^zh/i.test((typeof navigator !== 'undefined' && navigator.language) || '');
      function fallback(key) {
        const dict = fallbackZh ? ZH : EN;
        if (typeof dict[key] === 'string') return dict[key];
        if (typeof ZH[key] === 'string') return ZH[key];
        if (typeof EN[key] === 'string') return EN[key];
        return key;
      }
      return {
        t: function (key, vars) {
          let value = key;
          if (bound) {
            try {
              value = bound(key);
            } catch {
              value = key;
            }
          }
          if (typeof value !== 'string' || value === key) value = fallback(key);
          if (vars) {
            value = value.replace(/\{(\w+)\}/g, function (match, name) {
              return vars[name] === undefined ? match : String(vars[name]);
            });
          }
          return value;
        },
        subscribe: function (fn) {
          return locale && typeof locale.subscribe === 'function' ? locale.subscribe(fn) : function () {};
        },
      };
    }

    /* ------------------------------------------------------------------ *
     * Data helpers
     * ------------------------------------------------------------------ */

    async function api(path, options) {
      const opts = options || {};
      const headers = { accept: 'application/json' };
      let body;
      if (opts.body !== undefined) {
        headers['content-type'] = 'application/json';
        body = JSON.stringify(opts.body);
      }
      let response;
      try {
        response = await fetch(API + path, {
          method: opts.method || (body ? 'POST' : 'GET'),
          headers,
          body,
          credentials: 'same-origin',
          signal: opts.signal,
        });
      } catch (error) {
        throw new Error(`无法连接插件 Host：${error.message}`);
      }
      const text = await response.text();
      let payload = null;
      try {
        payload = text === '' ? null : JSON.parse(text);
      } catch {
        throw new Error(`插件 Host 返回了非 JSON（HTTP ${response.status}）`);
      }
      if (!response.ok) {
        const error = new Error((payload && payload.error) || `HTTP ${response.status}`);
        error.payload = payload;
        throw error;
      }
      if (payload && payload.ok === false) {
        const error = new Error(payload.error || '请求失败');
        error.payload = payload;
        throw error;
      }
      return payload;
    }

    function useDebouncedValue(value, delay) {
      const [debounced, setDebounced] = useState(value);
      useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(value), delay);
        return () => window.clearTimeout(timer);
      }, [value, delay]);
      return debounced;
    }

    function fmtNumber(value) {
      if (value === null || value === undefined || value === '') return '';
      return String(value);
    }

    function splitCategories(value) {
      if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
      return String(value || '')
        .split(/[,，、/|；;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
    }

    function parseExamples(detail) {
      if (!detail) return [''];
      // `exampleTestcases` is the raw judge input: one line per parameter.
      // Group those lines by the function's parameter count so the textarea
      // always contains a valid runnable case, not the display-form string
      // some fields use.
      const paramCount = Array.isArray(detail.metaData?.params) ? detail.metaData.params.length : 0;
      const raw = String(detail.exampleTestcases || '').replace(/\r\n?/g, '\n');
      if (paramCount > 0 && raw.trim() !== '') {
        const lines = raw.split('\n');
        while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
        if (lines.length >= paramCount) {
          const cases = [];
          for (let index = 0; index + paramCount <= lines.length; index += paramCount) {
            cases.push(lines.slice(index, index + paramCount).join('\n'));
          }
          if (cases.length > 0) return cases;
        }
      }
      if (detail.jsonExampleTestcases) {
        try {
          const parsed = JSON.parse(detail.jsonExampleTestcases);
          if (Array.isArray(parsed)) {
            const cases = parsed.map((item) => String(item)).filter((item) => item !== '');
            if (cases.length > 0) return cases;
          }
        } catch {
          /* fall through to the raw fields */
        }
      }
      if (detail.sampleTestCase) return [String(detail.sampleTestCase)];
      if (raw) return [raw];
      return [''];
    }

    function difficultyKey(value) {
      const text = String(value || '').toLowerCase();
      if (text === 'easy' || text === '简单') return 'easy';
      if (text === 'medium' || text === '中等') return 'medium';
      if (text === 'hard' || text === '困难') return 'hard';
      return '';
    }

    function formatDate(value) {
      if (!value) return '';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return String(value);
      try {
        return date.toLocaleString(undefined, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return String(value);
      }
    }

    const FRONTMATTER_TEMPLATE = [
      '---',
      'id: "1"',
      'title: "两数之和"',
      'slug: "two-sum"',
      'difficulty: "简单"',
      'categories:',
      '  - 数组',
      '  - 哈希表',
      'tags: 数据结构与算法-leetcode',
      'hot100: true',
      'updatedAt: "2026-12-12T00:00:00.000Z"',
      'source: "https://leetcode.cn/problems/two-sum/"',
      '---',
    ].join('\n');

    function stringify(value) {
      if (value === undefined) return '';
      if (typeof value === 'string') return value;
      try {
        return JSON.stringify(value, null, 2);
      } catch {
        return String(value);
      }
    }

    function copyText(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(String(text));
      }
      return Promise.reject(new Error('clipboard unavailable'));
    }

    /* ------------------------------------------------------------------ *
     * Safe HTML and Markdown
     * ------------------------------------------------------------------ */

    function escapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function safeUrl(value, allowMailto) {
      const text = String(value || '').trim();
      if (/^https?:\/\//i.test(text) || text.startsWith('/')) return text;
      if (allowMailto && /^mailto:/i.test(text)) return text;
      return '';
    }

    function sanitizeProblemHtml(html) {
      if (typeof DOMParser !== 'function') return escapeHtml(html).replace(/\n/g, '<br/>');
      let doc;
      try {
        doc = new DOMParser().parseFromString(`<div id="root">${String(html || '')}</div>`, 'text/html');
      } catch {
        return escapeHtml(html);
      }
      const root = doc.getElementById('root');
      if (!root) return '';
      const blocked = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta', 'svg']);
      const walk = (node) => {
        if (node.nodeType === 3) return;
        if (node.nodeType !== 1) {
          if (node.childNodes) for (const child of Array.from(node.childNodes)) walk(child);
          return;
        }
        const tag = node.tagName.toLowerCase();
        if (blocked.has(tag)) {
          node.remove();
          return;
        }
        for (const attr of Array.from(node.attributes)) {
          const name = attr.name.toLowerCase();
          const value = attr.value;
          if (name.startsWith('on') || name === 'style' || name === 'class' || name === 'id') {
            node.removeAttribute(attr.name);
            continue;
          }
          if (name === 'href') {
            const url = safeUrl(value, true);
            if (!url) node.removeAttribute(attr.name);
            else {
              node.setAttribute('href', url);
              node.setAttribute('target', '_blank');
              node.setAttribute('rel', 'noreferrer noopener');
            }
          } else if (name === 'src') {
            const url = safeUrl(value, false);
            if (!url) node.removeAttribute(attr.name);
            else node.setAttribute('src', url);
          } else if (!['alt', 'title', 'colspan', 'rowspan', 'target', 'rel'].includes(name)) {
            node.removeAttribute(attr.name);
          }
        }
        for (const child of Array.from(node.childNodes)) walk(child);
      };
      for (const child of Array.from(root.childNodes)) walk(child);
      return root.innerHTML;
    }

    function renderInline(text) {
      const codes = [];
      const literals = [];
      let value = String(text == null ? '' : text);
      value = value.replace(/`([^`\n]+)`/g, (match, code) => {
        codes.push(code);
        return `\u0000${codes.length - 1}\u0000`;
      });
      value = value.replace(/\\([\\`*_[\]()#+\-.!~>])/g, (match, ch) => {
        literals.push(ch);
        return `\u0001${literals.length - 1}\u0001`;
      });
      value = escapeHtml(value);
      value = value.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (match, alt, url) => {
        const src = safeUrl(url, false);
        return src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy"/>` : escapeHtml(alt);
      });
      value = value.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
        const href = safeUrl(url, true);
        return href
          ? `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer noopener">${label}</a>`
          : label;
      });
      value = value.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
      value = value.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
      value = value.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      value = value.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
      value = value.replace(/\u0000(\d+)\u0000/g, (match, index) => `<code>${escapeHtml(codes[Number(index)] || '')}</code>`);
      value = value.replace(/\u0001(\d+)\u0001/g, (match, index) => escapeHtml(literals[Number(index)] || ''));
      return value;
    }

    function stripFrontmatter(source) {
      const text = String(source || '');
      if (!/^---\s*\n/.test(text)) return text;
      const end = text.indexOf('\n---', 4);
      if (end < 0) return text;
      return text.slice(end + 4).replace(/^\n/, '');
    }

    function renderMarkdown(source) {
      const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
      const out = [];
      let index = 0;
      const isBlockStart = (line) =>
        /^\s{0,3}#{1,6}\s+/.test(line) ||
        /^\s*```/.test(line) ||
        /^\s{0,3}>\s?/.test(line) ||
        /^\s*([-*+]|\d+[.)])\s+/.test(line) ||
        /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line) ||
        /^\s*\|.*\|\s*$/.test(line);
      while (index < lines.length) {
        const line = lines[index];
        if (line.trim() === '') {
          index += 1;
          continue;
        }
        const fence = /^\s*```+\s*([A-Za-z0-9_+#.-]*)\s*$/.exec(line);
        if (fence) {
          const lang = fence[1] || '';
          const buf = [];
          index += 1;
          while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
            buf.push(lines[index]);
            index += 1;
          }
          if (index < lines.length) index += 1;
          out.push(
            `<div class="ln-codeblock"><div class="ln-codeblock-head"><span>${escapeHtml(lang || 'text')}</span></div><pre><code>${escapeHtml(buf.join('\n'))}</code></pre></div>`,
          );
          continue;
        }
        const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
        if (heading) {
          const level = Math.min(6, heading[1].length);
          out.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
          index += 1;
          continue;
        }
        if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
          out.push('<hr/>');
          index += 1;
          continue;
        }
        if (/^\s{0,3}>\s?/.test(line)) {
          const buf = [];
          while (index < lines.length && /^\s{0,3}>\s?/.test(lines[index])) {
            buf.push(lines[index].replace(/^\s{0,3}>\s?/, ''));
            index += 1;
          }
          out.push(`<blockquote>${renderMarkdown(buf.join('\n'))}</blockquote>`);
          continue;
        }
        if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
          const ordered = /^\s*\d+[.)]\s+/.test(line);
          const marker = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
          const items = [];
          while (index < lines.length && marker.test(lines[index])) {
            items.push(lines[index].replace(marker, ''));
            index += 1;
          }
          out.push(`<${ordered ? 'ol' : 'ul'}>${items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
          continue;
        }
        if (/^\s*\|.*\|\s*$/.test(line) && index + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[index + 1])) {
          const rows = [];
          const header = line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
          index += 2;
          while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) {
            rows.push(lines[index].trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()));
            index += 1;
          }
          out.push(
            `<div class="ln-table-wrap"><table><thead><tr>${header.map((cell) => `<th>${renderInline(cell)}</th>`).join('')}</tr></thead><tbody>${rows
              .map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join('')}</tr>`)
              .join('')}</tbody></table></div>`,
          );
          continue;
        }
        const buf = [];
        while (index < lines.length && lines[index].trim() !== '' && !isBlockStart(lines[index])) {
          buf.push(lines[index]);
          index += 1;
        }
        if (buf.length === 0) {
          buf.push(line);
          index += 1;
        }
        out.push(`<p>${buf.map((item) => renderInline(item)).join('<br/>')}</p>`);
      }
      return out.join('');
    }

    /* ------------------------------------------------------------------ *
     * Stylesheet (theme tokens only)
     * ------------------------------------------------------------------ */

    const CSS = `
.ln-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;overflow:hidden}
.ln-header{display:flex;align-items:center;gap:14px;padding:16px 22px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none;flex-wrap:wrap}
.ln-brand{min-width:0}
.ln-title{margin:0;font-size:17px;line-height:1.3;font-weight:650;letter-spacing:.2px;white-space:nowrap}
.ln-sub{margin:3px 0 0;font-size:12px;line-height:1.45;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px}
.ln-tabs{display:inline-flex;padding:3px;gap:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1)}
.ln-tab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:1;padding:8px 15px;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.ln-tab:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2)}
.ln-tab[data-active="true"]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 0 0 1px var(--dsw-alias-border-l1) inset;font-weight:600}
.ln-tab:focus-visible,.ln-btn:focus-visible,.ln-chip:focus-visible,.ln-iconbtn:focus-visible,.ln-input:focus-visible,.ln-select:focus-visible,.ln-textarea:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ln-head-actions{margin-left:auto;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.ln-body{flex:1 1 auto;min-height:0;overflow:hidden}
.ln-btn{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:1;padding:8px 12px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;transition:background .12s ease,border-color .12s ease,opacity .12s ease}
.ln-btn:hover{background:var(--dsw-alias-bg-layer-2)}
.ln-btn:disabled{opacity:.45;cursor:not-allowed}
.ln-btn-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base)}
.ln-btn-primary:hover{background:var(--dsw-alias-brand-primary);opacity:.9}
.ln-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-border-l1);background:transparent}
.ln-btn-danger:hover{background:var(--dsw-alias-bg-layer-2)}
.ln-btn-ghost{background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary);padding:6px 8px}
.ln-btn-ghost:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.ln-iconbtn{appearance:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:8px;padding:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.ln-iconbtn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.ln-chip{appearance:none;font:inherit;font-size:11.5px;line-height:1;display:inline-flex;align-items:center;gap:5px;padding:6px 9px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap}
.ln-chip:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.ln-chip[data-active="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);font-weight:600}
.ln-chip-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.ln-input,.ln-select,.ln-textarea{font:inherit;font-size:12.5px;line-height:1.45;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:7px 9px;box-sizing:border-box;min-width:0}
.ln-input::placeholder,.ln-textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.75}
.ln-textarea{resize:vertical}
.ln-search{display:flex;align-items:center;gap:6px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);padding:0 8px;min-width:0}
.ln-search .ln-input{border:0;background:transparent;padding:7px 0;flex:1;min-width:0}
.ln-search .ln-input:focus-visible{outline:none}
.ln-search:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.ln-practice{display:grid;grid-template-columns:320px minmax(0,1fr);height:100%;min-height:0}
.ln-problem-pane,.ln-note-pane{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.ln-pane-head{padding:12px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}
.ln-seg{display:inline-flex;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-base)}
.ln-seg button{appearance:none;border:0;border-left:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1;padding:7px 9px;cursor:pointer;flex:1}
.ln-seg button:first-child{border-left:0}
.ln-seg button[data-active="true"]{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600}
.ln-filter-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ln-count{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ln-list{flex:1 1 auto;min-height:0;overflow:auto;padding:6px}
.ln-list-item{appearance:none;width:100%;text-align:left;font:inherit;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-primary);border-radius:8px;padding:9px 10px;cursor:pointer;display:flex;flex-direction:column;gap:4px;margin-bottom:2px}
.ln-list-item:hover{background:var(--dsw-alias-bg-layer-2)}
.ln-list-item[data-active="true"]{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2)}
.ln-list-top{display:flex;align-items:center;gap:7px;min-width:0}
.ln-list-id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-secondary);min-width:30px}
.ln-list-title{font-size:12.5px;line-height:1.35;font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ln-list-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-left:37px}
.ln-list-tag{font-size:10.5px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);padding:2px 5px;border-radius:4px;white-space:nowrap}
.ln-group{margin-bottom:2px}
.ln-group-head,.ln-subgroup-head{appearance:none;width:100%;border:0;background:transparent;font:inherit;color:var(--dsw-alias-label-primary);cursor:pointer;display:flex;align-items:center;gap:6px;border-radius:7px;text-align:left}
.ln-group-head{padding:8px 8px;font-size:12px;font-weight:650}
.ln-group-head:hover,.ln-subgroup-head:hover{background:var(--dsw-alias-bg-layer-2)}
.ln-group-chevron{width:11px;flex:none;font-size:10px;line-height:1;color:var(--dsw-alias-label-secondary)}
.ln-group-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ln-group-count{margin-left:auto;font-size:10.5px;font-weight:400;color:var(--dsw-alias-label-secondary)}
.ln-subgroup{margin-left:4px}
.ln-subgroup-head{padding:5px 8px 5px 18px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.ln-subgroup-notes{padding-left:8px}
.ln-subgroup-notes .ln-list-item{padding-left:30px}
.ln-subgroup-notes .ln-list-meta{padding-left:37px}
.ln-list-item[data-active="true"] .ln-list-tag{background:var(--dsw-alias-bg-layer-1)}
.ln-badge{font-size:10.5px;line-height:1;padding:3px 6px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
.ln-difficulty-easy{color:var(--dsw-alias-state-success-primary)}
.ln-difficulty-medium{color:var(--dsw-alias-state-warn-primary)}
.ln-difficulty-hard{color:var(--dsw-alias-state-error-primary)}
.ln-dot{width:6px;height:6px;border-radius:50%;display:inline-block;flex:none;background:var(--dsw-alias-label-secondary)}
.ln-dot.easy{background:var(--dsw-alias-state-success-primary)}
.ln-dot.medium{background:var(--dsw-alias-state-warn-primary)}
.ln-dot.hard{background:var(--dsw-alias-state-error-primary)}
.ln-detail{min-width:0;min-height:0;overflow:auto;padding:18px 22px 34px}
.ln-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;min-height:320px;padding:36px;text-align:center;color:var(--dsw-alias-label-secondary)}
.ln-empty svg{opacity:.55}
.ln-empty h2,.ln-empty h3{margin:0;color:var(--dsw-alias-label-primary);font-size:14px;font-weight:600}
.ln-empty p{margin:0;font-size:12.5px;line-height:1.6;max-width:420px}
.ln-problem-head{display:flex;flex-direction:column;gap:9px;margin-bottom:14px}
.ln-problem-title-row{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap}
.ln-problem-title{margin:0;font-size:19px;line-height:1.35;font-weight:650;min-width:0}
.ln-problem-id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:var(--dsw-alias-label-secondary);padding-top:4px}
.ln-problem-actions{margin-left:auto;display:flex;gap:7px;align-items:center;flex-wrap:wrap}
.ln-meta-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.ln-card{border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;margin-bottom:14px}
.ln-card-head{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:11.5px;color:var(--dsw-alias-label-secondary);min-height:24px;flex-wrap:wrap}
.ln-card-head .ln-card-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary);letter-spacing:.2px}
.ln-card-actions{margin-left:auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ln-card-body{padding:14px 16px}
.ln-statement{font-size:13px;line-height:1.72;color:var(--dsw-alias-label-primary);overflow-wrap:break-word}
.ln-statement p{margin:0 0 10px}
.ln-statement pre{margin:12px 0;padding:10px 12px;background:var(--dsw-alias-bg-layer-2);border-radius:7px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.6;white-space:pre-wrap}
.ln-statement code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em;background:var(--dsw-alias-bg-layer-2);padding:1px 4px;border-radius:4px}
.ln-statement pre code{background:transparent;padding:0}
.ln-statement img{max-width:100%;height:auto;border-radius:4px}
.ln-statement ul,.ln-statement ol{padding-left:22px;margin:8px 0}
.ln-statement li{margin:4px 0}
.ln-statement blockquote{margin:10px 0;padding:8px 12px;border-left:3px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border-radius:0 6px 6px 0}
.ln-statement table{border-collapse:collapse;margin:10px 0;font-size:12px}
.ln-statement th,.ln-statement td{border:1px solid var(--dsw-alias-border-l1);padding:5px 8px}
.ln-statement a{color:var(--dsw-alias-brand-primary);text-decoration:none}
.ln-statement a:hover{text-decoration:underline}
.ln-code-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.ln-code-area{width:100%;box-sizing:border-box;min-height:300px;resize:vertical;border:0;outline:none;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.72;padding:12px 14px;tab-size:2;white-space:pre;overflow:auto}
.ln-code-wrap{border-top:1px solid var(--dsw-alias-border-l1);position:relative}
.ln-code-count{position:absolute;right:10px;bottom:8px;font-size:10.5px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);padding:2px 4px;border-radius:4px;pointer-events:none}
.ln-runbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.ln-runbar .ln-runbar-spacer{flex:1}
.ln-hint{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.ln-warn{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-state-warn-primary)}
.ln-format-banner{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:10px;padding:12px 14px;margin:10px 0 16px}
.ln-format-banner h3{margin:0 0 6px;font-size:12.5px;color:var(--dsw-alias-label-primary)}
.ln-format-banner p{margin:0 0 10px;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.ln-format-actions{display:flex;gap:8px;flex-wrap:wrap}
.ln-format-code{margin:0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.55;white-space:pre-wrap;overflow:auto;max-height:45vh}
.ln-error{font-size:12px;line-height:1.55;color:var(--dsw-alias-state-error-primary);white-space:pre-wrap;overflow-wrap:break-word}
.ln-success{color:var(--dsw-alias-state-success-primary)}
.ln-fail{color:var(--dsw-alias-state-error-primary)}
.ln-result{border-top:1px solid var(--dsw-alias-border-l1);padding:12px 14px;background:var(--dsw-alias-bg-layer-2)}
.ln-result-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:12.5px;font-weight:600}
.ln-result-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:8px}
.ln-result-box{background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:8px 9px;min-width:0}
.ln-result-label{font-size:10.5px;letter-spacing:.3px;text-transform:uppercase;color:var(--dsw-alias-label-secondary);margin-bottom:4px}
.ln-result-value{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:break-word;max-height:180px;overflow:auto}
.ln-inline-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.ln-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.ln-field label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.ln-field .ln-input,.ln-field .ln-select,.ln-field .ln-textarea{width:100%}
.ln-field-full{grid-column:1/-1}
.ln-check{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--dsw-alias-label-primary);cursor:pointer;user-select:none;padding-top:18px}
.ln-check input{width:14px;height:14px;accent-color:var(--dsw-alias-brand-primary)}
.ln-review{display:grid;grid-template-columns:300px minmax(0,1fr);height:100%;min-height:0}
.ln-review[data-ai="true"]{grid-template-columns:300px minmax(0,1fr) 360px}
.ln-note-main{min-width:0;min-height:0;overflow:auto;padding:18px 22px 34px}
.ln-note-head{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.ln-note-title{margin:0;font-size:18px;line-height:1.35;font-weight:650;flex:1;min-width:220px}
.ln-note-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-left:auto}
.ln-note-meta{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.ln-note-path{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:2px}
.ln-md{font-size:13px;line-height:1.75;overflow-wrap:break-word}
.ln-md h1{font-size:20px;line-height:1.4;margin:6px 0 10px;font-weight:650}
.ln-md h2{font-size:16px;line-height:1.45;margin:22px 0 8px;padding-left:9px;border-left:3px solid var(--dsw-alias-brand-primary);font-weight:650}
.ln-md h3{font-size:14px;line-height:1.5;margin:17px 0 7px;font-weight:600;color:var(--dsw-alias-label-primary)}
.ln-md h4{font-size:13px;margin:14px 0 6px}
.ln-md p{margin:0 0 10px}
.ln-md ul,.ln-md ol{padding-left:22px;margin:8px 0}
.ln-md li{margin:4px 0}
.ln-md blockquote{margin:12px 0;padding:8px 12px;border-left:3px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:0 6px 6px 0}
.ln-md code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em;background:var(--dsw-alias-bg-layer-2);padding:1px 4px;border-radius:4px}
.ln-md a{color:var(--dsw-alias-brand-primary);text-decoration:none}
.ln-md a:hover{text-decoration:underline}
.ln-md hr{border:0;border-top:1px solid var(--dsw-alias-border-l1);margin:20px 0}
.ln-codeblock{margin:10px 0;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-layer-1)}
.ln-codeblock-head{display:flex;align-items:center;justify-content:space-between;padding:4px 9px;font-size:10px;letter-spacing:.4px;text-transform:uppercase;color:var(--dsw-alias-label-secondary);border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
.ln-codeblock pre{margin:0;padding:10px 12px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.65;white-space:pre}
.ln-codeblock code{background:transparent;padding:0}
.ln-table-wrap{overflow:auto;margin:10px 0}
.ln-md table{border-collapse:collapse;width:100%;font-size:12px}
.ln-md th,.ln-md td{border:1px solid var(--dsw-alias-border-l1);padding:6px 8px;text-align:left;vertical-align:top}
.ln-md th{background:var(--dsw-alias-bg-layer-2)}
.ln-note-editor{display:flex;flex-direction:column;gap:8px;min-height:420px}
.ln-note-editor textarea{flex:1;min-height:520px;width:100%;box-sizing:border-box;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.65;tab-size:2;white-space:pre;overflow:auto}
.ln-editor-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ln-ai{border-left:1px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;min-height:0;background:var(--dsw-alias-bg-layer-1)}
.ln-ai-head{display:flex;align-items:center;gap:8px;padding:11px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}
.ln-ai-title{font-size:12.5px;font-weight:600}
.ln-ai-mode{margin-left:auto;flex:none}
.ln-ai-mode button{font-size:10.5px;padding:6px 8px;white-space:nowrap;min-width:44px}
.ln-ai-head .ln-iconbtn{margin-left:6px}
.ln-proposal-editor{width:100%;min-height:420px;box-sizing:border-box;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.6;white-space:pre;overflow:auto}
.ln-edit-ops{display:flex;flex-direction:column;gap:4px;margin-top:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1)}
.ln-edit-op{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-primary)}
.ln-ai-body{flex:1;min-height:0;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
.ln-ai-empty{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);padding:10px 4px}
.ln-msg{max-width:100%;border-radius:9px;padding:8px 10px;font-size:12px;line-height:1.6;overflow-wrap:break-word}
.ln-msg.user{align-self:flex-end;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.ln-msg.assistant{align-self:flex-start;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.ln-msg .ln-md{font-size:12px;line-height:1.65}
.ln-msg .ln-md h1{font-size:15px}.ln-msg .ln-md h2{font-size:13.5px;margin:14px 0 6px}.ln-msg .ln-md h3{font-size:12.5px;margin:11px 0 5px}
.ln-msg .ln-md p{margin:0 0 7px}
.ln-ai-quick{display:flex;gap:5px;flex-wrap:wrap;padding:8px 12px 0;flex:none}
.ln-ai-quick .ln-chip{font-size:10.5px;padding:5px 7px}
.ln-ai-compose{border-top:1px solid var(--dsw-alias-border-l1);padding:9px 10px;display:flex;flex-direction:column;gap:6px;flex:none}
.ln-ai-compose textarea{width:100%;box-sizing:border-box;min-height:54px;max-height:150px;resize:vertical;font:inherit;font-size:12px;line-height:1.5;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:7px 8px}
.ln-ai-actions{display:flex;align-items:center;gap:6px;justify-content:flex-end}
.ln-ai-error{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-state-error-primary);padding:6px 2px}
.ln-modal-backdrop{position:fixed;inset:0;background:color-mix(in srgb,var(--dsw-alias-bg-base) 62%,transparent);z-index:80;display:flex;align-items:center;justify-content:center;padding:24px}
.ln-modal{width:min(720px,calc(100vw - 36px));max-height:min(86vh,900px);display:flex;flex-direction:column;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:14px;box-shadow:0 18px 60px color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);overflow:hidden}
.ln-modal-head{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}
.ln-modal-title{margin:0;font-size:14px;font-weight:650}
.ln-modal-body{padding:16px;overflow:auto;min-height:0}
.ln-modal-foot{display:flex;align-items:center;gap:8px;justify-content:flex-end;padding:11px 16px;border-top:1px solid var(--dsw-alias-border-l1);flex:none}
.ln-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:100;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);box-shadow:0 8px 30px color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);border-radius:999px;padding:9px 15px;font-size:12px;line-height:1.4;max-width:min(560px,calc(100vw - 40px));display:flex;align-items:center;gap:7px}
.ln-toast[data-kind="error"]{color:var(--dsw-alias-state-error-primary)}
.ln-spinner{width:13px;height:13px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);animation:ln-spin .8s linear infinite;display:inline-block;flex:none}
@keyframes ln-spin{to{transform:rotate(360deg)}}
.ln-divider{height:1px;background:var(--dsw-alias-border-l1);margin:14px 0}
.ln-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:11.5px;line-height:1.5}
.ln-kv dt{color:var(--dsw-alias-label-secondary)}
.ln-kv dd{margin:0;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.ln-settings-grid{display:grid;grid-template-columns:1fr;gap:14px}
.ln-settings-section{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:12px;background:var(--dsw-alias-bg-layer-1)}
.ln-settings-section h3{margin:0 0 9px;font-size:12.5px;font-weight:650}
.ln-settings-row{display:flex;gap:7px;align-items:flex-end;flex-wrap:wrap}
.ln-settings-row .ln-field{flex:1;min-width:180px}
.ln-inline-note{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);margin-top:7px}
.ln-link{color:var(--dsw-alias-brand-primary);text-decoration:none;background:none;border:0;padding:0;font:inherit;cursor:pointer}
.ln-link:hover{text-decoration:underline}
.ln-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.ln-scroll{overflow:auto}
.ln-fade{animation:ln-fade .18s ease-out}
@keyframes ln-fade{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
@media (max-width: 1180px){.ln-review,.ln-review[data-ai="true"]{grid-template-columns:270px minmax(0,1fr)}.ln-review[data-ai="true"]{grid-template-rows:minmax(0,1fr) minmax(220px,42%)}.ln-ai{grid-column:1/-1;border-left:0;border-top:1px solid var(--dsw-alias-border-l1);max-height:420px;min-height:0}}
@media (max-width: 860px){.ln-practice{grid-template-columns:1fr;grid-template-rows:minmax(220px,38vh) minmax(0,1fr)}.ln-problem-pane{border-right:0;border-bottom:1px solid var(--dsw-alias-border-l1)}.ln-review,.ln-review[data-ai="true"]{grid-template-columns:1fr;grid-template-rows:minmax(200px,32vh) minmax(0,1fr)}.ln-review[data-ai="true"]{grid-template-rows:minmax(180px,30vh) minmax(0,1fr) minmax(180px,32vh)}.ln-note-pane{border-right:0;border-bottom:1px solid var(--dsw-alias-border-l1)}.ln-ai{grid-column:1/-1;border-left:0;border-top:1px solid var(--dsw-alias-border-l1);max-height:360px;min-height:0}.ln-sub{max-width:240px}.ln-header{padding:12px 14px}.ln-detail,.ln-note-main{padding:14px}.ln-modal-backdrop{padding:12px}}
`;

    /* ------------------------------------------------------------------ *
     * Small controls
     * ------------------------------------------------------------------ */

    function Spinner() {
      return h('span', { className: 'ln-spinner', 'aria-hidden': true });
    }

    function Btn(props) {
      const className = [
        'ln-btn',
        props.variant === 'primary' ? 'ln-btn-primary' : '',
        props.variant === 'danger' ? 'ln-btn-danger' : '',
        props.variant === 'ghost' ? 'ln-btn-ghost' : '',
        props.className || '',
      ]
        .filter(Boolean)
        .join(' ');
      return h(
        'button',
        {
          type: props.type || 'button',
          className,
          onClick: props.onClick,
          disabled: props.disabled,
          title: props.title,
          style: props.style,
          'aria-label': props.ariaLabel,
        },
        props.icon || null,
        props.children,
      );
    }

    function IconBtn(props) {
      return h(
        'button',
        {
          type: 'button',
          className: `ln-iconbtn ${props.className || ''}`,
          onClick: props.onClick,
          title: props.title,
          'aria-label': props.title,
          disabled: props.disabled,
        },
        props.children,
      );
    }

    function Chip(props) {
      return h(
        'button',
        {
          type: 'button',
          className: 'ln-chip',
          'data-active': String(!!props.active),
          'aria-pressed': !!props.active,
          onClick: props.onClick,
          title: props.title,
        },
        props.dot ? h('span', { className: `ln-dot ${props.dot}` }) : null,
        props.children,
      );
    }

    function Field(props) {
      return h(
        'div',
        { className: `ln-field ${props.full ? 'ln-field-full' : ''}` },
        props.label ? h('label', null, props.label) : null,
        props.children,
        props.hint ? h('span', { className: 'ln-inline-note' }, props.hint) : null,
      );
    }

    function Modal(props) {
      const boxRef = useRef(null);
      useEffect(() => {
        const handler = (event) => {
          if (event.key === 'Escape' && !props.busy) props.onClose();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
      }, [props.onClose, props.busy]);

      useEffect(() => {
        const box = boxRef.current;
        if (!box) return undefined;
        const focusables = () =>
          Array.from(
            box.querySelectorAll(
              'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]',
            ),
          ).filter((item) => item.getAttribute('tabindex') !== '-1');
        const first = box.querySelector('input,textarea,select') || focusables()[0];
        if (first) {
          window.requestAnimationFrame(() => {
            try {
              first.focus();
            } catch {
              /* element may have unmounted */
            }
          });
        }
        const trap = (event) => {
          if (event.key !== 'Tab') return;
          const items = focusables();
          if (items.length === 0) return;
          const current = document.activeElement;
          const index = items.indexOf(current);
          if (event.shiftKey && (index <= 0 || index === -1)) {
            event.preventDefault();
            items[items.length - 1].focus();
          } else if (!event.shiftKey && (index === -1 || index === items.length - 1)) {
            event.preventDefault();
            items[0].focus();
          }
        };
        box.addEventListener('keydown', trap);
        return () => box.removeEventListener('keydown', trap);
      }, []);

      return h(
        'div',
        {
          className: 'ln-modal-backdrop',
          role: 'presentation',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget && !props.busy) props.onClose();
          },
        },
        h(
          'div',
          { className: 'ln-modal ln-fade', role: 'dialog', 'aria-modal': 'true', 'aria-label': props.title, ref: boxRef },
          h(
            'div',
            { className: 'ln-modal-head' },
            h('h2', { className: 'ln-modal-title' }, props.title),
            h('div', { style: { marginLeft: 'auto' } }, h(IconBtn, { onClick: props.busy ? null : props.onClose, title: props.closeLabel || 'Close' }, h(CloseIcon, null))),
          ),
          h('div', { className: 'ln-modal-body' }, props.children),
          props.footer ? h('div', { className: 'ln-modal-foot' }, props.footer) : null,
        ),
      );
    }

    function Toast(props) {
      if (!props.toast) return null;
      return h(
        'div',
        { className: 'ln-toast', 'data-kind': props.toast.kind || 'ok', role: 'status' },
        props.toast.kind === 'error' ? h('span', { className: 'ln-fail' }, '!') : h('span', { className: 'ln-success' }, '✓'),
        h('span', null, props.toast.text),
      );
    }

    function EmptyArt() {
      return h(
        'svg',
        { width: 46, height: 46, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M7 8.5A2.5 2.5 0 0 1 9.5 6H18v24H9.5A2.5 2.5 0 0 1 7 27.5z', stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M18 6h8.5A2.5 2.5 0 0 1 29 8.5v19a2.5 2.5 0 0 1-2.5 2.5H18', stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M12 13l-2 2.5 2 2.5M16 13l2 2.5-2 2.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }

    function CloseIcon() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', 'aria-hidden': true }, h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
    }

    function SearchIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true }, h('circle', { cx: 7, cy: 7, r: 4.2, stroke: 'currentColor', strokeWidth: 1.4, fill: 'none' }), h('path', { d: 'M10.2 10.2L14 14', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }));
    }

    function SettingsIcon() {
      return h(
        'svg',
        { width: 15, height: 15, viewBox: '0 0 18 18', 'aria-hidden': true },
        h('circle', { cx: 9, cy: 9, r: 2.4, stroke: 'currentColor', strokeWidth: 1.4, fill: 'none' }),
        h('path', {
          d: 'M9 2.2v1.6M9 14.2v1.6M2.2 9h1.6M14.2 9h1.6M4.2 4.2l1.1 1.1M12.7 12.7l1.1 1.1M13.8 4.2l-1.1 1.1M5.3 12.7l-1.1 1.1',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
      );
    }

    function PlayIcon() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', 'aria-hidden': true }, h('path', { d: 'M5 3.2l7 4.8-7 4.8z', fill: 'currentColor' }));
    }

    function BookIcon() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 18 18', 'aria-hidden': true },
        h('path', { d: 'M3 4.5A1.5 1.5 0 0 1 4.5 3H9v12H4.5A1.5 1.5 0 0 1 3 13.5z', stroke: 'currentColor', strokeWidth: 1.3, fill: 'none' }),
        h('path', { d: 'M9 3h4.5A1.5 1.5 0 0 1 15 4.5v9a1.5 1.5 0 0 1-1.5 1.5H9', stroke: 'currentColor', strokeWidth: 1.3, fill: 'none' }),
      );
    }

    function SparkIcon() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 18 18', 'aria-hidden': true },
        h('path', { d: 'M9 2.2l1.2 4.2L14.4 7.6l-4.2 1.2L9 13l-1.2-4.2L3.6 7.6l4.2-1.2z', fill: 'currentColor', opacity: 0.92 }),
        h('path', { d: 'M14 11.2l.6 2.1 2.1.6-2.1.6-.6 2.1-.6-2.1-2.1-.6 2.1-.6z', fill: 'currentColor', opacity: 0.55 }),
      );
    }

    function ExternalIcon() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 16 16', 'aria-hidden': true }, h('path', { d: 'M6 3h7v7M13 3L6.5 9.5M3 5.2V13h7.8', stroke: 'currentColor', strokeWidth: 1.4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    /* ------------------------------------------------------------------ *
     * Practice
     * ------------------------------------------------------------------ */

    function ProblemListItem({ item, active, i18n, onClick }) {
      const key = difficultyKey(item.difficulty);
      return h(
        'button',
        {
          type: 'button',
          className: 'ln-list-item',
          'data-active': String(active),
          onClick,
          title: item.title,
        },
        h(
          'div',
          { className: 'ln-list-top' },
          h('span', { className: 'ln-list-id' }, item.id ? `#${item.id}` : '—'),
          h('span', { className: 'ln-list-title' }, item.title || item.titleEn || item.slug),
          item.hot100 ? h('span', { className: 'ln-badge ln-difficulty-medium', style: { fontSize: '9px', padding: '2px 4px' } }, 'HOT') : null,
        ),
        h(
          'div',
          { className: 'ln-list-meta' },
          h('span', { className: `ln-dot ${key}`, title: item.difficulty }),
          h('span', { style: { fontSize: '10.5px' }, className: `ln-difficulty-${key}` }, item.difficulty || ''),
          (item.tags || []).slice(0, 2).map((tag) => h('span', { className: 'ln-list-tag', key: tag }, tag)),
        ),
      );
    }

    function CodePanel(props) {
      const { i18n, detail, lang, setLang, code, setCode, result, running, runKind, engine, setEngine, run, submit, judgeExamples, addOpen, setAddOpen, canAdd, settings, toast } = props;
      const [cases, setCases] = useState(['']);
      const [caseIndex, setCaseIndex] = useState(0);
      const [dataInput, setDataInput] = useState('');
      const [custom, setCustom] = useState(false);
      const areaRef = useRef(null);

      useEffect(() => {
        const next = parseExamples(detail);
        setCases(next);
        setCaseIndex(0);
        setDataInput(next[0] || '');
        setCustom(false);
      }, [detail.slug, detail.exampleTestcases, detail.jsonExampleTestcases]);

      useEffect(() => {
        if (custom) return;
        setDataInput(cases[caseIndex] || '');
      }, [caseIndex, cases, custom]);

      const snippets = detail.snippets || [];
      const currentSnippet = snippets.find((item) => item.langSlug === lang);
      const localSupported = ['javascript', 'python3', 'python'].includes(String(lang).toLowerCase());

      const changeLang = (nextLang) => {
        setLang(nextLang);
        const snippet = snippets.find((item) => item.langSlug === nextLang);
        setCode(snippet ? snippet.code : '');
        setCustom(false);
      };

      const resetCode = () => {
        const snippet = snippets.find((item) => item.langSlug === lang);
        setCode(snippet ? snippet.code : '');
      };

      const onKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.currentTarget.blur();
          return;
        }
        if (event.key !== 'Tab') return;
        event.preventDefault();
        const target = event.currentTarget;
        const start = target.selectionStart;
        const end = target.selectionEnd;
        const next = `${code.slice(0, start)}  ${code.slice(end)}`;
        setCode(next);
        window.requestAnimationFrame(() => {
          try {
            target.selectionStart = target.selectionEnd = start + 2;
          } catch {
            /* textarea may have unmounted */
          }
        });
      };

      const retry = (options) => run({ dataInput, engine: options?.engine || engine });

      return h(
        'section',
        { className: 'ln-card' },
        h(
          'div',
          { className: 'ln-card-head' },
          h('span', { className: 'ln-card-title' }, i18n.t('code')),
          h(
            'div',
            { className: 'ln-code-toolbar' },
            h(
              'select',
              {
                className: 'ln-select',
                value: lang,
                onChange: (event) => changeLang(event.target.value),
                'aria-label': i18n.t('language'),
                title: i18n.t('language'),
              },
              snippets.length > 0
                ? snippets.map((item) => h('option', { key: item.langSlug, value: item.langSlug }, item.lang || item.langSlug))
                : h('option', { value: 'javascript' }, 'JavaScript'),
            ),
            h(Btn, { variant: 'ghost', onClick: resetCode, title: i18n.t('resetTemplate') }, i18n.t('reset')),
            h(
              Btn,
              {
                variant: 'ghost',
                onClick: () => {
                  copyText(code)
                    .then(() => toast(i18n.t('toastCopied'), 'ok'))
                    .catch(() => toast(i18n.t('copyFail'), 'error'));
                },
                title: i18n.t('copyCode'),
              },
              i18n.t('copy'),
            ),
          ),
          h(
            'div',
            { className: 'ln-card-actions' },
            h(
              'select',
              {
                className: 'ln-select',
                value: engine,
                onChange: (event) => setEngine(event.target.value),
                'aria-label': i18n.t('run'),
                title: `${i18n.t('localRun')} / ${i18n.t('officialRun')}`,
              },
              h('option', { value: 'auto' }, i18n.t('engineAuto')),
              h('option', { value: 'local' }, i18n.t('engineLocal')),
              h('option', { value: 'official', disabled: !settings.hasAuth }, i18n.t('engineOfficial')),
            ),
          ),
        ),
        h(
          'div',
          { className: 'ln-card-body', style: { padding: '10px 12px' } },
          h(
            'div',
            { className: 'ln-code-toolbar', style: { marginBottom: '8px' } },
            h('span', { className: 'ln-hint' }, `${i18n.t('testCase')}：`),
            cases.length > 1
              ? h(
                  'select',
                  {
                    className: 'ln-select',
                    value: String(caseIndex),
                    onChange: (event) => {
                      setCustom(false);
                      setCaseIndex(Number(event.target.value));
                    },
                    'aria-label': i18n.t('testCase'),
                  },
                  cases.map((item, index) => h('option', { key: index, value: String(index) }, i18n.t('caseN', { n: index + 1 }))),
                )
              : null,
            h(Btn, {
              variant: 'ghost',
              onClick: () => {
                setCustom(true);
                if (cases[caseIndex]) setDataInput(cases[caseIndex]);
              },
              title: i18n.t('customCase'),
            }, i18n.t('customCase')),
            custom
              ? h(Btn, {
                  variant: 'ghost',
                  onClick: () => {
                    setCustom(false);
                    setDataInput(cases[caseIndex] || '');
                  },
                  title: i18n.t('restoreExample'),
                }, i18n.t('restoreExample'))
              : null,
            h('span', { style: { marginLeft: 'auto' } }, settings.hasAuth
              ? h('span', { className: 'ln-hint' }, i18n.t('officialHint'))
              : h('span', { className: 'ln-warn' }, i18n.t('localHint'))),
          ),
          h(
            'div',
            { className: 'ln-code-wrap', style: { borderTop: 0, borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--dsw-alias-border-l1)' } },
            h('textarea', {
              ref: areaRef,
              className: 'ln-code-area',
              value: code,
              spellCheck: false,
              onChange: (event) => setCode(event.target.value),
              onKeyDown,
              'aria-label': i18n.t('code'),
              placeholder: currentSnippet ? '' : i18n.t('noCode'),
            }),
            h('span', { className: 'ln-code-count' }, i18n.t('lines', { n: code.split('\n').length })),
          ),
          h(
            'div',
            { className: 'ln-testcase', style: { marginTop: '8px' } },
            h('div', { className: 'ln-hint', style: { marginBottom: '4px' } }, i18n.t('testCase'), ' · ', i18n.t('inputHint')),
            h('textarea', {
              className: 'ln-textarea',
              style: { width: '100%', minHeight: '54px', fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', fontSize: '11.5px' },
              value: dataInput,
              spellCheck: false,
              onChange: (event) => {
                setCustom(true);
                setDataInput(event.target.value);
              },
              'aria-label': i18n.t('testCase'),
            }),
          ),
          h(
            'div',
            { className: 'ln-runbar', style: { borderTop: 0, padding: '10px 0 0', background: 'transparent' } },
            h(Btn, {
              variant: 'primary',
              onClick: () => run({ dataInput, engine }),
              disabled: running,
              icon: running ? h(Spinner) : h(PlayIcon),
            }, running ? (runKind === 'submit' ? i18n.t('submitting') : i18n.t('running')) : i18n.t('run')),
            settings.hasAuth
              ? h(Btn, {
                  variant: 'default',
                  onClick: judgeExamples,
                  disabled: running,
                  title: i18n.t('examplesHint'),
                }, running && runKind === 'examples' ? i18n.t('judgingExamples') : i18n.t('judgeExamples'))
              : null,
            settings.hasAuth
              ? h(Btn, {
                  variant: 'default',
                  onClick: submit,
                  disabled: running,
                  title: i18n.t('sampleOnlyHint'),
                }, running && runKind === 'submit' ? i18n.t('submitting') : i18n.t('submit'))
              : null,
            h('span', { className: 'ln-runbar-spacer' }),
            h(
              Btn,
              {
                variant: 'default',
                onClick: () => setAddOpen(true),
                disabled: !canAdd,
                icon: h(BookIcon),
                title: canAdd ? i18n.t('addToReviewHint') : i18n.t('runToAdd'),
              },
              i18n.t('addToReview'),
            ),
            !canAdd ? h('span', { className: 'ln-hint' }, i18n.t('runToAdd')) : null,
          ),
          !settings.hasAuth && !localSupported
            ? h('div', { className: 'ln-warn', style: { marginTop: '7px' } }, i18n.t('localUnsupported'))
            : null,
        ),
        result ? h(RunResult, { result, i18n, onRetry: retry }) : null,
      );
    }

    function ResultValue({ value }) {
      if (value === null || value === undefined) return h('span', { className: 'ln-hint' }, '—');
      if (Array.isArray(value)) {
        if (value.length === 0) return h('span', { className: 'ln-hint' }, '[]');
        return h('div', null, value.map((item, index) => h('div', { key: index }, stringify(item))));
      }
      return h('span', null, stringify(value));
    }

    function RunResult({ result, i18n, onRetry }) {
      const status = result.ok && result.passed !== false;
      const label = result.passed === true ? i18n.t('passed') : result.passed === false ? i18n.t('failed') : result.ok ? result.statusMsg || i18n.t('localRun') : i18n.t('runError');
      return h(
        'div',
        { className: 'ln-result ln-fade' },
        h(
          'div',
          { className: 'ln-result-head' },
          h('span', { className: result.ok ? (status ? 'ln-success' : 'ln-fail') : 'ln-fail' }, result.ok ? (result.passed === true ? '✓ ' : result.passed === false ? '✕ ' : '• ') : '! '),
          h('span', { className: result.ok && status ? 'ln-success' : 'ln-fail' }, label),
          result.engine ? h('span', { className: 'ln-list-tag' }, result.kind === 'submit' ? i18n.t('submitRun') : result.kind === 'examples' ? i18n.t('examplesRun') : result.engine === 'official' ? i18n.t('officialRun') : i18n.t('localRun')) : null,
          result.statusCode !== undefined && result.statusCode !== null ? h('span', { className: 'ln-hint' }, `status_code=${result.statusCode}`) : null,
          result.durationMs ? h('span', { className: 'ln-hint' }, `${result.durationMs} ms`) : null,
          result.runtime ? h('span', { className: 'ln-hint' }, `${i18n.t('runtime')} ${result.runtime}`) : null,
          result.memory ? h('span', { className: 'ln-hint' }, `${i18n.t('memory')} ${result.memory}`) : null,
        ),
        result.kind === 'examples'
          ? h('div', { className: 'ln-hint', style: { marginTop: '6px' } }, i18n.t('examplesHint'))
          : result.engine === 'official' && result.kind !== 'submit'
            ? h('div', { className: 'ln-hint', style: { marginTop: '6px' } }, i18n.t('sampleOnlyHint'))
            : null,
        result.error ? h('div', { className: 'ln-error' }, result.error) : null,
        result.compileError ? h('div', null, h('div', { className: 'ln-result-label' }, i18n.t('compileError')), h('pre', { className: 'ln-error' }, result.compileError)) : null,
        result.runtimeError ? h('div', null, h('div', { className: 'ln-result-label' }, i18n.t('runtimeError')), h('pre', { className: 'ln-error' }, result.runtimeError)) : null,
        result.ok
          ? h(
              'div',
              { className: 'ln-result-grid' },
              h(
                'div',
                { className: 'ln-result-box' },
                h('div', { className: 'ln-result-label' }, i18n.t('output')),
                h('div', { className: 'ln-result-value' }, h(ResultValue, { value: result.output })),
              ),
              result.expected && result.expected.length > 0
                ? h(
                    'div',
                    { className: 'ln-result-box' },
                    h('div', { className: 'ln-result-label' }, i18n.t('expected')),
                    h('div', { className: 'ln-result-value' }, h(ResultValue, { value: result.expected })),
                  )
                : null,
              result.compare
                ? h(
                    'div',
                    { className: 'ln-result-box' },
                    h('div', { className: 'ln-result-label' }, 'compare_result'),
                    h('div', { className: 'ln-result-value' }, result.compare),
                  )
                : null,
              result.totalTestcases !== null && result.totalTestcases !== undefined
                ? h(
                    'div',
                    { className: 'ln-result-box' },
                    h('div', { className: 'ln-result-label' }, 'testcases'),
                    h('div', { className: 'ln-result-value' }, `${result.totalCorrect ?? '?'} / ${result.totalTestcases}`),
                  )
                : null,
            )
          : null,
        result.logs && result.logs.length > 0
          ? h(
              'details',
              { style: { marginTop: '8px' } },
              h('summary', { className: 'ln-hint', style: { cursor: 'pointer' } }, 'console'),
              h('pre', { className: 'ln-result-value', style: { marginTop: '5px' } }, result.logs.join('\n')),
            )
          : null,
        result.fallback
          ? h(
              'div',
              { style: { marginTop: '9px' } },
              h(
                Btn,
                {
                  onClick: () => onRetry({ engine: result.fallback }),
                },
                result.fallback === 'local' ? i18n.t('fallbackLocal') : i18n.t('fallbackOfficial'),
              ),
            )
          : null,
        result.ok && result.passed !== false
          ? h('div', { className: 'ln-hint', style: { marginTop: '8px' } }, i18n.t('addToReviewHint'))
          : null,
      );
    }

    function AddReviewDialog(props) {
      const { i18n, detail, code, lang, result, onClose, onOpenNote, toast } = props;
      const [title, setTitle] = useState(detail.title || '');
      const [categories, setCategories] = useState((detail.tags || []).join('、'));
      const [difficulty, setDifficulty] = useState(detail.difficulty || '未标注');
      const [hot100, setHot100] = useState(detail.hot100 === true);
      const [methodIdea, setMethodIdea] = useState('');
      const [complexity, setComplexity] = useState('');
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState('');
      const [done, setDone] = useState(null);

      const submit = async () => {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
          const payload = await api('/review/create', {
            method: 'POST',
            body: {
              problem: {
                id: detail.id,
                title,
                slug: detail.slug,
                difficulty,
                tags: splitCategories(categories),
                hot100,
                url: detail.url,
              },
              categories: splitCategories(categories),
              difficulty,
              hot100,
              methodIdea,
              complexity,
              description: detail.contentText || '',
              code,
              language: lang,
              source: detail.url,
              append: true,
            },
          });
          setDone(payload);
          toast(payload.existed ? i18n.t('existsAppend') : i18n.t('added'), 'ok');
        } catch (err) {
          setError(err.message || i18n.t('unknownError'));
        } finally {
          setBusy(false);
        }
      };

      return h(
        Modal,
        {
          title: i18n.t('addToReview'),
          onClose,
          busy,
          closeLabel: i18n.t('close'),
          footer: done
            ? [
                h(Btn, { key: 'close', onClick: onClose }, i18n.t('close')),
                h(Btn, { key: 'open', variant: 'primary', onClick: () => onOpenNote(done.name) }, i18n.t('openNote')),
              ]
            : [
                h(Btn, { key: 'cancel', onClick: onClose, disabled: busy }, i18n.t('cancel')),
                h(Btn, { key: 'save', variant: 'primary', onClick: submit, disabled: busy, icon: busy ? h(Spinner) : h(BookIcon) }, busy ? i18n.t('saving') : i18n.t('addToReview')),
              ],
        },
        done
          ? h(
              'div',
              null,
              h('p', { className: 'ln-hint' }, done.existed ? i18n.t('existsAppend') : i18n.t('added')),
              h('p', { className: 'ln-note-path' }, done.name),
              done.existed ? h('p', { className: 'ln-hint' }, i18n.t('duplicateHint')) : null,
            )
          : h(
              'div',
              { className: 'ln-inline-form' },
              h(Field, { label: i18n.t('problemTitle') }, h('input', { className: 'ln-input', value: title, 'aria-label': i18n.t('problemTitle'), onChange: (event) => setTitle(event.target.value) })),
              h(Field, { label: i18n.t('categories') }, h('input', { className: 'ln-input', value: categories, 'aria-label': i18n.t('categories'), onChange: (event) => setCategories(event.target.value) })),
              h(Field, { label: i18n.t('difficultyLabel') },
                h('select', { className: 'ln-select', value: difficulty, 'aria-label': i18n.t('difficultyLabel'), onChange: (event) => setDifficulty(event.target.value) },
                  ['简单', '中等', '困难', '未标注'].map((item) => h('option', { key: item, value: item }, item)),
                ),
              ),
              h('label', { className: 'ln-check' }, h('input', { type: 'checkbox', checked: hot100, onChange: (event) => setHot100(event.target.checked) }), i18n.t('hot100Label')),
              h(Field, { label: i18n.t('methodIdea'), full: true }, h('textarea', { className: 'ln-textarea', style: { minHeight: '80px' }, value: methodIdea, placeholder: i18n.t('methodIdeaPlaceholder'), onChange: (event) => setMethodIdea(event.target.value) })),
              h(Field, { label: i18n.t('complexity') }, h('input', { className: 'ln-input', value: complexity, 'aria-label': i18n.t('complexity'), placeholder: '时间 O(n)，空间 O(1)', onChange: (event) => setComplexity(event.target.value) })),
              error ? h('div', { className: 'ln-error ln-field-full' }, error) : null,
              h('p', { className: 'ln-inline-note ln-field-full' }, i18n.t('duplicateHint')),
            ),
      );
    }

    function ProblemDetail(props) {
      const { problem, i18n, settings, onOpenNote, toast } = props;
      const [detail, setDetail] = useState(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState('');
      const [lang, setLang] = useState('javascript');
      const [preferredLang, setPreferredLang] = useState(() => {
        try {
          return window.localStorage.getItem(LANG_KEY) || settings.lastLanguage || 'javascript';
        } catch {
          return settings.lastLanguage || 'javascript';
        }
      });
      const [code, setCode] = useState('');
      const [engine, setEngine] = useState('auto');
      const [result, setResult] = useState(null);
      const [lastRun, setLastRun] = useState(null);
      const [running, setRunning] = useState(false);
      const [runKind, setRunKind] = useState('run');
      const [addOpen, setAddOpen] = useState(false);
      const [showHints, setShowHints] = useState(false);
      const [reloadKey, setReloadKey] = useState(0);
      const requestRef = useRef(0);
      const activeRef = useRef(true);

      useEffect(() => {
        activeRef.current = true;
        const id = ++requestRef.current;
        setLoading(true);
        setError('');
        setDetail(null);
        setResult(null);
        setLastRun(null);
        api(`/problem?slug=${encodeURIComponent(problem.slug)}`)
          .then((value) => {
            if (!activeRef.current || id !== requestRef.current) return;
            setDetail(value);
            const snippets = value.snippets || [];
            const preferred = snippets.some((item) => item.langSlug === preferredLang)
              ? preferredLang
              : snippets.some((item) => item.langSlug === 'javascript')
                ? 'javascript'
                : snippets[0]?.langSlug || 'javascript';
            setLang(preferred);
            setCode(snippets.find((item) => item.langSlug === preferred)?.code || '');
            setLoading(false);
          })
          .catch((err) => {
            if (!activeRef.current || id !== requestRef.current) return;
            setError(err.message || i18n.t('detailError'));
            setLoading(false);
          });
        return () => {
          activeRef.current = false;
        };
      }, [problem.slug, reloadKey, i18n]);

      const run = useCallback(
        async (override) => {
          if (!detail || running) return;
          const dataInput = override && typeof override.dataInput === 'string' ? override.dataInput : '';
          const selectedEngine = override && override.engine ? override.engine : engine;
          setRunKind('run');
          setRunning(true);
          setResult(null);
          try {
            const payload = await api('/run', {
              method: 'POST',
              body: {
                slug: detail.slug,
                lang,
                code,
                dataInput,
                engine: selectedEngine,
              },
            });
            setResult(payload);
            setLastRun(payload);
          } catch (err) {
            const payload = err.payload || { ok: false, engine: selectedEngine, error: err.message };
            setResult(payload);
            setLastRun(payload);
          } finally {
            setRunning(false);
          }
        },
        [detail, running, engine, lang, code],
      );

      const submit = useCallback(async () => {
        if (!detail || running) return;
        setRunKind('submit');
        setRunning(true);
        setResult(null);
        try {
          const payload = await api('/submit', {
            method: 'POST',
            body: { slug: detail.slug, lang, code },
          });
          setResult(payload);
          setLastRun(payload);
        } catch (err) {
          const payload = err.payload || { ok: false, engine: 'official', kind: 'submit', error: err.message };
          setResult(payload);
          setLastRun(payload);
        } finally {
          setRunning(false);
        }
      }, [detail, running, lang, code]);

      const judgeExamples = useCallback(async () => {
        if (!detail || running) return;
        setRunKind('examples');
        setRunning(true);
        setResult(null);
        try {
          const payload = await api('/judge-examples', {
            method: 'POST',
            body: { slug: detail.slug, lang, code },
          });
          setResult(payload);
          setLastRun(payload);
        } catch (err) {
          const payload = err.payload || { ok: false, engine: 'official', kind: 'examples', error: err.message };
          setResult(payload);
          setLastRun(payload);
        } finally {
          setRunning(false);
        }
      }, [detail, running, lang, code]);

      const changeLang = (nextLang) => {
        setLang(nextLang);
        setPreferredLang(nextLang);
        try {
          window.localStorage.setItem(LANG_KEY, nextLang);
        } catch {
          /* preference storage is optional */
        }
        api('/config', { method: 'POST', body: { lastLanguage: nextLang } }).catch(() => {});
        setCode(detail?.snippets?.find((item) => item.langSlug === nextLang)?.code || '');
        setResult(null);
        setLastRun(null);
      };

      const changeCode = (value) => {
        setCode(value);
        if (lastRun) {
          setLastRun(null);
          setResult(null);
        }
      };

      if (loading) {
        return h('div', { className: 'ln-empty' }, h(Spinner), h('p', null, i18n.t('statementLoading')));
      }
      if (error) {
        return h(
          'div',
          { className: 'ln-empty' },
          h('h3', null, i18n.t('detailError')),
          h('p', null, error),
          h(Btn, { onClick: () => setReloadKey((value) => value + 1), variant: 'primary' }, i18n.t('retry')),
        );
      }
      if (!detail) return null;

      const key = difficultyKey(detail.difficulty);
      const canAdd = !!(lastRun && lastRun.ok && lastRun.passed !== false);
      return h(
        'div',
        { className: 'ln-detail ln-fade' },
        h(
          'div',
          { className: 'ln-problem-head' },
          h(
            'div',
            { className: 'ln-problem-title-row' },
            h('span', { className: 'ln-problem-id' }, detail.id ? `#${detail.id}` : ''),
            h('h1', { className: 'ln-problem-title' }, detail.title || detail.titleEn || problem.title),
            h(
              'div',
              { className: 'ln-problem-actions' },
              detail.url ? h('a', { className: 'ln-btn', href: detail.url, target: '_blank', rel: 'noreferrer noopener' }, i18n.t('openLeetCode'), h(ExternalIcon)) : null,
            ),
          ),
          h(
            'div',
            { className: 'ln-meta-row' },
            h('span', { className: `ln-badge ln-difficulty-${key}` }, detail.difficulty || ''),
            detail.hot100 ? h('span', { className: 'ln-badge ln-difficulty-medium' }, 'Hot 100') : null,
            (detail.tags || []).map((tag) => h('span', { className: 'ln-list-tag', key: tag }, tag)),
            detail.paidOnly ? h('span', { className: 'ln-badge ln-difficulty-hard' }, 'Premium') : null,
          ),
        ),
        h(
          'section',
          { className: 'ln-card' },
          h('div', { className: 'ln-card-head' }, h('span', { className: 'ln-card-title' }, i18n.t('statement'))),
          h(
            'div',
            { className: 'ln-card-body' },
            detail.contentHtml
              ? h('div', { className: 'ln-statement', dangerouslySetInnerHTML: { __html: sanitizeProblemHtml(detail.contentHtml) } })
              : h('p', { className: 'ln-hint' }, i18n.t('noCode')),
            detail.hints && detail.hints.length > 0
              ? h(
                  'div',
                  { style: { marginTop: '12px' } },
                  h(
                    Btn,
                    { variant: 'ghost', onClick: () => setShowHints(!showHints) },
                    `${i18n.t('hints')} (${detail.hints.length})`,
                  ),
                  showHints
                    ? h('ol', { style: { margin: '8px 0 0', paddingLeft: '20px', fontSize: '12px', lineHeight: 1.7, color: 'var(--dsw-alias-label-secondary)' } },
                        detail.hints.map((hint, index) => h('li', { key: index }, hint)),
                      )
                    : null,
                )
              : null,
          ),
        ),
        h(CodePanel, {
          i18n,
          detail,
          settings,
          lang,
          setLang: changeLang,
          code,
          setCode: changeCode,
          result,
          running,
          runKind,
          engine,
          setEngine,
          run,
          submit,
          judgeExamples,
          addOpen,
          setAddOpen,
          canAdd,
          toast,
        }),
        addOpen
          ? h(AddReviewDialog, {
              i18n,
              detail,
              code,
              lang,
              result,
              onClose: () => setAddOpen(false),
              onOpenNote: (name) => {
                setAddOpen(false);
                onOpenNote(name);
              },
              toast,
            })
          : null,
      );
    }

    function PracticeView(props) {
      const { i18n, settings, onOpenNote, toast } = props;
      const [scope, setScope] = useState('hot100');
      const [search, setSearch] = useState('');
      const debounced = useDebouncedValue(search, 280);
      const [difficulty, setDifficulty] = useState('');
      const [category, setCategory] = useState('');
      const [list, setList] = useState([]);
      const [total, setTotal] = useState(0);
      const [hasMore, setHasMore] = useState(false);
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState('');
      const [selected, setSelected] = useState(null);
      const requestRef = useRef(0);

      const load = useCallback(
        async (reset) => {
          const id = ++requestRef.current;
          setLoading(true);
          setError('');
          if (reset) {
            setList([]);
            setTotal(0);
            setHasMore(false);
          }
          try {
            const skip = reset ? 0 : list.length;
            const params = new URLSearchParams({
              scope,
              skip: String(skip),
              limit: '100',
              search: debounced,
              difficulty,
              tag: category,
            });
            const payload = await api(`/problems?${params.toString()}`);
            if (id !== requestRef.current) return;
            setList((current) => {
              if (reset) return payload.questions || [];
              const seen = new Set(current.map((item) => item.slug));
              return current.concat((payload.questions || []).filter((item) => !seen.has(item.slug)));
            });
            setTotal(payload.total || 0);
            setHasMore(payload.hasMore === true);
          } catch (err) {
            if (id !== requestRef.current) return;
            setError(err.message || i18n.t('listError'));
          } finally {
            if (id === requestRef.current) setLoading(false);
          }
        },
        [scope, debounced, difficulty, category, list.length, i18n],
      );

      useEffect(() => {
        load(true);
        // `load` is intentionally keyed by the filter values; list.length is
        // read only when appending.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [scope, debounced, difficulty, category]);

      const choose = (item) => {
        setSelected(item);
      };

      const difficultyOptions = [
        ['', i18n.t('allDifficulties')],
        ['EASY', i18n.t('easy')],
        ['MEDIUM', i18n.t('medium')],
        ['HARD', i18n.t('hard')],
      ];
      const categoryEnglish = !/^zh/i.test((typeof navigator !== 'undefined' && navigator.language) || '');

      return h(
        'div',
        { className: 'ln-practice' },
        h(
          'aside',
          { className: 'ln-problem-pane' },
          h(
            'div',
            { className: 'ln-pane-head' },
            h(
              'div',
              { className: 'ln-seg', role: 'group', 'aria-label': i18n.t('practice') },
              h('button', { type: 'button', 'data-active': String(scope === 'all'), onClick: () => { setScope('all'); setSelected(null); } }, i18n.t('all')),
              h('button', { type: 'button', 'data-active': String(scope === 'hot100'), onClick: () => { setScope('hot100'); setSelected(null); } }, i18n.t('hot100')),
            ),
            h('div', { className: 'ln-search' }, h(SearchIcon), h('input', { className: 'ln-input', value: search, onChange: (event) => setSearch(event.target.value), placeholder: i18n.t('searchProblems'), 'aria-label': i18n.t('searchProblems') })),
            h(
              'div',
              { className: 'ln-filter-row' },
              difficultyOptions.map(([value, label]) =>
                h(Chip, { key: value || 'all', active: difficulty === value, onClick: () => setDifficulty(value), dot: value ? value.toLowerCase() : '' }, label),
              ),
            ),
            h(
              'div',
              { className: 'ln-filter-row' },
              h('span', { className: 'ln-hint' }, i18n.t('categories')),
              h(
                'select',
                {
                  className: 'ln-select',
                  value: category,
                  'aria-label': i18n.t('categories'),
                  onChange: (event) => {
                    setCategory(event.target.value);
                    setSelected(null);
                  },
                  style: { flex: '1', minWidth: '130px' },
                },
                h('option', { value: '' }, i18n.t('categoryAll')),
                CATEGORY_OPTIONS.map((option) =>
                  h('option', { key: option.slug, value: option.slug }, categoryEnglish ? option.en : option.zh),
                ),
              ),
            ),
            h(
              'div',
              { className: 'ln-filter-row', style: { justifyContent: 'space-between' } },
              h('span', { className: 'ln-count' }, loading ? i18n.t('loading') : `${total} ${i18n.t('problems') || 'problems'}`),
              h(Btn, { variant: 'ghost', onClick: () => load(true), title: i18n.t('refresh') }, i18n.t('refresh')),
            ),
          ),
          h(
            'div',
            { className: 'ln-list' },
            error ? h('div', { className: 'ln-empty', style: { minHeight: 180 } }, h('p', { className: 'ln-error' }, error), h(Btn, { onClick: () => load(true) }, i18n.t('retry'))) : null,
            !error && list.length === 0 && !loading
              ? h(
                  'div',
                  { className: 'ln-empty', style: { minHeight: 220, gap: '10px' } },
                  h(EmptyArt),
                  h('p', null, i18n.t('noResults')),
                  scope === 'hot100' && (debounced || difficulty || category)
                    ? h(
                        Btn,
                        {
                          variant: 'primary',
                          onClick: () => {
                            setScope('all');
                            setSelected(null);
                          },
                        },
                        i18n.t('searchAll'),
                      )
                    : null,
                  scope === 'hot100' ? h('p', { className: 'ln-hint' }, i18n.t('hot100Hint')) : null,
                )
              : null,
            !error && list.length === 0 && loading ? h('div', { className: 'ln-empty', style: { minHeight: 180 } }, h(Spinner), h('p', null, i18n.t('loading'))) : null,
            list.map((item) => h(ProblemListItem, { key: item.slug, item, active: selected?.slug === item.slug, i18n, onClick: () => choose(item) })),
            hasMore
              ? h(
                  'div',
                  { style: { padding: '8px' } },
                  h(Btn, { onClick: () => load(false), disabled: loading, style: { width: '100%' } }, loading ? i18n.t('loading') : i18n.t('loadMore')),
                )
              : null,
          ),
        ),
        h(
          'section',
          { className: 'ln-detail', style: selected ? { display: 'block' } : { display: 'block', padding: 0 } },
          selected
            ? h(ProblemDetail, { key: selected.slug, problem: selected, i18n, settings, onOpenNote, toast })
            : h(
                'div',
                { className: 'ln-empty' },
                h(EmptyArt),
                h('h2', null, i18n.t('selectProblem')),
                h('p', null, i18n.t('selectProblemHint')),
              ),
        ),
      );
    }


    /* ------------------------------------------------------------------ *
     * Review
     * ------------------------------------------------------------------ */

    function NoteListItem({ note, active, i18n, onClick }) {
      const key = difficultyKey(note.difficulty);
      return h(
        'button',
        {
          type: 'button',
          className: 'ln-list-item',
          'data-active': String(active),
          onClick,
          title: note.title,
        },
        h(
          'div',
          { className: 'ln-list-top' },
          h('span', { className: 'ln-list-id' }, note.id ? `#${note.id}` : '·'),
          h('span', { className: 'ln-list-title' }, note.title || note.name),
          note.hot100 ? h('span', { className: 'ln-badge ln-difficulty-medium', style: { fontSize: '9px', padding: '2px 4px' } }, 'HOT') : null,
        ),
        h(
          'div',
          { className: 'ln-list-meta' },
          h('span', { className: `ln-dot ${key}` }),
          h('span', { style: { fontSize: '10.5px' }, className: `ln-difficulty-${key}` }, note.difficulty || ''),
          (note.categories || []).slice(0, 2).map((tag) => h('span', { className: 'ln-list-tag', key: tag }, tag)),
          note.parseError ? h('span', { className: 'ln-list-tag ln-fail' }, '!') : null,
        ),
      );
    }

    function NoteViewer(props) {
      const { note, content, i18n, onEdit, onDelete, onToggleAi, onNormalize, onFixWithAi, aiOpen, aiAvailable } = props;
      const key = difficultyKey(note.difficulty);
      const [formatOpen, setFormatOpen] = useState(false);
      const [copied, setCopied] = useState(false);
      const [fixing, setFixing] = useState(false);
      const legacyFormat = note.hasLegacyMetadata === true;
      const missingInfo = note.needsInfo === true;
      const needsFormat = note.hasFrontmatter === false || legacyFormat;
      const fixFormat = async () => {
        if (fixing || !onNormalize) return;
        setFixing(true);
        try {
          await onNormalize();
        } finally {
          setFixing(false);
        }
      };
      const copyTemplate = async () => {
        try {
          await navigator.clipboard.writeText(FRONTMATTER_TEMPLATE);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      };
      return h(
        'div',
        { className: 'ln-fade' },
        h(
          'div',
          { className: 'ln-note-head' },
          h('h1', { className: 'ln-note-title' }, note.id ? `${note.id}. ` : '', note.title),
          h(
            'div',
            { className: 'ln-note-actions' },
            note.source
              ? h('a', { className: 'ln-btn', href: note.source, target: '_blank', rel: 'noreferrer noopener' }, i18n.t('openLeetCode'), h(ExternalIcon))
              : null,
            aiAvailable
              ? h(Btn, { variant: aiOpen ? 'primary' : 'default', onClick: onToggleAi, icon: h(SparkIcon) }, i18n.t('aiCoach'))
              : null,
            h(Btn, { onClick: onEdit }, i18n.t('edit')),
            h(Btn, { variant: 'danger', onClick: onDelete }, i18n.t('delete')),
          ),
        ),
        h(
          'div',
          { className: 'ln-note-meta' },
          h('span', { className: `ln-badge ln-difficulty-${key}` }, note.difficulty || ''),
          note.hot100 ? h('span', { className: 'ln-badge ln-difficulty-medium' }, 'Hot 100') : null,
          (note.categories || []).map((tag) => h('span', { className: 'ln-list-tag', key: tag }, tag)),
          h('span', { className: 'ln-count' }, i18n.t('methodCount', { n: note.methodCount || 0 })),
          note.updatedAt ? h('span', { className: 'ln-count' }, `${i18n.t('updated')} ${formatDate(note.updatedAt)}`) : null,
        ),
        h('div', { className: 'ln-note-path' }, `${i18n.t('notePath')}：${note.name}`),
        note.parseError ? h('div', { className: 'ln-warn', style: { marginTop: '8px' } }, note.parseError) : null,
        missingInfo
          ? h(
              'div',
              { className: 'ln-format-banner' },
              h('h3', null, i18n.t('missingInfoTitle')),
              h('p', null, i18n.t('missingInfoHint')),
              h(
                'div',
                { className: 'ln-format-actions' },
                h(Btn, { variant: 'primary', onClick: onEdit }, i18n.t('edit')),
                aiAvailable ? h(Btn, { onClick: () => onFixWithAi(i18n.t('missingInfoAiPrompt')), icon: h(SparkIcon) }, i18n.t('fixWithAi')) : null,
              ),
            )
          : null,
        needsFormat
          ? h(
              'div',
              { className: 'ln-format-banner' },
              h('h3', null, legacyFormat ? i18n.t('legacyTitle') : i18n.t('frontmatterTitle')),
              h('p', null, legacyFormat ? i18n.t('legacyHint') : i18n.t('frontmatterHint')),
              h(
                'div',
                { className: 'ln-format-actions' },
                h(
                  Btn,
                  { variant: 'primary', onClick: fixFormat, disabled: fixing },
                  fixing ? i18n.t('fixingFrontmatter') : legacyFormat ? i18n.t('cleanLegacy') : i18n.t('fixFrontmatter'),
                ),
                aiAvailable ? h(Btn, { onClick: () => onFixWithAi(i18n.t('frontmatterAiPrompt')), icon: h(SparkIcon) }, i18n.t('fixWithAi')) : null,
                h(Btn, { variant: 'ghost', onClick: () => setFormatOpen(true) }, i18n.t('viewFormat')),
              ),
            )
          : null,
        h('div', { className: 'ln-divider' }),
        content
          ? h('div', {
              className: 'ln-md',
              dangerouslySetInnerHTML: {
                __html: renderMarkdown(
                  stripFrontmatter(content)
                    .replace(/^\s*#\s+.+\n+/, '')
                    .replace(/^\s*>\s*难度\s*[:：][^\n]*(?:\n+|$)/, ''),
                ),
              },
            })
          : h('div', { className: 'ln-empty', style: { minHeight: 200 } }, h(EmptyArt), h('p', null, i18n.t('noteEmpty'))),
        formatOpen
          ? h(
              Modal,
              {
                title: i18n.t('formatTemplateTitle'),
                onClose: () => setFormatOpen(false),
                closeLabel: i18n.t('close'),
                footer: h(
                  React.Fragment,
                  null,
                  h(Btn, { onClick: copyTemplate }, copied ? i18n.t('copied') : i18n.t('copyTemplate')),
                  h(Btn, { variant: 'primary', onClick: () => setFormatOpen(false) }, i18n.t('close')),
                ),
              },
              h('p', { className: 'ln-hint' }, i18n.t('frontmatterHint')),
              h('pre', { className: 'ln-format-code' }, FRONTMATTER_TEMPLATE),
            )
          : null,
      );
    }

    function NoteEditor(props) {
      const { note, draft, setDraft, i18n, onSave, onCancel, saving, dirty } = props;
      return h(
        'div',
        { className: 'ln-fade' },
        h(
          'div',
          { className: 'ln-note-head' },
          h('h1', { className: 'ln-note-title' }, note.id ? `${note.id}. ` : '', note.title),
          h(
            'div',
            { className: 'ln-note-actions' },
            h(Btn, { onClick: onCancel, disabled: saving }, i18n.t('cancel')),
            h(Btn, { variant: 'primary', onClick: onSave, disabled: saving, icon: saving ? h(Spinner) : null }, saving ? i18n.t('saving') : i18n.t('saveNote')),
          ),
        ),
        dirty ? h('div', { className: 'ln-warn', style: { marginBottom: '8px' } }, i18n.t('unsaved')) : null,
        h('div', { className: 'ln-note-path' }, `${i18n.t('notePath')}：${note.name}`),
        h(
          'div',
          { className: 'ln-note-editor' },
          h('textarea', {
            className: 'ln-textarea',
            value: draft,
            spellCheck: false,
            onChange: (event) => setDraft(event.target.value),
            'aria-label': i18n.t('notes'),
          }),
          h('div', { className: 'ln-editor-bar' }, h('span', { className: 'ln-hint' }, i18n.t('charCount', { n: draft.length }))),
        ),
      );
    }

    function AiPanel(props) {
      const { note, content, i18n, settings, onOpenSettings, onClose, onApplyEdit, initialMode, initialInput } = props;
      const [mode, setMode] = useState(initialMode === 'edit' ? 'edit' : 'chat');
      const [messages, setMessages] = useState([]);
      const [input, setInput] = useState(initialInput || '');
      const [busy, setBusy] = useState(false);
      const [proposal, setProposal] = useState(null);
      const [applying, setApplying] = useState(false);
      const [error, setError] = useState('');
      const bodyRef = useRef(null);
      const storageKey = `dsh.leetcode-notebook.ai.${note?.name || 'note'}`;

      useEffect(() => {
        if (initialMode === 'edit') setMode('edit');
        if (initialInput) setInput(initialInput);
      }, [initialMode, initialInput]);

      useEffect(() => {
        let next = [];
        try {
          const raw = window.localStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) next = parsed.slice(-24);
          }
        } catch {
          next = [];
        }
        setMessages(next);
        setInput(initialInput || '');
        setError('');
        setProposal(null);
        setApplying(false);
      }, [storageKey, initialInput]);

      useEffect(() => {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-24)));
        } catch {
          /* storage can be unavailable; the conversation still works in memory */
        }
      }, [messages, storageKey]);

      useEffect(() => {
        const el = bodyRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      }, [messages, busy]);

      const send = async (text) => {
        const question = String(text || '').trim();
        if (question === '' || busy) return;
        setError('');
        setBusy(true);
        setInput('');
        if (mode === 'edit') {
          try {
            const payload = await api('/ai/edit', {
              method: 'POST',
              body: {
                question,
                note: { name: note?.name || '', title: note?.title || '', content },
              },
            });
            setProposal({
              content: payload.content,
              instruction: question,
              operations: Array.isArray(payload.operations) ? payload.operations : [],
              summary: payload.summary || '',
            });
          } catch (err) {
            setError(err.message || i18n.t('aiEditFailed'));
          } finally {
            setBusy(false);
          }
          return;
        }
        const next = messages.concat([{ role: 'user', content: question }]);
        setMessages(next);
        try {
          const payload = await api('/ai/chat', {
            method: 'POST',
            body: {
              messages,
              question,
              note: { title: note?.title || '', content },
            },
          });
          setMessages(next.concat([{ role: 'assistant', content: payload.text }]));
        } catch (err) {
          setError(err.message || i18n.t('aiError'));
        } finally {
          setBusy(false);
        }
      };

      const applyProposal = async () => {
        if (!proposal || applying) return;
        setApplying(true);
        setError('');
        try {
          await onApplyEdit(proposal.content);
          setProposal(null);
        } catch (err) {
          setError(err.message || i18n.t('aiEditFailed'));
        } finally {
          setApplying(false);
        }
      };

      const ai = settings.ai || {};
      const quick = [
        ['quickExplain', i18n.t('quickExplain')],
        ['quickBug', i18n.t('quickBug')],
        ['quickBetter', i18n.t('quickBetter')],
        ['quickComplexity', i18n.t('quickComplexity')],
      ];
      const editQuick = [
        ['aiEditQuickFill', i18n.t('aiEditQuickFill')],
        ['aiEditQuickTidy', i18n.t('aiEditQuickTidy')],
      ];
      const operationLabel = (operation) => {
        const op = operation?.op;
        if (op === 'set_id') return `${i18n.t('opSetId')}：${operation.value || ''}`;
        if (op === 'set_title') return `${i18n.t('opSetTitle')}：“${String(operation.value || '').slice(0, 40)}”`;
        if (op === 'set_difficulty') return `${i18n.t('opSetDifficulty')}：${operation.value || ''}`;
        if (op === 'set_categories') {
          const values = Array.isArray(operation.values) ? operation.values : [operation.value].filter(Boolean);
          return `${i18n.t('opSetCategories')}：${values.join('、')}`;
        }
        if (op === 'set_hot100') return `Hot 100：${operation.value ? i18n.t('yes') : i18n.t('no')}`;
        if (op === 'set_description') return i18n.t('opSetDescription');
        if (op === 'set_method_idea') return i18n.t('opSetMethodIdea', { n: operation.method });
        if (op === 'set_method_complexity') return i18n.t('opSetMethodComplexity', { n: operation.method });
        if (op === 'set_method_code') return i18n.t('opSetMethodCode', { n: operation.method });
        if (op === 'add_method') return i18n.t('opAddMethod');
        if (op === 'replace_whole_note') return i18n.t('opReplaceWhole');
        return String(op || '');
      };

      return h(
        'aside',
        { className: 'ln-ai' },
        h(
          'div',
          { className: 'ln-ai-head' },
          h(SparkIcon),
          h('span', { className: 'ln-ai-title' }, i18n.t('aiCoach')),
          h(
            'div',
            { className: 'ln-seg ln-ai-mode', role: 'group', 'aria-label': i18n.t('aiCoach') },
            h(
              'button',
              {
                type: 'button',
                'data-active': String(mode === 'chat'),
                onClick: () => {
                  setMode('chat');
                  setError('');
                  setProposal(null);
                },
              },
              i18n.t('aiChat'),
            ),
            h(
              'button',
              {
                type: 'button',
                'data-active': String(mode === 'edit'),
                onClick: () => {
                  setMode('edit');
                  setError('');
                  setProposal(null);
                },
              },
              i18n.t('aiEdit'),
            ),
          ),
          h(IconBtn, { onClick: onClose, title: i18n.t('close') }, h(CloseIcon)),
        ),
        !ai.available
          ? h(
              'div',
              { className: 'ln-ai-body' },
              h('div', { className: 'ln-ai-empty' }, i18n.t('aiUnavailable', { reason: ai.reason || i18n.t('noAI') })),
              h(Btn, { onClick: onOpenSettings }, i18n.t('openSettings')),
            )
          : h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'ln-ai-body', ref: bodyRef },
                messages.length === 0
                  ? h(
                      'div',
                      { className: 'ln-ai-empty' },
                      h('p', null, mode === 'edit' ? i18n.t('aiEditHint') : i18n.t('aiHint')),
                      ai.model ? h('p', { className: 'ln-note-path' }, `${i18n.t('modelLabel')}：${ai.model}`) : null,
                    )
                  : messages.map((message, index) =>
                      h(
                        'div',
                        { key: index, className: `ln-msg ${message.role === 'assistant' ? 'assistant' : 'user'}` },
                        h('div', { className: 'ln-md', dangerouslySetInnerHTML: { __html: renderMarkdown(message.content) } }),
                      ),
                    ),
                busy
                  ? h(
                      'div',
                      { className: 'ln-msg assistant' },
                      h('span', { className: 'ln-hint' }, h(Spinner), ` ${i18n.t('thinking')}`),
                    )
                  : null,
                error ? h('div', { className: 'ln-ai-error' }, error) : null,
              ),
              h(
                'div',
                { className: 'ln-ai-quick' },
                (mode === 'edit' ? editQuick : quick).map(([key, label]) => h(Chip, { key, onClick: () => send(label) }, label)),
              ),
              h(
                'div',
                { className: 'ln-ai-compose' },
                h('textarea', {
                  value: input,
                  placeholder: mode === 'edit' ? i18n.t('aiEditPlaceholder') : i18n.t('askPlaceholder'),
                  onChange: (event) => setInput(event.target.value),
                  onKeyDown: (event) => {
                    const composing = event.nativeEvent && event.nativeEvent.isComposing;
                    if (event.key === 'Enter' && !event.shiftKey && !composing && event.keyCode !== 229) {
                      event.preventDefault();
                      send(input);
                    }
                  },
                  'aria-label': i18n.t('ask'),
                }),
                h(
                  'div',
                  { className: 'ln-ai-actions' },
                  h('span', { className: 'ln-hint' }, ai.model || ''),
                  h(
                    Btn,
                    {
                      variant: 'primary',
                      onClick: () => send(input),
                      disabled: busy || input.trim() === '',
                    },
                    busy ? i18n.t('thinking') : mode === 'edit' ? i18n.t('aiEditGenerate') : i18n.t('ask'),
                  ),
                ),
              ),
            ),
        proposal
          ? h(
              Modal,
              {
                title: i18n.t('aiEditPreview'),
                onClose: () => {
                  if (!applying) setProposal(null);
                },
                busy: applying,
                closeLabel: i18n.t('close'),
                footer: h(
                  React.Fragment,
                  null,
                  h(Btn, { onClick: () => setProposal(null), disabled: applying }, i18n.t('cancel')),
                  h(
                    Btn,
                    { variant: 'primary', onClick: applyProposal, disabled: applying, icon: applying ? h(Spinner) : null },
                    applying ? i18n.t('aiEditApplying') : i18n.t('aiEditApply'),
                  ),
                ),
              },
              h('p', { className: 'ln-hint' }, `${i18n.t('aiEditInstruction')}：${proposal.instruction}`),
              proposal.summary ? h('p', { className: 'ln-hint' }, `${i18n.t('aiEditSummary')}：${proposal.summary}`) : null,
              proposal.operations && proposal.operations.length > 0
                ? h(
                    'div',
                    { className: 'ln-edit-ops' },
                    h('div', { className: 'ln-hint' }, i18n.t('aiEditOperations')),
                    proposal.operations.map((operation, index) =>
                      h('div', { className: 'ln-edit-op', key: index }, `• ${operationLabel(operation)}`),
                    ),
                  )
                : null,
              h('p', { className: 'ln-warn' }, i18n.t('aiEditWarning')),
              error ? h('div', { className: 'ln-error', style: { marginTop: '8px' } }, error) : null,
              h('textarea', {
                className: 'ln-textarea ln-proposal-editor',
                style: { marginTop: '10px' },
                value: proposal.content,
                spellCheck: false,
                onChange: (event) => setProposal({ ...proposal, content: event.target.value }),
                'aria-label': i18n.t('aiEditPreview'),
              }),
            )
          : null,
      );
    }

    function ReviewView(props) {
      const { active, focusName, onFocusHandled, i18n, settings, toast, onOpenSettings } = props;
      const [notes, setNotes] = useState([]);
      const [dir, setDir] = useState('');
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState('');
      const [query, setQuery] = useState('');
      const [hotOnly, setHotOnly] = useState(false);
      const [category, setCategory] = useState('');
      const [difficultyFilter, setDifficultyFilter] = useState('');
      const [collapsed, setCollapsed] = useState({});
      const [selectedName, setSelectedName] = useState('');
      const [selected, setSelected] = useState(null);
      const [content, setContent] = useState('');
      const [draft, setDraft] = useState('');
      const [editing, setEditing] = useState(false);
      const [saving, setSaving] = useState(false);
      const [aiOpen, setAiOpen] = useState(false);
      const [aiSeed, setAiSeed] = useState('');
      const [noteLoading, setNoteLoading] = useState(false);
      const selectedRef = useRef('');
      const editingRef = useRef(false);
      const loadRef = useRef(0);

      selectedRef.current = selectedName;
      editingRef.current = editing;

      const refresh = useCallback(async () => {
        setError('');
        if (notes.length === 0) setLoading(true);
        try {
          const payload = await api('/review/list');
          setNotes(payload.notes || []);
          setDir(payload.dir || '');
          const current = selectedRef.current;
          if (current && !editingRef.current) {
            try {
              const one = await api(`/review/file?name=${encodeURIComponent(current)}`);
              setContent(one.content);
              setDraft(one.content);
              setSelected(one.note);
            } catch {
              /* the selected file may have moved; the next refresh reconciles the list */
            }
          }
        } catch (err) {
          setError(err.message || i18n.t('reviewError'));
        } finally {
          setLoading(false);
        }
      }, [notes.length, i18n]);

      const loadNote = useCallback(
        async (name, force) => {
          if (!name) return;
          if (!force && editingRef.current) return;
          const id = ++loadRef.current;
          setNoteLoading(true);
          setError('');
          try {
            const payload = await api(`/review/file?name=${encodeURIComponent(name)}`);
            if (id !== loadRef.current) return;
            setSelectedName(name);
            setSelected(payload.note);
            setContent(payload.content);
            setDraft(payload.content);
            setAiSeed('');
            setEditing(false);
          } catch (err) {
            if (id !== loadRef.current) return;
            setError(err.message || i18n.t('noteError'));
          } finally {
            if (id === loadRef.current) setNoteLoading(false);
          }
        },
        [i18n],
      );

      useEffect(() => {
        refresh();
        // Refresh when the tab becomes active or the folder changes; filter
        // changes are client-side.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [active, settings.reviewDir]);

      useEffect(() => {
        if (!active) return undefined;
        const timer = window.setInterval(() => {
          if (!editingRef.current) refresh();
        }, 15000);
        const onFocus = () => {
          if (!editingRef.current) refresh();
        };
        window.addEventListener('focus', onFocus);
        return () => {
          window.clearInterval(timer);
          window.removeEventListener('focus', onFocus);
        };
      }, [active, refresh]);

      useEffect(() => {
        if (!focusName) return;
        const exists = notes.some((item) => item.name === focusName);
        if (!exists) return;
        if (selectedRef.current !== focusName) loadNote(focusName, true);
        onFocusHandled();
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [focusName, notes]);

      useEffect(() => {
        if (!selectedName) return;
        if (!notes.some((item) => item.name === selectedName)) {
          setSelectedName('');
          setSelected(null);
          setContent('');
          setEditing(false);
        }
      }, [notes, selectedName]);

      const categories = useMemo(() => {
        const map = new Map();
        for (const item of notes) {
          for (const tag of item.categories || []) map.set(tag, (map.get(tag) || 0) + 1);
        }
        return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      }, [notes]);

      const filtered = useMemo(() => {
        const text = query.trim().toLowerCase();
        return notes.filter((item) => {
          if (hotOnly && !item.hot100) return false;
          if (category && !(item.categories || []).includes(category)) return false;
          if (difficultyFilter && difficultyKey(item.difficulty) !== difficultyFilter) return false;
          if (!text) return true;
          return (
            String(item.id || '').includes(text) ||
            String(item.title || '').toLowerCase().includes(text) ||
            String(item.name || '').toLowerCase().includes(text) ||
            (item.categories || []).some((tag) => tag.toLowerCase().includes(text))
          );
        });
      }, [notes, query, hotOnly, category, difficultyFilter]);

      const groups = useMemo(() => {
        const difficultyOrder = ['easy', 'medium', 'hard', 'unrated'];
        const labels = {
          easy: i18n.t('easy'),
          medium: i18n.t('medium'),
          hard: i18n.t('hard'),
          unrated: i18n.t('unrated'),
        };
        const map = new Map();
        for (const note of filtered) {
          const primary = category || (note.categories || [])[0] || i18n.t('noCategory');
          const diff = difficultyKey(note.difficulty) || 'unrated';
          if (!map.has(primary)) map.set(primary, new Map());
          const byDiff = map.get(primary);
          if (!byDiff.has(diff)) byDiff.set(diff, []);
          byDiff.get(diff).push(note);
        }
        return Array.from(map.entries())
          .map(([name, byDiff]) => {
            const difficulties = difficultyOrder
              .filter((key) => byDiff.has(key))
              .map((key) => ({
                key,
                label: labels[key],
                dot: key === 'unrated' ? '' : key,
                notes: byDiff.get(key),
              }));
            return {
              name,
              count: difficulties.reduce((sum, item) => sum + item.notes.length, 0),
              difficulties,
            };
          })
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      }, [filtered, category, i18n]);

      const toggleGroup = (key) => {
        setCollapsed((current) => ({ ...current, [key]: !current[key] }));
      };

      const categoryOptions = [['', i18n.t('categoryAll')], ...categories.map(([tag, count]) => [tag, `${tag} (${count})`])];
      const difficultyOptions = [
        ['', i18n.t('allDifficulties')],
        ['easy', i18n.t('easy')],
        ['medium', i18n.t('medium')],
        ['hard', i18n.t('hard')],
      ];

      const save = async () => {
        if (!selectedName || saving) return;
        setSaving(true);
        try {
          const payload = await api('/review/save', { method: 'POST', body: { name: selectedName, content: draft } });
          setContent(payload.content);
          setDraft(payload.content);
          setSelected(payload.note);
          setEditing(false);
          toast(i18n.t('noteSaved'), 'ok');
          refresh();
        } catch (err) {
          toast(err.message || i18n.t('saveError'), 'error');
        } finally {
          setSaving(false);
        }
      };

      const remove = async () => {
        if (!selectedName) return;
        if (!window.confirm(i18n.t('deleteConfirm', { title: selected?.title || selectedName }))) return;
        try {
          await api('/review/delete', { method: 'POST', body: { name: selectedName } });
          toast(i18n.t('toastDeleted'), 'ok');
          setSelectedName('');
          setSelected(null);
          setContent('');
          setEditing(false);
          refresh();
        } catch (err) {
          toast(err.message || i18n.t('unknownError'), 'error');
        }
      };

      const startEdit = () => {
        setAiOpen(false);
        setDraft(content);
        setEditing(true);
      };

      const normalizeSelected = async () => {
        if (!selectedName) return;
        try {
          const payload = await api('/review/normalize', {
            method: 'POST',
            body: { name: selectedName },
          });
          setContent(payload.content);
          setDraft(payload.content);
          setSelected(payload.note);
          setEditing(false);
          toast(i18n.t('frontmatterFixed'), 'ok');
          refresh();
        } catch (err) {
          toast(err.message || i18n.t('saveError'), 'error');
          throw err;
        }
      };

      const applyAiEdit = async (nextContent) => {
        if (!selectedName) throw new Error(i18n.t('selectNote'));
        const payload = await api('/review/save', {
          method: 'POST',
          body: { name: selectedName, content: nextContent },
        });
        setContent(payload.content);
        setDraft(payload.content);
        setSelected(payload.note);
        setEditing(false);
        toast(i18n.t('noteSaved'), 'ok');
        refresh();
      };

      const renderNote = (note) =>
        h(NoteListItem, {
          key: note.name,
          note,
          active: selectedName === note.name,
          i18n,
          onClick: () => {
            if (note.name === selectedName) return;
            if (editing && draft !== content && !window.confirm(i18n.t('discardConfirm'))) return;
            loadNote(note.name, true);
          },
        });

      return h(
        'div',
        { className: 'ln-review', 'data-ai': String(Boolean(aiOpen && selected)) },
        h(
          'aside',
          { className: 'ln-note-pane' },
          h(
            'div',
            { className: 'ln-pane-head' },
            h('div', { className: 'ln-search' }, h(SearchIcon), h('input', { className: 'ln-input', value: query, onChange: (event) => setQuery(event.target.value), placeholder: i18n.t('searchNotes'), 'aria-label': i18n.t('searchNotes') })),
            h(
              'div',
              { className: 'ln-filter-row' },
              h(Chip, { active: hotOnly, onClick: () => setHotOnly(!hotOnly), dot: 'medium' }, i18n.t('hot100Only')),
              h('span', { className: 'ln-count', style: { marginLeft: 'auto' } }, `${filtered.length} / ${notes.length}`),
            ),
            h(
              'div',
              { className: 'ln-filter-row' },
              h('span', { className: 'ln-hint' }, i18n.t('categories')),
              h(
                'select',
                {
                  className: 'ln-select',
                  value: category,
                  'aria-label': i18n.t('categories'),
                  onChange: (event) => setCategory(event.target.value),
                  style: { flex: '1', minWidth: '120px' },
                },
                categoryOptions.map(([value, label]) => h('option', { key: value || 'all', value }, label)),
              ),
            ),
            h(
              'div',
              { className: 'ln-filter-row' },
              difficultyOptions.map(([value, label]) =>
                h(Chip, {
                  key: value || 'all',
                  active: difficultyFilter === value,
                  onClick: () => setDifficultyFilter(value),
                  dot: value || '',
                }, label),
              ),
            ),
            h(
              'div',
              { className: 'ln-filter-row', style: { justifyContent: 'space-between' } },
              h('span', { className: 'ln-count', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: dir }, dir || ''),
              h(Btn, { variant: 'ghost', onClick: refresh, title: i18n.t('refresh') }, i18n.t('refresh')),
            ),
          ),
          h(
            'div',
            { className: 'ln-list' },
            error && notes.length === 0
              ? h('div', { className: 'ln-empty', style: { minHeight: 180 } }, h('p', { className: 'ln-error' }, error), h(Btn, { onClick: refresh }, i18n.t('retry')))
              : null,
            loading && notes.length === 0 ? h('div', { className: 'ln-empty', style: { minHeight: 180 } }, h(Spinner), h('p', null, i18n.t('loading'))) : null,
            !loading && notes.length === 0
              ? h(
                  'div',
                  { className: 'ln-empty', style: { minHeight: 220 } },
                  h(EmptyArt),
                  h('h2', null, i18n.t('noNotes')),
                  h('p', null, i18n.t('noNotesHint')),
                  h('p', { className: 'ln-note-path' }, dir || settings.reviewDir || ''),
                  h(Btn, { onClick: onOpenSettings }, i18n.t('reviewDir')),
                )
              : null,
            notes.length > 0 && filtered.length === 0
              ? h('div', { className: 'ln-empty', style: { minHeight: 150 } }, h('p', null, i18n.t('noResults')))
              : null,
            groups.map((group) => {
              const categoryKey = `cat:${group.name}`;
              const categoryCollapsed = !!collapsed[categoryKey];
              return h(
                'div',
                { className: 'ln-group', key: group.name },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ln-group-head',
                    'aria-expanded': !categoryCollapsed,
                    title: categoryCollapsed ? i18n.t('expand') : i18n.t('collapse'),
                    onClick: () => toggleGroup(categoryKey),
                  },
                  h('span', { className: 'ln-group-chevron' }, categoryCollapsed ? '▸' : '▾'),
                  h('span', { className: 'ln-group-name' }, group.name),
                  h('span', { className: 'ln-group-count' }, group.count),
                ),
                categoryCollapsed
                  ? null
                  : group.difficulties.map((difficulty) => {
                      const difficultyKeyName = `diff:${group.name}:${difficulty.key}`;
                      const difficultyCollapsed = !!collapsed[difficultyKeyName];
                      return h(
                        'div',
                        { className: 'ln-subgroup', key: difficulty.key },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ln-subgroup-head',
                            'aria-expanded': !difficultyCollapsed,
                            title: difficultyCollapsed ? i18n.t('expand') : i18n.t('collapse'),
                            onClick: () => toggleGroup(difficultyKeyName),
                          },
                          h('span', { className: 'ln-group-chevron' }, difficultyCollapsed ? '▸' : '▾'),
                          difficulty.dot ? h('span', { className: `ln-dot ${difficulty.dot}` }) : null,
                          h('span', null, difficulty.label),
                          h('span', { className: 'ln-group-count' }, difficulty.notes.length),
                        ),
                        difficultyCollapsed ? null : h('div', { className: 'ln-subgroup-notes' }, difficulty.notes.map(renderNote)),
                      );
                    }),
              );
            }),
          ),
        ),
        h(
          'section',
          { className: 'ln-note-main' },
          error ? h('div', { className: 'ln-error', style: { marginBottom: '10px' } }, error) : null,
          noteLoading
            ? h('div', { className: 'ln-empty', style: { minHeight: 240 } }, h(Spinner), h('p', null, i18n.t('loading')))
            : selected
              ? editing
                ? h(NoteEditor, {
                    note: selected,
                    draft,
                    setDraft,
                    i18n,
                    onSave: save,
                    onCancel: () => {
                      setDraft(content);
                      setEditing(false);
                    },
                    saving,
                    dirty: draft !== content,
                  })
                : h(NoteViewer, {
                    note: selected,
                    content,
                    i18n,
                    onEdit: startEdit,
                    onDelete: remove,
                    onNormalize: normalizeSelected,
                    onToggleAi: () => {
                      if (aiOpen) {
                        setAiOpen(false);
                        setAiSeed('');
                      } else {
                        setAiSeed('');
                        setAiOpen(true);
                      }
                    },
                    onFixWithAi: (prompt) => {
                      setAiSeed(prompt || i18n.t('frontmatterAiPrompt'));
                      setAiOpen(true);
                    },
                    aiOpen,
                    aiAvailable: settings.ai?.available === true,
                  })
              : h(
                  'div',
                  { className: 'ln-empty' },
                  h(EmptyArt),
                  h('h2', null, i18n.t('selectNote')),
                  h('p', null, i18n.t('noteEmpty')),
                  h(Btn, { onClick: () => { refresh(); }, variant: 'ghost' }, i18n.t('refresh')),
                ),
        ),
        aiOpen && selected
          ? h(AiPanel, {
              note: selected,
              content,
              i18n,
              settings,
              onOpenSettings,
              onApplyEdit: applyAiEdit,
              initialMode: aiSeed ? 'edit' : 'chat',
              initialInput: aiSeed,
              onClose: () => {
                setAiOpen(false);
                setAiSeed('');
              },
            })
          : null,
      );
    }

    /* ------------------------------------------------------------------ *
     * Settings
     * ------------------------------------------------------------------ */

    function SettingsModal(props) {
      const { i18n, settings, onClose, onSaved, pickDirectory, toast } = props;
      const [reviewDir, setReviewDir] = useState(settings.reviewDir || '');
      const [session, setSession] = useState('');
      const [csrf, setCsrf] = useState('');
      const [busy, setBusy] = useState(false);
      const [authBusy, setAuthBusy] = useState(false);
      const [authInfo, setAuthInfo] = useState(null);
      const [error, setError] = useState('');

      const saveGeneral = async () => {
        if (busy) return;
        setBusy(true);
        setError('');
        try {
          const next = await api('/config', { method: 'POST', body: { reviewDir } });
          onSaved(next);
          toast(i18n.t('toastSaved'), 'ok');
        } catch (err) {
          setError(err.message || i18n.t('saveError'));
        } finally {
          setBusy(false);
        }
      };

      const pick = async () => {
        try {
          const path = await pickDirectory();
          if (path) setReviewDir(path);
        } catch (err) {
          setError(err.message || i18n.t('unknownError'));
        }
      };

      const checkAuth = async () => {
        setAuthBusy(true);
        setError('');
        try {
          setAuthInfo(await api('/auth/status'));
        } catch (err) {
          setError(err.message || i18n.t('authFailed'));
        } finally {
          setAuthBusy(false);
        }
      };

      const saveAuth = async () => {
        if (authBusy) return;
        setAuthBusy(true);
        setError('');
        try {
          const next = await api('/auth/save', { method: 'POST', body: { session, csrf } });
          setSession('');
          setCsrf('');
          setAuthInfo({ ok: true, signedIn: true, username: next.username || '' });
          onSaved(next);
          toast(i18n.t('authOk', { name: next.username || '' }), 'ok');
        } catch (err) {
          setError(err.message || i18n.t('authFailed'));
        } finally {
          setAuthBusy(false);
        }
      };

      const clearAuth = async () => {
        if (!window.confirm(i18n.t('clearConfirm'))) return;
        setAuthBusy(true);
        setError('');
        try {
          const next = await api('/auth/clear', { method: 'POST' });
          setAuthInfo({ ok: true, signedIn: false, username: '' });
          onSaved(next);
          toast(i18n.t('toastSaved'), 'ok');
        } catch (err) {
          setError(err.message || i18n.t('unknownError'));
        } finally {
          setAuthBusy(false);
        }
      };

      const signedIn = authInfo?.signedIn === true;
      const ai = settings.ai || {};

      return h(
        Modal,
        {
          title: i18n.t('settingsTitle'),
          onClose,
          busy: busy || authBusy,
          closeLabel: i18n.t('close'),
          footer: h(
            React.Fragment,
            null,
            h(Btn, { onClick: onClose, disabled: busy || authBusy }, i18n.t('close')),
            h(Btn, { variant: 'primary', onClick: saveGeneral, disabled: busy || authBusy, icon: busy ? h(Spinner) : null }, busy ? i18n.t('saving') : i18n.t('save')),
          ),
        },
        h(
          'div',
          { className: 'ln-settings-grid' },
          h(
            'section',
            { className: 'ln-settings-section' },
            h('h3', null, i18n.t('general')),
            h(
              'div',
              { className: 'ln-settings-row' },
              h(Field, { label: i18n.t('reviewDir'), hint: i18n.t('reviewDirHint') },
                h('input', { className: 'ln-input', value: reviewDir, 'aria-label': i18n.t('reviewDir'), onChange: (event) => setReviewDir(event.target.value), placeholder: settings.defaultReviewDir || '', spellCheck: false }),
              ),
              h(Btn, { onClick: pick }, i18n.t('pickDir')),
            ),
            h('p', { className: 'ln-inline-note', style: { marginTop: '10px' } }, `${i18n.t('site')}：${i18n.t('siteCn')}`),
          ),
          h(
            'section',
            { className: 'ln-settings-section' },
            h('h3', null, i18n.t('account')),
            h(
              'div',
              { className: 'ln-filter-row', style: { marginBottom: '8px' } },
              h('span', { className: `ln-badge ${settings.hasAuth ? 'ln-difficulty-easy' : ''}` }, settings.hasAuth ? i18n.t('configured') : i18n.t('notConfigured')),
              authInfo ? h('span', { className: `ln-badge ${signedIn ? 'ln-difficulty-easy' : 'ln-difficulty-hard'}` }, signedIn ? i18n.t('authOk', { name: authInfo.username || '' }) : i18n.t('authFailed')) : null,
              h(Btn, { variant: 'ghost', onClick: checkAuth, disabled: authBusy }, authBusy ? i18n.t('loading') : i18n.t('checkAuth')),
            ),
            h(Field, { label: i18n.t('cookieSession') }, h('input', { className: 'ln-input', value: session, 'aria-label': i18n.t('cookieSession'), onChange: (event) => setSession(event.target.value), placeholder: '••••••', spellCheck: false, type: 'password' })),
            h(Field, { label: i18n.t('cookieCsrf') }, h('input', { className: 'ln-input', value: csrf, 'aria-label': i18n.t('cookieCsrf'), onChange: (event) => setCsrf(event.target.value), placeholder: '••••••', spellCheck: false, type: 'password' })),
            h(
              'div',
              { className: 'ln-filter-row', style: { marginTop: '8px' } },
              h(Btn, { variant: 'primary', onClick: saveAuth, disabled: authBusy || session === '' || csrf === '' }, i18n.t('saveAuth')),
              h(Btn, { variant: 'danger', onClick: clearAuth, disabled: authBusy || !settings.hasAuth }, i18n.t('clearAuth')),
            ),
            h('p', { className: 'ln-inline-note' }, i18n.t('loginHelp')),
            h('p', { className: 'ln-inline-note' }, i18n.t('cookiePrivacy')),
          ),
          h(
            'section',
            { className: 'ln-settings-section' },
            h('h3', null, i18n.t('aiSection')),
            h('p', { className: 'ln-inline-note' }, ai.available ? `${i18n.t('modelLabel')}：${ai.model}（${ai.provider}）` : i18n.t('aiUnavailable', { reason: ai.reason || i18n.t('noAI') })),
            h('p', { className: 'ln-inline-note' }, i18n.t('aiHint')),
          ),
          h('p', { className: 'ln-inline-note' }, `${i18n.t('version')} 0.1.0 · ${i18n.t('stars')}`),
          error ? h('div', { className: 'ln-error' }, error) : null,
        ),
      );
    }

    /* ------------------------------------------------------------------ *
     * Page
     * ------------------------------------------------------------------ */

    function readUiPreference() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const value = JSON.parse(raw);
        return value && typeof value === 'object' ? value : {};
      } catch {
        return {};
      }
    }

    function App(props) {
      const { i18n, pickDirectory } = props;
      const [preference] = useState(readUiPreference);
      const [settings, setSettings] = useState(null);
      const [error, setError] = useState('');
      const [tab, setTab] = useState(preference.tab === 'review' ? 'review' : 'practice');
      const [settingsOpen, setSettingsOpen] = useState(false);
      const [toastState, setToastState] = useState(null);
      const [focusNote, setFocusNote] = useState('');
      const toastTimer = useRef(null);

      const load = useCallback(async () => {
        setError('');
        try {
          setSettings(await api('/state'));
        } catch (err) {
          setError(err.message || i18n.t('unknownError'));
        }
      }, [i18n]);

      useEffect(() => {
        load();
      }, [load]);

      useEffect(() => {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ tab }));
        } catch {
          /* storage is optional */
        }
      }, [tab]);

      useEffect(() => {
        return () => {
          if (toastTimer.current) window.clearTimeout(toastTimer.current);
        };
      }, []);

      const toast = useCallback((text, kind) => {
        setToastState({ text, kind: kind || 'ok' });
        if (toastTimer.current) window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(() => setToastState(null), 3200);
      }, []);

      const onSaved = (next) => {
        setSettings(next);
      };

      const openNote = (name) => {
        if (!name) return;
        setFocusNote(name);
        setTab('review');
      };

      if (error) {
        return h(
          'div',
          { className: 'ln-root' },
          h('style', null, CSS),
          h(
            'div',
            { className: 'ln-empty' },
            h(EmptyArt),
            h('h2', null, i18n.t('panelTitle')),
            h('p', { className: 'ln-error' }, error),
            h(Btn, { variant: 'primary', onClick: load }, i18n.t('retry')),
          ),
        );
      }
      if (!settings) {
        return h('div', { className: 'ln-root' }, h('style', null, CSS), h('div', { className: 'ln-empty' }, h(Spinner), h('p', null, i18n.t('loading'))));
      }

      return h(
        'div',
        { className: 'ln-root' },
        h('style', null, CSS),
        h(
          'header',
          { className: 'ln-header' },
          h(
            'div',
            { className: 'ln-brand' },
            h('h1', { className: 'ln-title' }, i18n.t('panelTitle')),
            h('p', { className: 'ln-sub' }, i18n.t('subtitle')),
          ),
          h(
            'div',
            { className: 'ln-tabs', role: 'tablist', 'aria-label': i18n.t('panelTitle') },
            h(
              'button',
              { type: 'button', role: 'tab', 'aria-selected': tab === 'practice', className: 'ln-tab', 'data-active': String(tab === 'practice'), onClick: () => setTab('practice') },
              h(PlayIcon),
              i18n.t('practice'),
            ),
            h(
              'button',
              { type: 'button', role: 'tab', 'aria-selected': tab === 'review', className: 'ln-tab', 'data-active': String(tab === 'review'), onClick: () => setTab('review') },
              h(BookIcon),
              i18n.t('review'),
            ),
          ),
          h(
            'div',
            { className: 'ln-head-actions' },
            h('span', { className: `ln-badge ${settings.hasAuth ? 'ln-difficulty-easy' : ''}` }, settings.hasAuth ? i18n.t('configured') : i18n.t('notConfigured')),
            h(Btn, { onClick: () => setSettingsOpen(true), icon: h(SettingsIcon) }, i18n.t('settings')),
          ),
        ),
        h(
          'div',
          { className: 'ln-body' },
          h('div', { style: { display: tab === 'practice' ? 'block' : 'none', height: '100%' } }, h(PracticeView, { i18n, settings, onOpenNote: openNote, toast })),
          h(
            'div',
            { style: { display: tab === 'review' ? 'block' : 'none', height: '100%' } },
            h(ReviewView, {
              active: tab === 'review',
              focusName: focusNote,
              onFocusHandled: () => setFocusNote(''),
              i18n,
              settings,
              toast,
              onOpenSettings: () => setSettingsOpen(true),
            }),
          ),
        ),
        settingsOpen
          ? h(SettingsModal, {
              i18n,
              settings,
              onClose: () => setSettingsOpen(false),
              onSaved,
              pickDirectory,
              toast,
            })
          : null,
        h(Toast, { toast: toastState }),
      );
    }

    function PanelIcon(props) {
      const size = typeof props.size === 'number' && props.size > 0 ? props.size : 18;
      const active = !!props.active;
      return h(
        'svg',
        {
          viewBox: '0 0 36 36',
          width: size,
          height: size,
          fill: 'none',
          'aria-hidden': true,
          focusable: false,
          style: { display: 'block' },
        },
        h('path', {
          d: 'M7.5 9.2A2.7 2.7 0 0 1 10.2 6.5H18v23H10.2a2.7 2.7 0 0 1-2.7-2.7z',
          stroke: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor',
          strokeWidth: 2,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M18 6.5h7.8a2.7 2.7 0 0 1 2.7 2.7v17.1a2.7 2.7 0 0 1-2.7 2.7H18',
          stroke: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor',
          strokeWidth: 2,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M12.2 14.4l-2.4 3 2.4 3M15.6 14.4l2.4 3-2.4 3',
          stroke: active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', { d: 'M18 6.5V29.5', stroke: active ? 'var(--dsw-alias-brand-primary)' : 'currentColor', strokeWidth: 1.3, opacity: 0.65 }),
        h('path', { d: 'M24.5 13.5l1.7 1.7 3-3', stroke: 'var(--dsw-alias-state-success-primary)', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const i18n = createI18n(ctx);
        const pickDirectory = async () => {
          const ui = ctx.get('uiWorkspace');
          if (!ui || typeof ui.pickDirectory !== 'function') throw new Error(i18n.t('pickDir'));
          return ui.pickDirectory();
        };
        const Page = function LeetCodeNotebookPage() {
          return h(App, { i18n, pickDirectory });
        };
        ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: 'leetcode-notebook',
              order: 27,
              label: function () {
                return i18n.t('panelTitle');
              },
            },
            PanelIcon,
          );
        });
        ctx.slots.inject('main', function () {
          return ctx.slots.register(
            {
              name: 'main',
              key: 'leetcode-notebook',
            },
            Page,
          );
        });
      },
    };

  },
});
