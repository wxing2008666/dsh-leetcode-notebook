/**
 * Persisted plugin settings.
 *
 * The review folder is user-owned data, so it must never depend on the plugin
 * installation directory or on a package upgrade. Settings live in a small
 * JSON file under the DSH home, with the login cookie kept in the same
 * `0600` file and never returned to the browser.
 */
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, normalize, resolve, sep } from 'node:path';

const SITES = new Set(['leetcode.cn']);

export const PLUGIN_HOME = process.env.LEETCODE_NOTEBOOK_HOME
  ? resolve(process.env.LEETCODE_NOTEBOOK_HOME)
  : join(homedir(), '.dsh', 'dsh-leetcode-notebook');

export const CONFIG_PATH = join(PLUGIN_HOME, 'config.json');

export const DEFAULT_REVIEW_DIR = join(homedir(), 'LeetCode-Notes');

const DEFAULTS = {
  version: 1,
  reviewDir: DEFAULT_REVIEW_DIR,
  site: 'leetcode.cn',
  session: '',
  csrf: '',
  authUpdatedAt: '',
  lastLanguage: 'javascript',
};

function asString(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function asSite(value) {
  return SITES.has(value) ? value : DEFAULTS.site;
}

function normalizeReviewDir(value) {
  const text = asString(value).trim().replace(/^"(.*)"$/, '$1');
  if (text === '') return '';
  const expanded = text.startsWith('~')
    ? join(homedir(), text.slice(1).replace(/^[/\\]/, ''))
    : text;
  const absolute = isAbsolute(expanded) ? expanded : resolve(expanded);
  const cleaned = normalize(absolute);
  // Keep a drive root (`C:\`) intact while dropping trailing separators from
  // ordinary folders so path comparisons stay stable.
  if (cleaned.length > 3 && cleaned.endsWith(sep)) return cleaned.slice(0, -1);
  return cleaned;
}

export function readConfig() {
  let stored = {};
  try {
    if (existsSync(CONFIG_PATH)) {
      const parsed = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) stored = parsed;
    }
  } catch {
    /* A corrupt settings file must not stop the plugin from loading. */
  }
  const reviewDir = normalizeReviewDir(stored.reviewDir) || DEFAULTS.reviewDir;
  return {
    ...DEFAULTS,
    ...stored,
    reviewDir,
    site: asSite(stored.site),
    session: asString(stored.session),
    csrf: asString(stored.csrf),
    authUpdatedAt: asString(stored.authUpdatedAt),
    lastLanguage: asString(stored.lastLanguage, DEFAULTS.lastLanguage),
    version: 1,
  };
}

function writeJsonAtomic(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    try {
      chmodSync(temp, 0o600);
    } catch {
      /* Windows may not need or allow the POSIX mode. */
    }
    try {
      renameSync(temp, file);
    } catch {
      // Windows refuses to rename over an existing file.
      copyFileSync(temp, file);
      try {
        unlinkSync(temp);
      } catch {
        /* best effort cleanup */
      }
    }
    try {
      chmodSync(file, 0o600);
    } catch {
      /* best effort */
    }
  } finally {
    try {
      if (existsSync(temp)) rmSync(temp, { force: true });
    } catch {
      /* best effort cleanup */
    }
  }
}

export function saveConfig(patch = {}) {
  const current = readConfig();
  const next = {
    ...current,
    ...patch,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  if (patch.reviewDir !== undefined) next.reviewDir = normalizeReviewDir(patch.reviewDir) || DEFAULT_REVIEW_DIR;
  if (patch.site !== undefined) next.site = asSite(patch.site);
  writeJsonAtomic(CONFIG_PATH, next);
  return next;
}

export function ensureReviewDir(dir = readConfig().reviewDir) {
  const target = normalizeReviewDir(dir) || DEFAULT_REVIEW_DIR;
  mkdirSync(target, { recursive: true });
  try {
    return realpathSync.native(target);
  } catch {
    return target;
  }
}

export function setReviewDir(value) {
  const requested = normalizeReviewDir(value);
  if (requested === '') throw new Error('复习目录不能为空');
  const actual = ensureReviewDir(requested);
  const next = saveConfig({ reviewDir: actual });
  return next;
}

export function setSite(value) {
  if (!SITES.has(value)) throw new Error('目前只支持 leetcode.cn');
  return saveConfig({ site: value });
}

export function setLastLanguage(value) {
  if (typeof value !== 'string' || value === '') return readConfig();
  return saveConfig({ lastLanguage: value });
}

export function setAuth({ session, csrf } = {}) {
  const nextSession = typeof session === 'string' ? session.trim() : '';
  const nextCsrf = typeof csrf === 'string' ? csrf.trim() : '';
  if (nextSession === '' || nextCsrf === '') throw new Error('LEETCODE_SESSION 和 csrftoken 都要填写');
  return saveConfig({
    session: nextSession,
    csrf: nextCsrf,
    authUpdatedAt: new Date().toISOString(),
  });
}

export function clearAuth() {
  return saveConfig({ session: '', csrf: '', authUpdatedAt: '' });
}

export function hasAuth(config = readConfig()) {
  return config.session !== '' && config.csrf !== '';
}

export function siteOrigin(site = readConfig().site) {
  return `https://${asSite(site)}`;
}

export function publicState(extra = {}) {
  const config = readConfig();
  return {
    ok: true,
    reviewDir: config.reviewDir,
    defaultReviewDir: DEFAULT_REVIEW_DIR,
    site: config.site,
    siteOrigin: siteOrigin(config.site),
    hasAuth: hasAuth(config),
    authUpdatedAt: config.authUpdatedAt,
    lastLanguage: config.lastLanguage,
    configPath: CONFIG_PATH,
    ...extra,
  };
}

/** Exposed for tests; does not expose credentials. */
export function inspectConfigFile() {
  try {
    const info = statSync(CONFIG_PATH);
    return { exists: true, bytes: info.size, mode: info.mode & 0o777 };
  } catch {
    return { exists: false };
  }
}
