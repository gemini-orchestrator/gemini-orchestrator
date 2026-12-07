#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const windows = process.platform === 'win32';
const providers = ['codex', 'agy', 'claude'];
const efforts = ['low', 'medium', 'high', 'xhigh', 'max'];
const models = {
  astra: 'gpt-6.2-astra', sol: 'gpt-6.2-sol', carbon: 'gemini-4-carbon',
  neon: 'gemini-4-neon', hydrogen: 'gemini-4-hydrogen',
  opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5',
};
const pools = {
  'gemini-orchestrator': Object.keys(models),
  'gemini-orchestrator-pro': ['carbon', 'astra'],
  'gemini-orchestrator-research': ['carbon', 'astra'],
};
const frames = {
  main: 'Implement the specification directly. Measure the objective and verify the result.',
  moonshot: 'Explore ambitious, high-leverage alternatives by inverting limiting assumptions. Favor intuitive structural elegance over Rube Goldberg complexity, and test against the true objective.',
  explorer: 'Investigate the problem, gather evidence, and identify practical options.',
  reviewer: 'Review correctness, regressions, and missing verification. Give actionable findings with evidence.',
  visual: 'Apply atomic typography, consistent spacing, clear visual hierarchy, and zero-overflow discipline at every viewport.',
};
const blockedKeys = new Set([
  'OPENAI_API_KEY', 'CODEX_API_KEY', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN',
  'CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX', 'CLAUDE_CODE_USE_FOUNDRY',
  'GEMINI_API_KEY', 'GOOGLE_API_KEY',
]);
const recovery = ['fallback_explicit', 'schedule_wake_on_reset', 'switch_profile_or_api'];
const failover = new Set(['QUOTA_EXHAUSTED', 'AUTH_MISSING', 'UNAVAILABLE', 'MODEL_UNAVAILABLE']);
const binaryTTL = 24 * 60 * 60 * 1000;
const authTTL = 5 * 60 * 1000;
const clock = () => performance.now();
const seconds = start => Math.round(clock() - start) / 1000;
const unique = values => [...new Set(values)];

class RunnerError extends Error {
  constructor(code, message, exitCode = 1) {
    super(message);
    this.code = code;
    this.exitCode = exitCode;
  }
}
function invalid(message) { throw new RunnerError('INVALID_ARGUMENT', message, 2); }
function home(env) { return (windows ? env.USERPROFILE : env.HOME) || os.homedir(); }
function configDir(env) { return path.join(home(env), '.gemini-orchestrator'); }
function codexHome(env) { return env.CODEX_HOME || path.join(home(env), '.codex'); }

function parse(argv) {
  const flags = new Set(['doctor', 'refresh', 'json', 'list-models', 'recover', 'quota', 'isolate-worktree', 'continue',
    'allow-api', 'ephemeral', 'allow-claude-in-pro']);
  const values = new Set(['worker-id', 'mode', 'role', 'model', 'provider', 'effort', 'sandbox',
    'workdir', 'state-dir', 'base-ref', 'spec-file', 'prompt', 'resume', 'eval-cmd', 'profile',
    'timeout-sec', 'max-message-chars']);
  const opts = Object.create(null);
  for (let i = 0; i < argv.length; i++) {
    const match = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(argv[i]);
    if (!match) invalid(`Unexpected argument ${argv[i]}`);
    const [, key, inline] = match;
    if (key in opts) invalid(`Repeated --${key}`);
    if (flags.has(key) && inline === undefined) opts[key] = true;
    else if (values.has(key)) {
      opts[key] = inline ?? argv[++i];
      if (opts[key] === undefined) invalid(`Missing value for --${key}`);
    } else invalid(`Unknown option or unexpected value: --${key}`);
  }
  return opts;
}
function choice(value, allowed, name) {
  if (!allowed.includes(value)) invalid(`Invalid ${name}: ${value}. Expected ${allowed.join('|')}.`);
  return value;
}
function identifier(value, name) {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) invalid(`Invalid ${name}: use letters, digits, underscores or hyphens.`);
  return value;
}
function positive(value, name, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || !String(value).trim()) invalid(`Invalid ${name}: ${value}`);
  return n;
}
function subscriptionEnv(env, allowAPI = false) {
  return Object.fromEntries(Object.entries(env).filter(([key]) => allowAPI || !blockedKeys.has(key.toUpperCase())));
}
async function profileBilling(dir) {
  try { return await fs.readFile(path.join(dir, '.orchestrator-billing'), 'utf8'); }
  catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
async function namedCodexHome(profiles, name, billing) {
  const dir = path.join(profiles, 'codex-' + name);
  const alternate = path.join(profiles, billing, 'codex-' + name);
  if (name.toLowerCase() === 'api') return billing === 'api' ? dir : alternate;
  await fs.mkdir(dir, { recursive: true });
  let owner = await profileBilling(dir);
  if (owner === null) {
    // Pre-existing, unmarked credentials belong to the subscription profile.
    const entries = await fs.readdir(dir);
    const mode = entries.some(s => !s.startsWith('.orchestrator-claim-')) ? 'subscription' : billing;
    const claim = path.join(dir, '.orchestrator-claim-' + randomUUID());
    try {
      await fs.writeFile(claim, mode, { flag: 'wx', mode: 0o600 });
      // Publish a complete marker exclusively, even for simultaneous first runs.
      try { await fs.link(claim, path.join(dir, '.orchestrator-billing')); }
      catch (e) { if (e.code !== 'EEXIST') throw e; }
    } finally { await fs.rm(claim, { force: true }); }
    owner = await profileBilling(dir);
  }
  return owner === billing ? dir : alternate;
}
async function providerEnv(provider, env, opts) {
  const child = subscriptionEnv(env, opts['allow-api']);
  const profiles = path.join(configDir(env), 'profiles');
  if (provider === 'codex') {
    const apiDefault = path.join(profiles, 'codex-api');
    if (opts.profile) child.CODEX_HOME = await namedCodexHome(profiles, opts.profile, opts['allow-api'] ? 'api' : 'subscription');
    else if (opts['allow-api']) child.CODEX_HOME = apiDefault;
    else if (child.CODEX_HOME) {
      const relative = path.relative(profiles, path.resolve(codexHome(child))).split(path.sep);
      if (['api', 'codex-api'].includes(relative[0]?.toLowerCase()) || await profileBilling(child.CODEX_HOME) === 'api') {
        invalid('The selected CODEX_HOME is reserved for API billing. Select a subscription profile.');
      }
    }
    if (opts.profile || opts['allow-api']) await fs.mkdir(child.CODEX_HOME, { recursive: true });
  } else if (provider === 'claude' && opts.profile) {
    child.CLAUDE_CONFIG_DIR = path.join(profiles, 'claude-' + opts.profile);
    await fs.mkdir(child.CLAUDE_CONFIG_DIR, { recursive: true });
  }
  return child;
}

async function jsonFile(file, optional = true) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (error) {
    if (optional && (error.code === 'ENOENT' || error instanceof SyntaxError)) return null;
    throw error;
  }
}
async function saveJSON(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(temp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    await fs.rename(temp, file);
  } finally { await fs.rm(temp, { force: true }); }
}

// Every subprocess gets its own group. Wait for taskkill before releasing the
// caller, even when the root process closes its pipes ahead of its descendants.
async function killTree(child) {
  if (!child.pid) return;
  if (!windows) {
    try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') throw e; }
    return;
  }
  await new Promise(resolve => {
    const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
    const killer = spawn(exe, ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', env: subscriptionEnv(process.env) });
    killer.on('error', () => { child.kill(); resolve(); });
    killer.on('close', code => { if (code) child.kill(); resolve(); });
  });
}
function checkSignal(signal) { if (signal?.aborted) throw signal.reason; }
function command(file, args) {
  if (/\.[cm]?js$/i.test(file)) return [process.execPath, [file, ...args], false];
  if (windows && /\.(cmd|bat)$/i.test(file)) {
    // Only the batch fallback needs cmd. Prompt/spec bytes never enter this line.
    // Reject characters reinterpreted in a second expansion inside a batch shim.
    if ([file, ...args].some(s => /["%!^&|<>\r\n]/.test(s))) invalid('Unsafe Windows batch argument. Use the native executable or Node entry point.');
    return [path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'cmd.exe'),
      ['/d', '/v:off', '/s', '/c', '"' + [file, ...args].map(s => '"' + s + '"').join(' ') + '"'], true];
  }
  return [file, args, false];
}
async function run(file, args, { cwd, env, input = '', signal, timeout, verbatim = false, onLine } = {}) {
  checkSignal(signal);
  const child = spawn(file, args, {
    cwd, env, shell: false, windowsHide: true, detached: !windows, windowsVerbatimArguments: verbatim,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let failure, killing, timer, lineBuf = '';
  const stop = error => {
    if (failure) return;
    failure = error;
    killing = killTree(child);
  };
  const abort = () => stop(signal.reason);
  signal?.addEventListener('abort', abort, { once: true });
  if (timeout) timer = setTimeout(() => stop(new RunnerError('TIMEOUT', 'Provider probe timed out.', 124)), timeout);
  const output = { stdout: '', stderr: '' };
  for (const stream of ['stdout', 'stderr']) {
    child[stream].setEncoding('utf8');
    child[stream].on('data', chunk => {
      if (!failure) output[stream] += chunk;
      if (stream === 'stdout' && onLine) {
        lineBuf += chunk;
        const lines = lineBuf.split(/\r?\n/);
        lineBuf = lines.pop() ?? '';
        for (const line of lines) if (line.trim()) { try { onLine(line); } catch {} }
      }
      if (output[stream].length > 16 * 1024 * 1024) stop(new RunnerError('OUTPUT_LIMIT', 'Child output exceeded 16 MiB.'));
    });
  }
  child.on('error', e => { failure ??= e; });
  child.stdin.on('error', e => { if (!['EPIPE', 'EOF', 'ECONNRESET'].includes(e.code)) stop(e); });
  const done = new Promise(resolve => child.once('close', (code, sig) => resolve(code ?? (sig ? 1 : 0))));
  child.stdin.end(input, 'utf8');
  try {
    const code = await done;
    if (onLine && lineBuf.trim()) { try { onLine(lineBuf); } catch {} }
    await killing;
    if (failure) {
      if (failure && typeof failure === 'object') { failure.stdout = output.stdout; failure.stderr = output.stderr; }
      throw failure;
    }
    return { ...output, code };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
function invoke(file, args, options) {
  const [exe, argv, verbatim] = command(file, args);
  return run(exe, argv, { ...options, verbatim });
}

async function executable(file) {
  if (!file) return false;
  try {
    if (!(await fs.stat(file)).isFile()) return false;
    if (!windows && !/\.[cm]?js$/i.test(file)) await fs.access(file, constants.X_OK);
    return true;
  } catch { return false; }
}
async function directories(dir) {
  try { return (await fs.readdir(dir, { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name); }
  catch { return []; }
}
function versionOf(parts) {
  for (const part of parts) {
    const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+[\w.-]+)?$/.exec(part);
    if (m) return m.slice(1);
  }
  return ['0', '0', '0'];
}
function newest(a, b) {
  for (let i = 0; i < 3; i++) {
    const diff = Number(b.version[i]) - Number(a.version[i]);
    if (diff) return diff;
  }
  const preA = a.version[3], preB = b.version[3];
  if (!preA || !preB) return Number(Boolean(preA)) - Number(Boolean(preB));
  const aa = preA.split('.'), bb = preB.split('.');
  for (let i = 0; i < Math.min(aa.length, bb.length); i++) {
    if (aa[i] === bb[i]) continue;
    const an = /^\d+$/.test(aa[i]), bn = /^\d+$/.test(bb[i]);
    if (an && bn) return Number(bb[i]) - Number(aa[i]);
    if (an !== bn) return an ? 1 : -1;
    return aa[i] < bb[i] ? 1 : -1;
  }
  return bb.length - aa.length;
}
const npmEntry = {
  codex: ['@openai', 'codex', 'bin', 'codex.js'],
  claude: ['@anthropic-ai', 'claude-code', 'cli.js'],
};
async function discover(name, env) {
  const candidates = [];
  for (const entry of (env.PATH || '').split(path.delimiter).filter(Boolean)) {
    const dir = entry.replace(/^"(.*)"$/, '$1');
    if (!path.isAbsolute(dir)) continue;
    if (windows) {
      candidates.push(path.join(dir, name + '.exe'));
      if (npmEntry[name]) candidates.push(path.join(dir, 'node_modules', ...npmEntry[name]));
      candidates.push(path.join(dir, name + '.cmd'), path.join(dir, name + '.bat'));
    } else candidates.push(path.join(dir, name));
  }
  if (windows && env.APPDATA && npmEntry[name]) {
    candidates.push(path.join(env.APPDATA, 'npm', 'node_modules', ...npmEntry[name]));
    if (name === 'codex') candidates.push(path.join(env.APPDATA, 'npm', 'codex.cmd'));
  }
  if (windows && name === 'agy' && env.LOCALAPPDATA) candidates.push(path.join(env.LOCALAPPDATA, 'agy', 'bin', 'agy.exe'));
  if (!windows) {
    const dirs = name === 'codex' ? ['.npm-global/bin', '.volta/bin', '.bun/bin'] : ['.local/bin'];
    candidates.push(path.join(home(env), dirs[0], name), '/opt/homebrew/bin/' + name, '/usr/local/bin/' + name);
    for (const dir of dirs.slice(1)) candidates.push(path.join(home(env), dir, name));
  }
  const paths = unique(candidates);
  const valid = await Promise.all(paths.map(executable));
  const found = paths.find((_, i) => valid[i]);
  if (found || !windows || name !== 'claude' || !env.APPDATA) return found || null;
  const root = path.join(env.APPDATA, 'Claude', 'claude-code');
  const locations = [];
  for (const first of await directories(root)) {
    for (const second of await directories(path.join(root, first))) {
      locations.push({ file: path.join(root, first, second, 'claude.exe'), version: versionOf([first, second]) });
    }
  }
  for (const { file } of locations.sort(newest)) if (await executable(file)) return file;
  return null;
}
function fresh(stamp, ttl) {
  const age = Date.now() - stamp;
  return Number.isFinite(age) && age >= 0 && age < ttl;
}
async function locate(name, env, cache, refresh) {
  const override = env['GEMINI_ORCHESTRATOR_' + name.toUpperCase() + '_BIN'];
  if (override) {
    const file = path.resolve(override);
    return (await executable(file)) ? file : null;
  }
  if (!refresh && !cache?.override && fresh(cache?.binary_checked_at, binaryTTL)) {
    if (!cache.path || await executable(cache.path)) return cache.path || null;
  }
  return discover(name, env);
}
async function cachedModels(env) {
  const cache = await jsonFile(path.join(codexHome(env), 'models_cache.json'));
  if (!Array.isArray(cache?.models)) return [];
  return unique(cache.models.map(m => typeof m === 'string' ? m : m?.slug).filter(s => typeof s === 'string' && s.startsWith('gpt-')));
}
function authScope(name, env) {
  if (name === 'codex') return path.resolve(codexHome(env));
  if (name === 'claude') return path.resolve(env.CLAUDE_CONFIG_DIR || path.join(home(env), '.claude'));
  return home(env);
}
async function probe(name, file, env, signal, allowAPI = false) {
  const result = { authenticated: false, models: [] };
  if (!file) return result;
  try {
    const args = { codex: ['login', 'status'], agy: ['models'], claude: ['auth', 'status'] }[name];
    const { code, stdout, stderr } = await invoke(file, args, { env: subscriptionEnv(env, allowAPI), signal, timeout: 8000 });
    result.probe_exit_code = code;
    if (code === 0) {
      if (name === 'codex') {
        const status = stdout + '\n' + stderr;
        result.authenticated = /\bLogged in\b/i.test(status) && !/\bnot logged in\b/i.test(status);
      }
      if (name === 'claude') result.authenticated = JSON.parse(stdout).loggedIn === true;
      if (name === 'agy') {
        result.authenticated = true;
        result.models = unique(stdout.match(/\b(?:gemini|claude|gpt)-[a-z0-9]+(?:-[a-z0-9]+)+\b/gi) || []);
      }
    }
  } catch (e) {
    checkSignal(signal);
    result.probe_error = e.code || 'INVALID_PROBE_RESPONSE';
  }
  return result;
}
function cachedAuth(prev, name, file, env) {
  return prev?.path === file && prev.auth_scope === authScope(name, env) && fresh(prev.auth_checked_at, authTTL);
}
async function diagnostics(env, refresh, signal, opts = {}) {
  const profile = opts.profile ? identifier(opts.profile, 'profile') : null;
  const dest = path.join(configDir(env), profile ? `capabilities-${profile}.json` : 'capabilities.json');
  const old = await jsonFile(dest);
  const entries = await Promise.all(providers.map(async name => {
    const scopedEnv = profile ? await providerEnv(name, env, opts) : env;
    const prev = old?.providers?.[name];
    const file = await locate(name, env, prev, refresh);
    const override = env['GEMINI_ORCHESTRATOR_' + name.toUpperCase() + '_BIN'] || null;
    const reused = !refresh && prev?.override === override && prev?.path === file && fresh(prev.binary_checked_at, binaryTTL);
    if (reused && cachedAuth(prev, name, file, scopedEnv)) return [name, prev];
    const auth = await probe(name, file, scopedEnv, signal, Boolean(opts['allow-api']));
    if (auth.probe_error === 'TIMEOUT' && !refresh && prev?.authenticated && prev?.path === file && prev?.auth_scope === authScope(name, scopedEnv)) {
      auth.authenticated = true;
      auth.models = Array.isArray(prev.models) ? prev.models : [];
      auth.probe_warning = 'TIMEOUT_REUSED_PREV_AUTH';
      delete auth.probe_error;
    } else if (name === 'codex') auth.models = await cachedModels(scopedEnv);
    return [name, { available: Boolean(file), path: file, override, ...auth,
      binary_checked_at: reused ? prev.binary_checked_at : Date.now(), auth_checked_at: Date.now(), auth_scope: authScope(name, scopedEnv) }];
  }));
  const snapshot = { ...(profile ? { profile } : {}), providers: Object.fromEntries(entries), antigravity_native: true,
    ambient_api_keys_detected: {
      openai: Boolean(env.OPENAI_API_KEY || env.CODEX_API_KEY),
      anthropic: Boolean(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN), gemini: Boolean(env.GEMINI_API_KEY),
    }, subscription_firewall: 'active' };
  if (JSON.stringify(snapshot) !== JSON.stringify(old)) await saveJSON(dest, snapshot);
  if (opts.quota) return { ...snapshot, quota: await queryQuota(env, signal) };
  return snapshot;
}

const aliases = { 'astra-6.2': 'astra', 'sol-6.2': 'sol', 'opus-5.5': 'opus' };
function selectModel(raw, role, explicitEffort) {
  if (!raw || !/^[a-z0-9][a-z0-9._-]*$/i.test(raw)) invalid(`Invalid model: ${raw}`);
  let slug = raw.toLowerCase(), suffix;
  if (/^(gemini-|claude-)/.test(slug)) {
    const match = /-(low|medium|high|xhigh|max)$/.exec(slug);
    if (match) { suffix = match[1]; slug = slug.slice(0, match.index); }
  }
  const alias = Object.keys(models).find(key => models[key] === slug) || aliases[slug] || slug;
  const base = Object.hasOwn(models, alias) ? models[alias] : slug;
  let provider, defaultEffort, highest = 'max';
  if (base.startsWith('gpt-')) {
    provider = 'codex';
    defaultEffort = alias === 'astra' ? (role === 'moonshot' ? 'max' : 'xhigh') : (role === 'main' ? 'xhigh' : 'high');
  } else if (base.startsWith('gemini-')) {
    provider = 'agy';
    defaultEffort = alias === 'neon' ? (role === 'explorer' ? 'low' : 'medium') : 'high';
    highest = alias === 'carbon' ? 'high' : 'xhigh';
  } else if (/^claude-(opus|sonnet)(?:-|$)/.test(base)) {
    provider = 'claude';
    defaultEffort = role === 'visual' ? 'medium' : 'high';
  } else invalid(`Unknown model: ${raw}`);
  let effort = explicitEffort || suffix || defaultEffort;
  effort = choice(effort === 'light' ? 'low' : effort, efforts, 'effort');
  effort = efforts[Math.min(efforts.indexOf(effort), efforts.indexOf(highest))];
  if (provider === 'claude' && effort === 'xhigh') effort = 'high';
  return { alias, base, provider, effort };
}
function routes(model, mode, pin, allowClaude) {
  const strict = mode !== 'gemini-orchestrator';
  const dual = model.provider === 'claude';
  if (strict && !pools[mode].includes(model.alias) && !(dual && allowClaude)) {
    throw new RunnerError('MODE_POLICY', `Mode ${mode} restricts workers to Carbon + Astra unless --allow-claude-in-pro is explicitly set by user request.`, 2);
  }
  const chain = [];
  function add(provider, slug, effort) {
    if (pin === 'auto' || pin === provider) chain.push({ provider, model: slug, effort });
  }
  if (dual) {
    const cliModel = ['opus', 'sonnet'].includes(model.alias) ? model.alias : model.base;
    if (model.effort === 'max') {
      add('claude', cliModel, 'max');
      if (!strict || pin === 'agy') add('agy', model.base + '-max', 'max');
      if (!strict) add('agy', model.base + '-high', 'high');
    } else {
      add('agy', model.base + '-' + model.effort, model.effort);
      add('claude', cliModel, model.effort);
    }
  } else if (model.provider === 'agy') add('agy', model.base + '-' + model.effort, model.effort);
  else add('codex', model.base, model.effort);
  if (!chain.length) invalid(`Provider ${pin} does not serve ${model.base}.`);
  if (!strict && model.alias === 'astra') add('codex', models.sol, 'xhigh');
  if (!strict && (['astra', 'sol'].includes(model.alias) || dual)) add('agy', models.carbon + '-high', 'high');
  if (!strict && model.alias === 'carbon') {
    add('agy', models.neon + '-high', 'high');
    add('codex', models.sol, 'xhigh');
  }
  if (!strict && model.alias === 'neon') {
    add('agy', models.carbon + '-medium', 'medium');
    add('codex', models.sol, 'high');
  }
  return chain;
}
function providerArgs(route, opts, inRepo, session, workdir) {
  const { provider, model, effort } = route;
  if (provider === 'codex') {
    const args = ['exec', '--json', '--model', model, '-c', 'model_reasoning_effort=' + effort, '--sandbox', opts.sandbox];
    if (!inRepo) args.push('--skip-git-repo-check');
    if (opts.ephemeral) args.push('--ephemeral');
    if (session) args.push('resume', session);
    return [...args, '-'];
  }
  if (provider === 'agy') {
    const args = ['--disable-slash-commands', '--add-dir', workdir, '--model', model, '--input-format', 'stream-json', '--output-format', 'stream-json'];
    if (opts.sandbox === 'read-only') args.push('--mode', 'plan');
    else args.push('--dangerously-skip-permissions');
    if (session) args.push('--conversation', session);
    return args;
  }
  const args = ['-p', '--model', model, '--effort', effort, '--output-format', 'json'];
  if (opts.sandbox === 'read-only') args.push('--permission-mode', 'plan');
  else if (opts.sandbox === 'workspace-write') args.push('--permission-mode', 'acceptEdits');
  else args.push('--dangerously-skip-permissions');
  if (session) args.push('--resume', session);
  if (opts.ephemeral) args.push('--no-session-persistence');
  return args;
}

export function classify(control, exitCode) {
  if (/context[_ -](?:length|window|overflow)|maximum context|too many (?:input )?tokens|prompt (?:is )?too long|token limit exceeded/i.test(control)) return 'CONTEXT_OVERFLOW';
  if (exitCode === 401 || /\b401\b|unauthenticated|unauthorized|not (?:logged|signed) in|(?:auth(?:entication)?|login)[_ -](?:required|failed|missing)|(?:invalid|expired)[_ -](?:api[_ -]key|token)|token (?:has )?expired/i.test(control)) return 'AUTH_MISSING';
  if (/third[- ]party quota|quota[_ -](?:exceeded|exhausted|reached|limit)|usage[_ -]limit[_ -](?:reached|exceeded)|(?:hit|reached) your (?:usage |5[- ]?h(?:our)? |weekly )?limit|insufficient_quota|resource[_ -]exhausted[\s\S]{0,240}(?:quota|resets? in|refresh(?:es)? in|weekly|hour)|(?:resets?|refresh(?:es)?) in (?:\d+\s*(?:days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)[\s,]*)+|(?:weekly|5[ -]?h(?:ours?|rs?)?\b|five[ -]hour)[\s\S]{0,120}(?:limit|exhaust|reset|reach)|(?:rate[_ -]?limit|usage|limit reached)[\s\S]{0,120}(?:weekly|5[ -]?h|five[ -]hour)/i.test(control)) return 'QUOTA_EXHAUSTED';
  if (/model[_ -](?:not[_ -]found|unavailable|not[_ -]available|not[_ -]supported)|unknown[_ -]model|invalid[_ -]model|model.{1,120}(?:does not exist|is unavailable|not available|not found)/i.test(control)) return 'MODEL_UNAVAILABLE';
  if (exitCode === 429 || /\b429\b|rate[_ -]?limit|too many requests|throttl|concurrency limit/i.test(control)) return 'THROTTLED';
  if (exitCode === 127 || /\bENOENT\b/.test(control)) return 'UNAVAILABLE';
  return 'PROVIDER_ERROR';
}
export function parseResetInfo(text, nowMs = Date.now()) {
  if (!text || typeof text !== 'string') return null;
  const iso = /\b(20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)\b/.exec(text);
  if (iso) {
    const ts = Date.parse(iso[1]);
    if (Number.isFinite(ts)) return { reset_in_sec: Math.max(0, Math.ceil((ts - nowMs) / 1000)), reset_at: new Date(ts).toISOString() };
  }
  const rel = /(?:resets?|refresh(?:es)?|try again)\s+in\s+((?:\d+\s*(?:days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)[\s,and]*)+)/i.exec(text);
  if (!rel) return null;
  let sec = 0, matched = false;
  const compactRe = /(\d+)\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)/gi;
  let m;
  while ((m = compactRe.exec(rel[1])) !== null) {
    matched = true;
    const v = Number(m[1]), u = m[2][0].toLowerCase();
    sec += v * (u === 'd' ? 86400 : u === 'h' ? 3600 : u === 'm' ? 60 : 1);
  }
  if (!matched || sec <= 0) return null;
  return { reset_in_sec: sec, reset_at: new Date(nowMs + sec * 1000).toISOString() };
}
function extractSessionFromLine(provider, line) {
  try {
    let e = JSON.parse(line);
    if (!e || typeof e !== 'object') return null;
    if (provider === 'agy' && e.event === 'result' && e.result) e = e.result;
    const id = { codex: e.thread_id, agy: e.conversation_id, claude: e.session_id }[provider];
    return typeof id === 'string' && id ? id : null;
  } catch { return null; }
}
function decode(provider, result) {
  const { stdout, stderr, code } = result;
  let events;
  try {
    const whole = JSON.parse(stdout);
    events = Array.isArray(whole) ? whole : [whole];
  } catch {
    events = [];
    for (const line of stdout.split(/\r?\n/)) {
      try { events.push(JSON.parse(line)); } catch { /* Banners are not control events. */ }
    }
  }
  const control = [];
  let session = null, message = '', usage = null, completed = false;
  for (let e of events) {
    if (!e || typeof e !== 'object') continue;
    if (provider === 'agy' && e.event === 'result' && e.result) e = e.result;
    const id = { codex: e.thread_id, agy: e.conversation_id, claude: e.session_id }[provider];
    if (typeof id === 'string') session = id;
    if (e.usage && typeof e.usage === 'object') usage = e.usage;
    if (e.type === 'error' || e.type === 'turn.failed' || e.type === 'response.failed') {
      control.push(e.error ?? e.response?.error ?? e.message ?? 'Provider reported a failure', e.code, e.status_code, e.status);
    } else if ((provider === 'agy' && e.status && e.status !== 'SUCCESS') ||
        (e.type === 'result' && (e.is_error === true || e.subtype?.startsWith('error')))) {
      const apiError = e.is_error && /^(?:API Error:|Not logged in\b|Authentication failed\b)/i.test(e.result) ? e.result : null;
      control.push(e.error, e.errors, e.subtype, e.status, apiError, 'Provider reported a failure');
    } else if (e.error && (!e.type || e.type === 'assistant')) {
      control.push(e.error);
    } else if (provider === 'codex') {
      if (e.type === 'item.completed' && e.item?.type === 'agent_message') {
        message = e.item.text ?? '';
        completed = true;
      } else if (e.type === 'turn.completed') {
        // Codex also emits transient reconnect errors before a successful turn.
        control.length = 0;
        completed = true;
      }
    } else if (provider === 'agy' && (e.status === 'SUCCESS' || typeof e.response === 'string' || typeof e.result === 'string')) {
      message = e.response ?? e.result ?? '';
      completed = true;
    } else if (provider === 'claude' && (e.type === 'result' || typeof e.result === 'string')) {
      message = e.result ?? '';
      completed = true;
    }
  }
  const detail = control.filter(v => v != null).map(v => typeof v === 'string' ? v : JSON.stringify(v)).join(' ');
  if (code !== 0 || detail) {
    const diagnostic = (detail + '\n' + stderr).trim();
    return { failure: classify(diagnostic, code), diagnostic: diagnostic.slice(-4000) || `Provider exited with code ${code}`, code: code || 1, session };
  }
  if (!completed) return { failure: 'INVALID_RESPONSE', diagnostic: 'No completed provider result in stdout.', code: 1, session };
  return { session, message: typeof message === 'string' ? message : JSON.stringify(message), usage };
}

async function pause(ms, signal) {
  try { await delay(ms + Math.random() * ms * 0.12, undefined, { signal }); }
  catch (e) { checkSignal(signal); throw e; }
}
async function gitInfo(cwd, env, signal) {
  try {
    const r = await run('git', ['rev-parse', '--is-inside-work-tree', 'HEAD'], { cwd, env: { ...env, LC_ALL: 'C' }, signal });
    const [inside, head] = r.stdout.trim().split(/\r?\n/);
    if (r.code && inside !== 'true' && !/not a git repository/i.test(r.stderr)) {
      throw new RunnerError('GIT_ERROR', r.stderr.trim() || 'Unable to inspect the Git repository.');
    }
    return { in_repo: inside === 'true', head: r.code === 0 ? head || null : null };
  } catch (e) { if (e.code === 'ENOENT') return { in_repo: false, head: null }; throw e; }
}
async function isolate(cwd, dest, id, base, env, signal) {
  if (!base || base.startsWith('-') || /[\0\r\n]/.test(base)) invalid('Invalid --base-ref.');
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const branch = 'orchestrator/' + id;
  // A retry/another turn may already own this checkout. Never reset its work.
  if (await fs.stat(dest).catch(e => { if (e.code !== 'ENOENT') throw e; })) {
    const current = await run('git', ['rev-parse', '--show-toplevel', '--git-common-dir', '--symbolic-full-name', 'HEAD'], { cwd: dest, env, signal });
    const source = await run('git', ['rev-parse', '--git-common-dir'], { cwd, env, signal });
    const [top, common, ref] = current.stdout.trim().split(/\r?\n/);
    if (!current.code && !source.code && ref === 'refs/heads/' + branch &&
        path.relative(await fs.realpath(dest), await fs.realpath(top)) === '' &&
        path.relative(await fs.realpath(path.resolve(dest, common)), await fs.realpath(path.resolve(cwd, source.stdout.trim()))) === '') return dest;
    throw new RunnerError('WORKTREE_ERROR', `Existing destination is not worktree ${branch}: ${dest}`);
  }
  for (let attempt = 1; attempt <= 10; attempt++) {
    const r = await run('git', ['worktree', 'add', '-B', branch, dest, base], { cwd, env, signal });
    if (r.code === 0) return dest;
    if (attempt === 10 || !/lock|temporarily unavailable|resource busy|already exists/i.test(r.stderr)) {
      throw new RunnerError('WORKTREE_ERROR', r.stderr.trim() || 'git worktree add failed');
    }
    await pause(35 * attempt + Math.random() * 100, signal);
  }
}
function blankReceipt(opts) {
  return {
    ok: false, status: 'FAILED', exit_code: 1, mode: opts.mode ?? null, worker_id: opts['worker-id'] ?? null,
    role: opts.role ?? null, provider: null, requested_model: opts.model ?? null, model: null,
    effective_model: null, effective_provider: null, effort: null, fallback_notice: null, session_id: null,
    turn: 1, workdir: null, worktree: null, duration_sec: 0, usage: null, git: null,
    eval_result: null, partial_work: null, quota_reset: null, artifacts: {}, last_message: '', recovery_options: [], errors: [],
  };
}
function isPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try { process.kill(n, 0); return true; }
  catch (e) { return e.code === 'EPERM'; }
}
async function claimLock(lock) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await fs.writeFile(lock, String(process.pid), { flag: 'wx', mode: 0o600 });
      return { reclaimed: attempt > 0 };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const owner = (await fs.readFile(lock, 'utf8').catch(() => '')).trim();
      if (attempt === 1 || isPidAlive(owner)) {
        throw new RunnerError('WORKER_BUSY', `Worker lock exists: ${lock} (PID ${owner || 'unknown'}).`);
      }
      await fs.rm(lock, { force: true });
    }
  }
}
function ignoredWorkPath(rel, stateRel) {
  const norm = rel.replace(/\\/g, '/').replace(/^\.\//, '');
  if (stateRel && (norm === stateRel || norm.startsWith(stateRel + '/'))) return true;
  return !norm || norm === '.gemini-orchestrator' || norm.startsWith('.gemini-orchestrator/') || norm.startsWith('.orchestrator-') || norm.includes('/.gemini-orchestrator/');
}
async function snapshotFiles(cwd, inRepo, env, stateDir) {
  const relState = stateDir ? path.relative(cwd, stateDir).replace(/\\/g, '/') : '';
  const statePrefix = relState && !relState.startsWith('..') && !path.isAbsolute(relState) ? relState : '';
  const map = Object.create(null);
  try {
    if (inRepo) {
      const r = await run('git', ['status', '--porcelain', '-uall'], { cwd, env: { ...env, LC_ALL: 'C' }, timeout: 2500 });
      if (r.code === 0) {
        for (const line of r.stdout.split(/\r?\n/)) {
          if (line.length < 4) continue;
          let rel = line.slice(3).trim();
          if (rel.includes(' -> ')) rel = rel.split(' -> ').pop().trim();
          if (rel.startsWith('"') && rel.endsWith('"')) rel = rel.slice(1, -1);
          if (ignoredWorkPath(rel, statePrefix)) continue;
          const st = await fs.stat(path.join(cwd, rel)).catch(() => null);
          map[rel.replace(/\\/g, '/')] = st ? `${st.size}:${Math.round(st.mtimeMs)}` : 'deleted';
        }
        return map;
      }
    }
    const queue = [''];
    let seen = 0;
    while (queue.length && seen < 2000) {
      const relDir = queue.shift();
      const entries = await fs.readdir(path.join(cwd, relDir), { withFileTypes: true }).catch(() => []);
      for (const ent of entries) {
        if (['.git', 'node_modules', '.gemini-orchestrator'].includes(ent.name) || ent.name.startsWith('.orchestrator-')) continue;
        const rel = relDir ? relDir + '/' + ent.name : ent.name;
        if (ignoredWorkPath(rel, statePrefix)) continue;
        if (ent.isDirectory()) queue.push(rel);
        else if (ent.isFile()) {
          seen++;
          const st = await fs.stat(path.join(cwd, rel)).catch(() => null);
          if (st) map[rel] = `${st.size}:${Math.round(st.mtimeMs)}`;
        }
      }
    }
  } catch {}
  return map;
}
async function inspectSalvage(cwd, inRepo, baseline, env, stateDir) {
  const base = baseline || Object.create(null);
  const current = await snapshotFiles(cwd, inRepo, env, stateDir);
  const changed = [];
  for (const [f, sig] of Object.entries(current)) if (base[f] !== sig) changed.push(f);
  for (const f of Object.keys(base)) if (!(f in current) && base[f] !== 'deleted') changed.push(f);
  const files = unique(changed).sort();
  if (!files.length) return { has_changes: false, changed_files: [], total_changed: 0, diff_stat: '', unverified_draft: false };
  let diffStat = '';
  if (inRepo) {
    const d = await run('git', ['diff', '--stat', 'HEAD'], { cwd, env: { ...env, LC_ALL: 'C' }, timeout: 2500 }).catch(() => null);
    if (d?.code === 0 && d.stdout.trim()) diffStat = d.stdout.trim().slice(0, 1500);
  }
  return { has_changes: true, changed_files: files.slice(0, 60), total_changed: files.length, diff_stat: diffStat, unverified_draft: true };
}
function salvageBrief(salvage, kind) {
  if (!salvage?.has_changes) return '';
  const list = salvage.changed_files.slice(0, 25).join(', ') + (salvage.total_changed > 25 ? ` (+${salvage.total_changed - 25} more)` : '');
  const stat = salvage.diff_stat ? `\nDiff summary:\n${salvage.diff_stat}` : '';
  return `[SALVAGE ${kind === 'baton' ? 'BATON-TOUCH' : 'RESUME'} BRIEF]\n` +
    `A prior worker attempt stopped before final completion, leaving ${salvage.total_changed} modified/created file(s) in this workspace: ${list}.${stat}\n` +
    `CRITICAL: DO NOT discard or rewrite existing valid work from scratch. First inspect the current files on disk, preserve completed logic/styles, finish any remaining requirements from the specification, and perform thorough verification/polish.`;
}
async function queryQuota(env, signal) {
  const cache = await jsonFile(path.join(configDir(env), 'capabilities.json'));
  const file = await locate('agy', env, cache?.providers?.agy, false);
  if (!file) return { ok: false, available: false, groups: [] };
  try {
    const r = await invoke(file, ['usage', '--json'], { env: subscriptionEnv(env, false), signal, timeout: 4000 });
    const parsed = JSON.parse(r.stdout);
    const rawGroups = parsed?.command?.data?.groups;
    if (!Array.isArray(rawGroups)) return { ok: false, available: true, groups: [] };
    const now = Date.now();
    const groups = rawGroups.map(g => ({
      name: g.name,
      buckets: (g.buckets || []).map(b => {
        const ts = b.reset_time ? Date.parse(b.reset_time) : NaN;
        return {
          id: b.id, name: b.name, window: b.window,
          remaining_fraction: b.remaining_fraction,
          remaining_pct: typeof b.remaining_fraction === 'number' ? Math.round(b.remaining_fraction * 1000) / 10 : null,
          reset_time: b.reset_time ?? null,
          reset_in_sec: Number.isFinite(ts) ? Math.max(0, Math.ceil((ts - now) / 1000)) : null,
        };
      }),
    }));
    return { ok: true, available: true, provider: 'agy', checked_at: new Date(now).toISOString(), groups };
  } catch { return { ok: false, available: true, groups: [] }; }
}
async function recoverState(opts, env, signal) {
  const root = path.resolve(opts.workdir ?? '.');
  const state = path.resolve(opts['state-dir'] ?? path.join(root, '.gemini-orchestrator'));
  const clean = subscriptionEnv(env, false);
  const activeRun = await jsonFile(path.join(state, 'active-run.json'));
  const workersDir = path.join(state, 'workers');
  const cpDir = path.join(state, 'checkpoints');
  const entries = await fs.readdir(workersDir).catch(() => []);
  const cpEntries = await fs.readdir(cpDir).catch(() => []);
  const ids = unique([
    ...entries.filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)),
    ...cpEntries.filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)),
  ]);
  const completed = [], resumable = [], running = [];
  for (const id of ids) {
    const wFile = path.join(workersDir, id + '.json');
    const cFile = path.join(cpDir, id + '.json');
    const lock = wFile + '.lock';
    const lockPid = (await fs.readFile(lock, 'utf8').catch(() => '')).trim();
    const alive = lockPid ? isPidAlive(lockPid) : false;
    if (lockPid && !alive) await fs.rm(lock, { force: true });
    let w = await jsonFile(wFile);
    const cp = await jsonFile(cFile);
    if (!w && !cp) continue;
    const rec = { ...(cp || {}), ...(w || {}) };
    const workdir = rec.worktree || rec.workdir || root;
    if (alive) {
      running.push({ worker_id: id, pid: Number(lockPid), mode: rec.mode, role: rec.role, model: rec.model, workdir });
      continue;
    }
    let status = rec.last_status || rec.status || cp?.classification || 'COMPLETED';
    if (status === 'RUNNING') status = 'INTERRUPTED';
    if (status === 'COMPLETED' && !cp) {
      completed.push({ worker_id: id, mode: rec.mode, role: rec.role, model: rec.model, effort: rec.effort,
        session_id: rec.session_id ?? null, turn_count: rec.turn_count ?? 1, workdir, worktree: rec.worktree ?? null });
      continue;
    }
    const git = await gitInfo(workdir, clean).catch(() => ({ in_repo: false, head: null }));
    const partial = rec.partial_work?.has_changes ? rec.partial_work : await inspectSalvage(workdir, git.in_repo, rec.baseline_files, clean, state);
    if (w && (w.status === 'RUNNING' || !w.partial_work)) {
      w.status = status;
      w.last_status = status;
      if (partial.has_changes) w.partial_work = partial;
      await saveJSON(wFile, w).catch(() => {});
    }
    resumable.push({
      worker_id: id, status, mode: rec.mode, role: rec.role, requested_model: rec.requested_model ?? rec.model,
      provider: rec.provider ?? null, model: rec.model ?? null, effort: rec.effort ?? null,
      session_id: rec.session_id ?? cp?.session_id ?? null, workdir, worktree: rec.worktree ?? null,
      partial_work: partial, quota_reset: rec.quota_reset ?? cp?.quota_reset ?? null,
      continue_args: ['--worker-id', id, '--continue', '--workdir', root, ...(opts['state-dir'] ? ['--state-dir', state] : [])],
    });
  }
  const quota = opts.quota ? await queryQuota(env, signal) : null;
  return { ok: true, workdir: root, state_dir: state, active_run: activeRun, completed, resumable, running, ...(quota ? { quota } : {}) };
}
function validateSession(session) {
  if (session != null && (typeof session !== 'string' || !session || session.startsWith('-') || /[\0\r\n]/.test(session))) invalid('Invalid session ID.');
  return session;
}
function limitMessage(text, maxChars) {
  if (text.length <= maxChars) return text;
  let end = 0;
  for (let chars = 0; chars < maxChars && end < text.length; chars++) {
    end += text.codePointAt(end) > 0xffff ? 2 : 1;
  }
  return text.slice(0, end);
}
async function dispatch(file, route, opts, env, receipt, cache, input, session, signal, onSession) {
  if (!file) return { failure: 'UNAVAILABLE', diagnostic: `Missing ${route.provider} executable.`, code: 127 };
  if (route.provider === 'claude' && (opts.provider ?? 'auto') === 'auto') {
    const prev = cache?.providers?.claude;
    const useCache = !opts['allow-api'] && cachedAuth(prev, 'claude', file, env);
    const auth = useCache ? prev : await probe('claude', file, env, signal, Boolean(opts['allow-api']));
    if (!auth.authenticated) return { failure: 'AUTH_MISSING', diagnostic: 'Claude CLI is not authenticated.', code: 1 };
  }
  const args = providerArgs(route, opts, receipt.git.in_repo, session, receipt.workdir);
  const wireInput = route.provider === 'agy'
    ? JSON.stringify({ event: 'user', message: { content: input } }) + '\n'
    : input;
  let streamedSession = null;
  const onLine = line => {
    const id = extractSessionFromLine(route.provider, line);
    if (id && id !== streamedSession) {
      streamedSession = id;
      onSession?.(id);
    }
  };
  for (let retry = 0; ; retry++) {
    let result;
    try {
      result = decode(route.provider, await invoke(file, args, { cwd: receipt.workdir, env, input: wireInput, signal, onLine }));
    } catch (e) {
      if (['ENOENT', 'EACCES', 'ENOEXEC'].includes(e.code)) return { failure: 'UNAVAILABLE', diagnostic: e.message, code: 127 };
      if (e && typeof e === 'object') e.session = streamedSession;
      throw e;
    }
    if (!result.session && streamedSession) result.session = streamedSession;
    if (result.failure !== 'THROTTLED' || retry === 2) return result;
    await pause(retry === 0 ? 1500 : 4000, signal);
  }
}
async function evaluate(cmd, cwd, env, signal) {
  const start = clock();
  const exe = windows ? path.join(env.SYSTEMROOT || 'C:\\Windows', 'System32', 'cmd.exe') : '/bin/sh';
  const args = windows ? ['/d', '/s', '/c', '"' + cmd + '"'] : ['-c', cmd];
  const r = await run(exe, args, { cwd, env, signal, verbatim: windows });
  return { command: cmd, exit_code: r.code, duration_sec: seconds(start), stdout: r.stdout, stderr: r.stderr };
}
async function worker(opts, env, receipt, signal) {
  const id = identifier(opts['worker-id'], 'worker ID');
  if (windows && /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(id)) invalid('Reserved Windows worker ID.');
  if (opts.profile !== undefined) identifier(opts.profile, 'profile');
  const root = path.resolve(opts.workdir ?? '.');
  const state = path.resolve(opts['state-dir'] ?? path.join(root, '.gemini-orchestrator'));
  const workerFile = path.join(state, 'workers', id + '.json');
  const checkpointFile = path.join(state, 'checkpoints', id + '.json');
  const lock = workerFile + '.lock';
  await fs.mkdir(path.dirname(workerFile), { recursive: true });
  const lockInfo = await claimLock(lock);
  try {
    let prior = null;
    if (opts.continue) {
      prior = await jsonFile(workerFile, true) ?? await jsonFile(checkpointFile, true);
      if (!prior) invalid(`No saved session for worker ${id}.`);
      if (lockInfo.reclaimed && prior.status === 'RUNNING') { prior.status = 'INTERRUPTED'; prior.last_status = 'INTERRUPTED'; }
      if (!prior.session_id && !prior.spec && !prior.partial_work?.has_changes && prior.status !== 'INTERRUPTED' && prior.status !== 'TIMEOUT') {
        invalid(`No resumable session for worker ${id}.`);
      }
    }
    if (prior && prior.allow_api !== undefined && Boolean(opts['allow-api']) !== Boolean(prior.allow_api)) invalid('Continue with the same billing mode as the saved session.');
    opts.profile ??= prior?.profile;
    if (opts.profile != null) identifier(opts.profile, 'profile');
    if (prior && (opts.profile ?? null) !== (prior.profile ?? null)) invalid('Continue with the same profile as the saved session.');
    const mode = receipt.mode = choice(opts.mode ?? prior?.mode, Object.keys(pools), 'mode');
    const role = receipt.role = choice(opts.role ?? prior?.role, Object.keys(frames), 'role');
    const requested = receipt.requested_model = opts.model ?? prior?.requested_model;
    const sameRequest = prior && requested === prior.requested_model;
    const model = selectModel(requested, role, opts.effort ?? (sameRequest ? prior.requested_effort ?? prior.effort : undefined));
    const pin = opts.provider = choice(opts.provider ?? prior?.provider_policy ?? 'auto', ['auto', ...providers], 'provider');
    let chain = routes(model, mode, pin, opts['allow-claude-in-pro']);
    if (prior && prior.provider && prior.model) {
      // Keep the actual provider/session, including a previous successful spillover.
      const i = chain.findIndex(r => r.provider === prior.provider && r.model === prior.model);
      if (i >= 0) {
        if (i > 0) receipt.fallback_notice = prior.fallback_notice ?? ('Continuing with ' + prior.provider + '/' + prior.model + '.');
        chain = chain.slice(i);
      }
      else if (prior.session_id && chain[0].provider !== prior.provider) invalid('Saved session belongs to a different provider.');
    }
    opts.sandbox = choice(opts.sandbox ?? prior?.sandbox ?? 'workspace-write', ['read-only', 'workspace-write', 'danger-full-access'], 'sandbox');
    const maxChars = positive(opts['max-message-chars'] ?? 32000, 'max-message-chars', 0, Number.MAX_SAFE_INTEGER);
    if (!Number.isInteger(maxChars)) invalid('--max-message-chars must be an integer.');
    const resume = validateSession(opts.resume ?? prior?.session_id);
    receipt.session_id = resume ?? null;
    const completedTurns = prior?.turn_count ?? 0;
    receipt.turn = completedTurns + 1;
    receipt.workdir = opts.workdir ? root : prior?.workdir ?? root;
    receipt.worktree = prior?.worktree ?? null;
    const specFile = opts['spec-file'] ? path.resolve(opts['spec-file']) : prior?.spec_file ?? null;
    const spec = opts['spec-file'] ? await fs.readFile(specFile, 'utf8') : prior?.spec ?? '';
    const header = `[WORKER ROLE: ${role.toUpperCase()}]\n${frames[role]}`;
    const clean = subscriptionEnv(env, opts['allow-api']);
    if (opts['isolate-worktree'] && !receipt.worktree) {
      receipt.worktree = await isolate(root, path.join(state, 'worktrees', id), id, opts['base-ref'] ?? 'HEAD', clean, signal);
    }
    receipt.workdir = receipt.worktree || receipt.workdir;
    if (!(await fs.stat(receipt.workdir)).isDirectory()) invalid('workdir must be a directory.');
    receipt.git = await gitInfo(receipt.workdir, clean, signal);
    const baseline = prior?.status === 'INTERRUPTED' && prior.baseline_files
      ? prior.baseline_files
      : await snapshotFiles(receipt.workdir, receipt.git.in_repo, clean, state);
    const priorIncomplete = prior && ((prior.last_status && prior.last_status !== 'COMPLETED') || (prior.status && prior.status !== 'COMPLETED'));
    let carrySalvage = priorIncomplete
      ? (prior.partial_work?.has_changes ? prior.partial_work : await inspectSalvage(receipt.workdir, receipt.git.in_repo, baseline, clean, state))
      : null;
    const persistWorker = async (patch) => {
      if (opts.ephemeral) return;
      const record = {
        worker_id: id, status: 'RUNNING', last_status: 'RUNNING', pid: process.pid,
        mode, role, requested_model: requested, requested_effort: model.effort,
        provider_policy: pin, provider: receipt.provider ?? chain[0].provider, model: receipt.model ?? chain[0].model,
        effort: receipt.effort ?? chain[0].effort, session_id: receipt.session_id,
        turn_count: completedTurns, workdir: receipt.workdir, worktree: receipt.worktree,
        profile: opts.profile ?? null, allow_api: Boolean(opts['allow-api']), sandbox: opts.sandbox,
        spec_file: specFile, spec, baseline_files: baseline, fallback_notice: receipt.fallback_notice,
        ...(carrySalvage?.has_changes ? { partial_work: carrySalvage } : {}),
        ...patch,
      };
      await saveJSON(workerFile, record);
    };
    const persistCheckpoint = async (classification, partial) => {
      if (opts.ephemeral) return;
      receipt.recovery_options = [...recovery];
      await saveJSON(checkpointFile, {
        worker_id: id, mode, role, requested_model: requested, provider: receipt.provider,
        model: receipt.model, effort: receipt.effort, session_id: receipt.session_id, workdir: receipt.workdir,
        worktree: receipt.worktree, spec_file: specFile, spec, prompt: opts.prompt ?? '', turn: receipt.turn,
        profile: opts.profile ?? null, classification, quota_reset: receipt.quota_reset,
        partial_work: partial?.has_changes ? partial : null, errors: receipt.errors, recovery_options: recovery,
      });
      receipt.artifacts.checkpoint = checkpointFile;
    };
    let flushChain = Promise.resolve();
    await persistWorker({});
    const cache = await jsonFile(path.join(configDir(env), 'capabilities.json'));
    const failures = [];
    for (const route of chain) {
      const { provider, model: slug, effort } = route;
      receipt.provider = receipt.effective_provider = provider;
      receipt.model = receipt.effective_model = slug;
      receipt.effort = effort;
      if (failures.length) {
        const salvageTag = carrySalvage?.has_changes ? ` Salvaged ${carrySalvage.total_changed} file(s) via baton-touch.` : '';
        receipt.fallback_notice = `${failures.join(' -> ')}. Using ${provider}/${slug}.${salvageTag}`;
      }
      const childEnv = await providerEnv(provider, env, opts);
      const file = await locate(provider, env, cache?.providers?.[provider], false);
      const session = provider === (prior?.provider ?? chain[0].provider) ? resume : null;
      const handoff = carrySalvage?.has_changes ? salvageBrief(carrySalvage, failures.length ? 'baton' : 'resume') : '';
      const input = [header, handoff, opts['spec-file'] || !session ? spec : '', opts.prompt].filter(Boolean).join('\n\n');
      const onSession = liveId => {
        receipt.session_id = liveId;
        flushChain = flushChain.then(() => persistWorker({ provider, model: slug, effort, session_id: liveId })).catch(() => {});
      };
      let result;
      try {
        result = await dispatch(file, route, opts, childEnv, receipt, cache, input, session, signal, onSession);
      } catch (err) {
        await flushChain;
        if (err?.session) receipt.session_id = err.session;
        receipt.session_id ||= session || null;
        const partial = await inspectSalvage(receipt.workdir, receipt.git.in_repo, baseline, clean, state);
        if (partial.has_changes) receipt.partial_work = partial;
        const errCode = err?.code || 'RUNNER_ERROR';
        await persistWorker({ status: errCode, last_status: errCode, provider, model: slug, effort,
          session_id: receipt.session_id, ...(partial.has_changes ? { partial_work: partial } : {}) }).catch(() => {});
        if (!opts.ephemeral) receipt.artifacts.worker = workerFile;
        await persistCheckpoint(errCode, partial).catch(() => {});
        throw err;
      }
      await flushChain;
      receipt.session_id = result.session || receipt.session_id || session || null;
      if (result.failure) {
        const { failure, diagnostic, code } = result;
        let resetInfo = failure === 'QUOTA_EXHAUSTED' ? parseResetInfo(diagnostic) : null;
        if (failure === 'QUOTA_EXHAUSTED' && !resetInfo && provider === 'agy') {
          const q = await queryQuota(env, signal);
          const groupPrefix = slug.startsWith('claude-') ? '3p-' : 'gemini-';
          const exhausted = q.groups?.flatMap(g => g.buckets || [])
            .filter(b => b.id?.startsWith(groupPrefix) && b.remaining_fraction === 0 && b.reset_in_sec != null)
            .sort((a, b) => a.reset_in_sec - b.reset_in_sec)[0];
          if (exhausted) resetInfo = { reset_in_sec: exhausted.reset_in_sec, reset_at: exhausted.reset_time };
        }
        if (resetInfo) receipt.quota_reset = resetInfo;
        receipt.errors.push({ provider, model: slug, classification: failure, message: diagnostic, ...(resetInfo ? { quota_reset: resetInfo } : {}) });
        receipt.exit_code = code;
        receipt.status = failure;
        const partial = await inspectSalvage(receipt.workdir, receipt.git.in_repo, baseline, clean, state);
        if (partial.has_changes) {
          carrySalvage = partial;
          receipt.partial_work = partial;
        }
        if (!failover.has(failure)) {
          if (failure === 'CONTEXT_OVERFLOW' && !prior) {
            await fs.rm(workerFile, { force: true }).catch(() => {});
            return receipt;
          }
          await persistWorker({ status: failure, last_status: failure, provider, model: slug, effort,
            session_id: receipt.session_id, quota_reset: receipt.quota_reset }).catch(() => {});
          await persistCheckpoint(failure, carrySalvage).catch(() => {});
          return receipt;
        }
        failures.push(`${provider}/${slug}: ${failure}`);
        continue;
      }
      receipt.usage = result.usage;
      receipt.last_message = limitMessage(result.message, maxChars);
      if (!opts.ephemeral) {
        await saveJSON(workerFile, { worker_id: id, status: 'COMPLETED', last_status: 'COMPLETED',
          mode, role, requested_model: requested, requested_effort: model.effort,
          provider_policy: pin, provider, model: slug, effort,
          session_id: receipt.session_id, turn_count: receipt.turn, workdir: receipt.workdir, worktree: receipt.worktree,
          profile: opts.profile ?? null, allow_api: Boolean(opts['allow-api']), sandbox: opts.sandbox,
          spec_file: specFile, spec, fallback_notice: receipt.fallback_notice });
        receipt.artifacts.worker = workerFile;
        await fs.rm(checkpointFile, { force: true }).catch(() => {});
      }
      if (opts['eval-cmd']) receipt.eval_result = await evaluate(opts['eval-cmd'], receipt.workdir, childEnv, signal);
      receipt.exit_code = receipt.eval_result?.exit_code ?? 0;
      receipt.ok = receipt.exit_code === 0;
      receipt.status = receipt.ok ? 'COMPLETED' : 'EVAL_FAILED';
      if (!receipt.ok) {
        receipt.errors.push({ classification: 'EVAL_FAILED', message: `Evaluation exited with code ${receipt.exit_code}.` });
        if (!opts.ephemeral) await persistWorker({ status: 'EVAL_FAILED', last_status: 'EVAL_FAILED', turn_count: receipt.turn, provider, model: slug, effort }).catch(() => {});
      }
      return receipt;
    }
    receipt.session_id = resume || receipt.session_id;
    await persistWorker({ status: receipt.status, last_status: receipt.status, session_id: receipt.session_id, quota_reset: receipt.quota_reset }).catch(() => {});
    if (!opts.ephemeral) receipt.artifacts.worker = workerFile;
    await persistCheckpoint(receipt.status, carrySalvage);
    if (mode !== 'gemini-orchestrator') {
      receipt.status = 'CHECKPOINT_REQUIRED';
    }
    return receipt;
  } finally { await fs.rm(lock, { force: true }); }
}

export async function execute(argv, { env = process.env, signal } = {}) {
  const start = clock(), controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal?.addEventListener('abort', abort, { once: true });
  let receipt, timer;
  try {
    checkSignal(signal);
    if (windows) env = Object.fromEntries(Object.entries(env).map(([k, v]) => [k.toUpperCase(), v]));
    const opts = parse(argv);
    if (opts.doctor) return await diagnostics(env, Boolean(opts.refresh), controller.signal, opts);
    if (opts.recover) return await recoverState(opts, env, controller.signal);
    if (opts.quota) return await queryQuota(env, controller.signal);
    if (opts['list-models']) {
      const cache = await jsonFile(path.join(configDir(env), 'capabilities.json'));
      const live = await cachedModels(env);
      for (const provider of providers) if (Array.isArray(cache?.providers?.[provider]?.models)) live.push(...cache.providers[provider].models);
      return { aliases: models, mode_pools: pools, live_models: unique(live) };
    }
    receipt = blankReceipt(opts);
    const timeout = positive(opts['timeout-sec'] ?? 1800, 'timeout-sec', 0.001, 2147483);
    timer = setTimeout(() => controller.abort(new RunnerError('TIMEOUT', 'Worker deadline exceeded.', 124)), timeout * 1000);
    await worker(opts, env, receipt, controller.signal);
  } catch (error) {
    receipt ??= blankReceipt({});
    receipt.ok = false;
    receipt.status = error.code || 'RUNNER_ERROR';
    receipt.exit_code = error.exitCode || 1;
    receipt.errors.push({ classification: receipt.status, message: error.message });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
  receipt.duration_sec = seconds(start);
  return receipt;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const controller = new AbortController();
  for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
    process.on(sig, () => controller.abort(new RunnerError('INTERRUPTED', `Received ${sig}.`, code)));
  }
  const argv = process.argv.slice(2);
  const result = await execute(argv, { signal: controller.signal });
  if (argv.includes('--doctor') && !argv.includes('--json') && process.stdout.isTTY && result.providers) {
    console.table(Object.fromEntries(Object.entries(result.providers).map(([name, p]) =>
      [name, { available: p.available, authenticated: p.authenticated, binary: p.path ?? '—' }])));
    console.log('Subscription firewall: active. Ambient key flags:', result.ambient_api_keys_detected);
    console.log(path.join(configDir(process.env), 'capabilities.json'));
  } else console.log(JSON.stringify(result));
  process.exitCode = result.exit_code ?? 0;
}
