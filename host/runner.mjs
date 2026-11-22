/**
 * Local code runner used when no LeetCode login cookie is configured.
 *
 * This is a convenience, not a judge: it executes the user's own code against
 * one visible test case and reports the return value. Correctness still comes
 * from LeetCode. JavaScript runs on the Node/Electron binary; Python is
 * optional and detected at runtime. Both run in a short-lived child process
 * with a timeout, never in the DSH host process itself.
 */
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RUN_TIMEOUT = 9_000;
const VM_TIMEOUT = 4_000;

function normalizeType(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/^list</, '')
    .replace(/>$/, '');
}

export function parseMeta(metaData) {
  let meta = metaData;
  if (typeof meta === 'string') {
    try {
      meta = JSON.parse(meta);
    } catch {
      meta = null;
    }
  }
  if (!meta || typeof meta !== 'object') {
    return { name: '', params: [], returnType: 'void', manual: true, raw: null };
  }
  const params = Array.isArray(meta.params)
    ? meta.params.map((item, index) => ({
        name: String(item?.name || `arg${index + 1}`),
        type: String(item?.type || 'integer'),
      }))
    : [];
  return {
    name: String(meta.name || '').trim(),
    params,
    returnType: String(meta.return?.type || meta.returnType || 'void'),
    manual: meta.manual === true,
    raw: meta,
  };
}

function parseScalar(line, type) {
  const raw = line.trim();
  const normalized = normalizeType(type);
  if (normalized === 'string' || normalized === 'character') {
    if (raw.startsWith('"') && raw.endsWith('"')) {
      try {
        return JSON.parse(raw);
      } catch {
        return raw.slice(1, -1);
      }
    }
    return normalized === 'character' ? raw.charAt(0) : raw;
  }
  if (normalized === 'boolean') return /^(true|1|yes)$/i.test(raw);
  if (normalized === 'listnode' || normalized === 'treenode' || normalized.endsWith('[]')) {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  if (normalized === 'integer' || normalized === 'long' || normalized === 'double' || normalized === 'float') {
    const number = Number(raw);
    return Number.isFinite(number) ? number : raw;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export function parseDataInput(dataInput, params) {
  const text = String(dataInput ?? '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  if (params.length === 0) return [];
  if (lines.length < params.length) {
    throw new Error(`用例需要 ${params.length} 个参数，当前只有 ${lines.length} 行`);
  }
  return params.map((param, index) => parseScalar(lines[index] ?? '', param.type));
}

const JS_PRELUDE = `
class ListNode {
  constructor(val = 0, next = null) { this.val = val; this.next = next; }
}
class TreeNode {
  constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
}
function __makeList(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const head = new ListNode(values[0]);
  let cur = head;
  for (let i = 1; i < values.length; i += 1) { cur.next = new ListNode(values[i]); cur = cur.next; }
  return head;
}
function __makeTree(values) {
  if (!Array.isArray(values) || values.length === 0 || values[0] === null) return null;
  const root = new TreeNode(values[0]);
  const queue = [root];
  let i = 1;
  while (queue.length > 0 && i < values.length) {
    const node = queue.shift();
    if (i < values.length && values[i] !== null) { node.left = new TreeNode(values[i]); queue.push(node.left); }
    i += 1;
    if (i < values.length && values[i] !== null) { node.right = new TreeNode(values[i]); queue.push(node.right); }
    i += 1;
  }
  return root;
}
function __listToArray(head) {
  const out = [];
  let cur = head;
  let guard = 0;
  while (cur && guard < 100000) { out.push(cur.val); cur = cur.next; guard += 1; }
  return out;
}
function __treeToArray(root) {
  if (!root) return [];
  const out = [];
  const queue = [root];
  let guard = 0;
  while (queue.length > 0 && guard < 100000) {
    const node = queue.shift();
    if (!node) { out.push(null); guard += 1; continue; }
    out.push(node.val);
    queue.push(node.left || null);
    queue.push(node.right || null);
    guard += 1;
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}
function __adapt(value, type) {
  const t = String(type || '').toLowerCase().replace(/\\s+/g, '');
  if (t === 'listnode') return __makeList(value);
  if (t === 'treenode') return __makeTree(value);
  if (t === 'listnode[]') return Array.isArray(value) ? value.map(__makeList) : value;
  if (t === 'treenode[]') return Array.isArray(value) ? value.map(__makeTree) : value;
  return value;
}
function __plain(value, type) {
  const t = String(type || '').toLowerCase().replace(/\\s+/g, '');
  if (t === 'listnode') return __listToArray(value);
  if (t === 'treenode') return __treeToArray(value);
  if (t === 'listnode[]') return Array.isArray(value) ? value.map(__listToArray) : value;
  if (t === 'treenode[]') return Array.isArray(value) ? value.map(__treeToArray) : value;
  return value;
}
function __json(value) {
  return JSON.stringify(value, (_key, item) => (typeof item === 'bigint' ? String(item) : item));
}
`;

const JS_HARNESS = `const fs = require('node:fs');
const vm = require('node:vm');
const [inputPath, codePath, outPath] = process.argv.slice(2);
const payload = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const logs = [];
const consoleProxy = {
  log: (...args) => logs.push(args.map(String).join(' ')),
  info: (...args) => logs.push(args.map(String).join(' ')),
  warn: (...args) => logs.push(args.map(String).join(' ')),
  error: (...args) => logs.push(args.map(String).join(' ')),
};
function finish(value) {
  try { fs.writeFileSync(outPath, JSON.stringify(value)); } catch (error) { process.stderr.write(String(error)); }
}
(async () => {
  try {
    const context = vm.createContext({ console: consoleProxy });
    vm.runInContext(${JSON.stringify(JS_PRELUDE)}, context, { timeout: 2000, filename: 'prelude.js' });
    const code = fs.readFileSync(codePath, 'utf8');
    new vm.Script(code, { filename: 'solution.js' }).runInContext(context, { timeout: ${VM_TIMEOUT} });
    let fn = context[payload.fn];
    if (typeof fn !== 'function') {
      try { fn = vm.runInContext('(typeof ' + payload.fn + ' === "function" ? ' + payload.fn + ' : undefined)', context); } catch {}
    }
    if (typeof fn !== 'function') {
      let Solution = context.Solution;
      if (typeof Solution !== 'function') {
        try { Solution = vm.runInContext('(typeof Solution === "function" ? Solution : undefined)', context); } catch {}
      }
      if (typeof Solution === 'function') {
        const instance = new Solution();
        if (typeof instance[payload.fn] === 'function') fn = instance[payload.fn].bind(instance);
      }
    }
    if (typeof fn !== 'function') throw new Error('没有找到入口函数 ' + payload.fn);
    const args = payload.args.map((value, index) => context.__adapt(value, payload.params[index]?.type));
    let result = fn(...args);
    if (result && typeof result.then === 'function') result = await result;
    if (String(payload.ret).toLowerCase() === 'void') result = args[0];
    const plainArgs = args.map((value, index) => context.__plain(value, payload.params[index]?.type));
    finish({ ok: true, result: context.__plain(result, payload.ret), args: plainArgs, logs: logs.slice(-20) });
  } catch (error) {
    finish({ ok: false, error: error && error.stack ? String(error.stack) : String(error), logs: logs.slice(-20) });
  }
})();
`;

const PY_PRELUDE = `
import json as __json
import sys as __sys

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def __make_list(values):
    if not isinstance(values, list) or not values:
        return None
    head = ListNode(values[0])
    cur = head
    for value in values[1:]:
        cur.next = ListNode(value)
        cur = cur.next
    return head

def __make_tree(values):
    if not isinstance(values, list) or not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue = [root]
    i = 1
    while queue and i < len(values):
        node = queue.pop(0)
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i])
            queue.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            queue.append(node.right)
        i += 1
    return root

def __list_to_array(head):
    out = []
    guard = 0
    while head is not None and guard < 100000:
        out.append(head.val)
        head = head.next
        guard += 1
    return out

def __tree_to_array(root):
    if root is None:
        return []
    out = []
    queue = [root]
    guard = 0
    while queue and guard < 100000:
        node = queue.pop(0)
        if node is None:
            out.append(None)
            guard += 1
            continue
        out.append(node.val)
        queue.append(node.left)
        queue.append(node.right)
        guard += 1
    while out and out[-1] is None:
        out.pop()
    return out

def __adapt(value, type_name):
    t = str(type_name or "").lower().replace(" ", "")
    if t == "listnode":
        return __make_list(value)
    if t == "treenode":
        return __make_tree(value)
    if t == "listnode[]":
        return [__make_list(item) for item in value] if isinstance(value, list) else value
    if t == "treenode[]":
        return [__make_tree(item) for item in value] if isinstance(value, list) else value
    return value

def __plain(value, type_name):
    t = str(type_name or "").lower().replace(" ", "")
    if t == "listnode":
        return __list_to_array(value)
    if t == "treenode":
        return __tree_to_array(value)
    if t == "listnode[]":
        return [__list_to_array(item) for item in value] if isinstance(value, list) else value
    if t == "treenode[]":
        return [__tree_to_array(item) for item in value] if isinstance(value, list) else value
    return value
`;

const PY_HARNESS = `${PY_PRELUDE}

def __main():
    input_path, code_path, out_path = __sys.argv[1], __sys.argv[2], __sys.argv[3]
    with open(input_path, "r", encoding="utf-8") as handle:
        payload = __json.load(handle)
    namespace = {"__name__": "__solution__"}
    try:
        with open(code_path, "r", encoding="utf-8") as handle:
            source = handle.read()
        exec(compile(source, "solution.py", "exec"), namespace)
        fn_name = payload.get("fn") or ""
        params = payload.get("params") or []
        args = [__adapt(value, params[index].get("type") if index < len(params) else "") for index, value in enumerate(payload.get("args") or [])]
        entry = namespace.get(fn_name)
        instance = None
        if not callable(entry):
            solution = namespace.get("Solution")
            if isinstance(solution, type):
                instance = solution()
                entry = getattr(instance, fn_name, None)
        if not callable(entry):
            raise RuntimeError("没有找到入口函数 " + fn_name)
        result = entry(*args)
        if str(payload.get("ret") or "").lower() == "void":
            result = args[0] if args else None
        plain_args = [__plain(value, params[index].get("type") if index < len(params) else "") for index, value in enumerate(args)]
        with open(out_path, "w", encoding="utf-8") as handle:
            __json.dump({"ok": True, "result": __plain(result, payload.get("ret")), "args": plain_args}, handle, ensure_ascii=False)
    except Exception as error:
        import traceback
        with open(out_path, "w", encoding="utf-8") as handle:
            __json.dump({"ok": False, "error": traceback.format_exc()}, handle, ensure_ascii=False)

if __name__ == "__main__":
    __main()
`;

function readLog(path) {
  try {
    if (!existsSync(path)) return '';
    const text = readFileSync(path, 'utf8');
    return text.length > 40_000 ? text.slice(-40_000) : text;
  } catch {
    return '';
  }
}

/**
 * Run a child with its stdio redirected to files instead of pipes. On Windows
 * the DSH sandbox refuses named pipes for child stdio; file-backed stdio works
 * both in the sandbox and in the real host process, and the harness writes its
 * structured result to a separate JSON file anyway.
 */
function runProcess(command, args, options = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let timedOut = false;
    let child;
    let outFd;
    let errFd;
    try {
      outFd = openSync(options.stdoutPath, 'w');
      errFd = openSync(options.stderrPath, 'w');
      child = spawn(command, args, {
        cwd: options.cwd,
        env: options.env,
        windowsHide: true,
        stdio: ['ignore', outFd, errFd],
      });
    } catch (error) {
      try {
        if (outFd !== undefined) closeSync(outFd);
        if (errFd !== undefined) closeSync(errFd);
      } catch {
        /* best effort */
      }
      resolve({
        ok: false,
        error: error.message,
        stdout: readLog(options.stdoutPath),
        stderr: readLog(options.stderrPath),
        timedOut: false,
        durationMs: Date.now() - started,
      });
      return;
    }
    try {
      closeSync(outFd);
    } catch {
      /* the child owns the descriptor now */
    }
    try {
      closeSync(errFd);
    } catch {
      /* the child owns the descriptor now */
    }
    let timer;
    const finish = (code, error) => {
      if (timer) clearTimeout(timer);
      resolve({
        ok: !timedOut && code === 0 && !error,
        code,
        error,
        stdout: readLog(options.stdoutPath),
        stderr: readLog(options.stderrPath),
        timedOut,
        durationMs: Date.now() - started,
      });
    };
    timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill();
      } catch {
        /* best effort */
      }
    }, RUN_TIMEOUT);
    child.on('error', (error) => finish(null, error.message));
    child.on('close', (code) => finish(code, null));
  });
}

let cachedPython;
function pythonCommand() {
  if (cachedPython !== undefined) return cachedPython;
  const candidates = [process.env.PYTHON, 'python3', 'python'].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const result = spawnSync(candidate, ['--version'], { windowsHide: true, timeout: 4000, stdio: 'ignore' });
      if (result.status === 0) {
        cachedPython = { command: candidate, version: candidate };
        return cachedPython;
      }
    } catch {
      /* try the next candidate */
    }
  }
  cachedPython = null;
  return null;
}

function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-lc-'));
  return dir;
}

function readJson(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function tail(value, limit = 4000) {
  const text = String(value || '').trim();
  return text.length > limit ? text.slice(-limit) : text;
}

/**
 * Run one visible test case locally.
 *
 * @returns {{ok: boolean, engine: string, passed: null, statusMsg: string,
 *   output?: unknown, error?: string, stdout?: string, stderr?: string,
 *   durationMs: number, language: string}}
 */
export async function runLocal({ lang, code, dataInput, metaData }) {
  const meta = parseMeta(metaData);
  if (meta.manual || !meta.name) {
    throw new Error('这道题是交互/设计类题目，本地暂不支持，请配置 LeetCode Cookie 后使用官方运行');
  }
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(meta.name)) throw new Error('题目入口函数名不合法');
  const args = parseDataInput(dataInput, meta.params);
  const language = String(lang || '').toLowerCase();

  if (language === 'javascript') {
    const dir = tempDir();
    try {
      const inputPath = join(dir, 'input.json');
      const codePath = join(dir, 'solution.js');
      const harnessPath = join(dir, 'harness.cjs');
      const outPath = join(dir, 'out.json');
      writeFileSync(inputPath, JSON.stringify({ fn: meta.name, params: meta.params, ret: meta.returnType, args }), 'utf8');
      writeFileSync(codePath, String(code || ''), 'utf8');
      writeFileSync(harnessPath, JS_HARNESS, 'utf8');
      const command = process.execPath;
      const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
      const executed = await runProcess(command, [harnessPath, inputPath, codePath, outPath], {
        cwd: dir,
        env,
        stdoutPath: join(dir, 'stdout.log'),
        stderrPath: join(dir, 'stderr.log'),
      });
      const result = readJson(outPath);
      if (!result) {
        const details = executed.timedOut
          ? '本地运行超时（9 秒）'
          : executed.stderr || executed.stdout || executed.error || '没有产生运行结果';
        return {
          ok: false,
          engine: 'local',
          passed: null,
          statusMsg: '本地运行失败',
          error: tail(details),
          stdout: tail(executed.stdout),
          stderr: tail(executed.stderr),
          durationMs: executed.durationMs,
          language,
        };
      }
      if (!result.ok) {
        return {
          ok: false,
          engine: 'local',
          passed: null,
          statusMsg: '本地运行报错',
          error: tail(result.error),
          stdout: tail(executed.stdout),
          stderr: tail(executed.stderr),
          durationMs: executed.durationMs,
          language,
        };
      }
      return {
        ok: true,
        engine: 'local',
        passed: null,
        statusMsg: '本地运行成功（未判题）',
        output: result.result,
        args: result.args,
        logs: result.logs || [],
        stdout: tail(executed.stdout),
        stderr: tail(executed.stderr),
        durationMs: executed.durationMs,
        language,
      };
    } finally {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* temp cleanup is best effort */
      }
    }
  }

  if (language === 'python3' || language === 'python') {
    const python = pythonCommand();
    if (!python) {
      throw new Error('没有找到 Python，本地运行暂不可用。可以改用 JavaScript，或配置 LeetCode Cookie 使用官方运行');
    }
    const dir = tempDir();
    try {
      const inputPath = join(dir, 'input.json');
      const codePath = join(dir, 'solution.py');
      const harnessPath = join(dir, 'harness.py');
      const outPath = join(dir, 'out.json');
      writeFileSync(inputPath, JSON.stringify({ fn: meta.name, params: meta.params, ret: meta.returnType, args }), 'utf8');
      writeFileSync(codePath, String(code || ''), 'utf8');
      writeFileSync(harnessPath, PY_HARNESS, 'utf8');
      const executed = await runProcess(python.command, ['-I', '-u', harnessPath, inputPath, codePath, outPath], {
        cwd: dir,
        stdoutPath: join(dir, 'stdout.log'),
        stderrPath: join(dir, 'stderr.log'),
      });
      const result = readJson(outPath);
      if (!result) {
        const details = executed.timedOut
          ? '本地运行超时（9 秒）'
          : executed.stderr || executed.stdout || executed.error || '没有产生运行结果';
        return {
          ok: false,
          engine: 'local',
          passed: null,
          statusMsg: '本地运行失败',
          error: tail(details),
          stdout: tail(executed.stdout),
          stderr: tail(executed.stderr),
          durationMs: executed.durationMs,
          language,
        };
      }
      if (!result.ok) {
        return {
          ok: false,
          engine: 'local',
          passed: null,
          statusMsg: '本地运行报错',
          error: tail(result.error),
          stdout: tail(executed.stdout),
          stderr: tail(executed.stderr),
          durationMs: executed.durationMs,
          language,
        };
      }
      return {
        ok: true,
        engine: 'local',
        passed: null,
        statusMsg: '本地运行成功（未判题）',
        output: result.result,
        args: result.args,
        stdout: tail(executed.stdout),
        stderr: tail(executed.stderr),
        durationMs: executed.durationMs,
        language,
        python: python.version,
      };
    } finally {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* temp cleanup is best effort */
      }
    }
  }

  throw new Error('本地运行只支持 JavaScript 和 Python3。配置 LeetCode Cookie 后可运行 Java、C++、Go 等语言');
}

export function localRunnerInfo() {
  return { python: cachedPython === undefined ? 'auto' : cachedPython ? cachedPython.command : null };
}
