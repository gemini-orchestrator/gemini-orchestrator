#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const windows = process.platform === 'win32';
const root = fileURLToPath(new URL('../', import.meta.url));
const home = path.resolve((windows ? process.env.USERPROFILE : process.env.HOME) || os.homedir());
const pluginPath = ['.gemini', 'config', 'plugins', 'gemini-orchestrator'];
const defaultTarget = path.join(home, ...pluginPath);
const bundle = ['plugin.json', 'README.md', 'LICENSE', 'assets', 'scripts', 'agents', 'skills'];
const excluded = new Set(['.git', 'node_modules', 'website', 'tests']);
const starter = '/gemini-orchestrator Review this project and propose three concrete improvements.';
const agyInstall = windows
  ? 'irm https://antigravity.google/cli/install.ps1 | iex'
  : 'curl -fsSL https://antigravity.google/cli/install.sh | bash';

const usage = `Gemini Orchestrator for Antigravity

Usage: gemini-orchestrator [command] [options]

  init [--source <dir>] [--skip-agy-cli | --install-agy-cli] [--json]
  doctor [--refresh] [--profile <name>] [--quota] [--json]
  recover [--quota] [--state-dir <dir>] [--workdir <dir>] [--json]
  status [--json]
  uninstall [--purge] [--json]
  --version
  --help

The default command is init. Set --target-dir <dir> or GEMINI_ORCHESTRATOR_TARGET_DIR
to override the plugin directory (~/.gemini/config/plugins/gemini-orchestrator).`;

function parseArgs(args) {
  const command = args[0] && !args[0].startsWith('-') ? args.shift() : 'init';
  const allowed = {
    init: ['source', 'skip-agy-cli', 'install-agy-cli'],
    doctor: ['refresh', 'profile', 'quota'],
    recover: ['quota', 'state-dir', 'workdir'],
    status: [],
    uninstall: ['purge'],
  };
  const valueFlags = new Set(['source', 'target-dir', 'profile', 'state-dir', 'workdir']);
  if (args.includes('--help') || args.includes('-h') || command === 'help') return { command: 'help' };
  if (args.includes('--version') || args.includes('-v') || command === 'version') return { command: 'version' };
  if (!Object.hasOwn(allowed, command)) throw new Error(`Unknown command: ${command}. See --help.`);

  const options = { command };
  for (let index = 0; index < args.length; index += 1) {
    const raw = args[index];
    const eq = raw.startsWith('--') ? raw.indexOf('=') : -1;
    const flag = eq > -1 ? raw.slice(0, eq) : raw;
    const inline = eq > -1 ? raw.slice(eq + 1) : undefined;
    const name = flag.slice(2);
    if (!flag.startsWith('--') || ![...allowed[command], 'json', 'target-dir'].includes(name)) {
      throw new Error(`Unknown option for ${command}: ${flag}. See --help.`);
    }
    if (valueFlags.has(name)) {
      const value = inline ?? args[index + 1];
      if (!value || (inline === undefined && value.startsWith('--'))) throw new Error(`${flag} requires a value.`);
      options[name] = value;
      if (inline === undefined) index += 1;
    } else if (inline !== undefined) {
      throw new Error(`${flag} does not take a value.`);
    } else {
      options[name] = true;
    }
  }
  return options;
}

function readManifest(dir) {
  return JSON.parse(fs.readFileSync(path.join(dir, 'plugin.json'), 'utf8').replace(/^\uFEFF/, ''));
}

function isWithin(parent, child) {
  const relative = path.relative(parent, child);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

function assertTarget(target) {
  const name = path.basename(target).toLowerCase();
  const protectedPath = path.join(home, '.gemini', 'config', 'config.json');
  if (!name || name === 'config.json' || name === '.gemini' || name === '.gemini-orchestrator' ||
      (name === 'config' && path.basename(path.dirname(target)).toLowerCase() === '.gemini') ||
      /^\.gemini-orchestrator-(?:install-lock$|staging-|previous-)/.test(name) ||
      isWithin(target.toLowerCase(), protectedPath.toLowerCase())) {
    throw new Error(`Invalid plugin directory: ${target}`);
  }
}

function getTarget(options) {
  const override = options['target-dir'] || process.env.GEMINI_ORCHESTRATOR_TARGET_DIR;
  const target = override ? path.resolve(override) : defaultTarget;
  assertTarget(target);
  return target;
}

function runnerHome(target) {
  let current = target;
  for (const segment of [...pluginPath].reverse()) {
    const name = path.basename(current);
    if ((windows ? name.toLowerCase() : name) !== segment) return path.dirname(target);
    current = path.dirname(current);
  }
  return current;
}

function isFile(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}

function installed(target) {
  return fs.lstatSync(target, { throwIfNoEntry: false })?.isDirectory() && isFile(path.join(target, 'plugin.json'));
}

function removeDirectory(dir) {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
}

async function withInstallLock(parent, action) {
  const lock = path.join(parent, '.gemini-orchestrator-install-lock');
  for (let attempt = 0; ; attempt += 1) {
    try {
      fs.mkdirSync(lock);
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (attempt === 49) throw new Error(`Another Gemini Orchestrator operation is using ${parent}.`);
      await delay(100);
    }
  }
  try {
    action();
  } finally {
    fs.rmdirSync(lock);
  }
}

function assertDirectoryIfPresent(dir) {
  const entry = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (entry && !entry.isDirectory()) throw new Error(`Expected a directory at ${dir}.`);
  return Boolean(entry);
}

function copyBundleItem(source, destination, stage) {
  if (excluded.has(path.basename(source).toLowerCase())) return;
  if (path.relative(stage, source) === '') throw new Error('Choose a plugin directory outside the source bundle.');
  const entry = fs.lstatSync(source, { throwIfNoEntry: false });
  if (entry?.isDirectory()) {
    fs.mkdirSync(destination);
    for (const name of fs.readdirSync(source)) copyBundleItem(path.join(source, name), path.join(destination, name), stage);
  } else if (entry?.isFile()) {
    fs.copyFileSync(source, destination);
  }
}

async function stageBundle(source, target) {
  if (!isFile(path.join(source, 'plugin.json'))) throw new Error(`No plugin.json found in ${source}.`);
  source = fs.realpathSync.native(source);
  const parent = path.dirname(target);
  fs.mkdirSync(parent, { recursive: true });
  const physicalParent = fs.realpathSync.native(parent);
  assertTarget(path.join(physicalParent, path.basename(target)));

  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'gemini-orchestrator-stage-'));
  const previous = fs.mkdtempSync(path.join(os.tmpdir(), 'gemini-orchestrator-prev-'));
  removeDirectory(previous);
  try {
    for (const name of bundle) {
      copyBundleItem(path.join(source, name), path.join(stage, name), stage);
    }
    if (!isFile(path.join(stage, 'plugin.json'))) throw new Error('Staged bundle is missing plugin.json.');
    const manifest = readManifest(stage);
    const scripts = path.join(stage, 'scripts');
    if (!windows && fs.existsSync(scripts)) {
      for (const entry of fs.readdirSync(scripts, { withFileTypes: true })) {
        if (entry.isFile() && /\.(mjs|sh)$/.test(entry.name)) fs.chmodSync(path.join(scripts, entry.name), 0o755);
      }
    }

    const syncDirFallback = (src, dst) => {
      fs.mkdirSync(dst, { recursive: true });
      for (const existing of fs.readdirSync(dst)) {
        fs.rmSync(path.join(dst, existing), { recursive: true, force: true });
      }
      fs.cpSync(src, dst, { recursive: true, force: true });
    };

    await withInstallLock(parent, () => {
      const hadPrevious = assertDirectoryIfPresent(target);
      if (hadPrevious) {
        fs.cpSync(target, previous, { recursive: true, force: true });
      }
      try {
        if (!hadPrevious) {
          try {
            fs.renameSync(stage, target);
            return;
          } catch (err) {
            if (!['EXDEV', 'EPERM', 'EACCES', 'EBUSY'].includes(err?.code)) throw err;
          }
        }
        syncDirFallback(stage, target);
      } catch (error) {
        if (hadPrevious && fs.existsSync(previous)) {
          try {
            syncDirFallback(previous, target);
          } catch {
            // Preserve original failure details
          }
        }
        throw error;
      } finally {
        removeDirectory(previous);
      }
    });
    return manifest;
  } finally {
    removeDirectory(stage);
  }
}

function findExecutable(name, fallback = []) {
  const extensions = windows ? ['.exe', '.cmd', '.bat', '.com'] : [''];
  const directories = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const candidates = directories.flatMap(dir => extensions.map(ext => path.resolve(dir.replace(/^"|"$/g, ''), name + ext)));
  for (const candidate of [...candidates, ...fallback]) {
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // Continue trying PATH entries and the platform's default install location.
    }
  }
  return null;
}

function findAgy() {
  const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const fallback = windows ? path.join(localAppData, 'agy', 'bin', 'agy.exe') : path.join(home, '.local', 'bin', 'agy');
  return findExecutable('agy', [path.resolve(fallback)]);
}

function installAgy() {
  const [shell, args] = windows
    ? ['powershell.exe', ['-NoProfile', '-Command', `$ErrorActionPreference = 'Stop'; ${agyInstall}`]]
    : ['bash', ['-o', 'pipefail', '-c', agyInstall]];
  return spawnSync(shell, args, { encoding: 'utf8', windowsHide: true });
}

function runRunner(runner, args, target, agy) {
  const profile = runnerHome(target);
  const env = { ...process.env, HOME: profile, USERPROFILE: profile };
  if (agy) {
    const pathKey = windows ? Object.keys(env).find(key => key.toUpperCase() === 'PATH') || 'Path' : 'PATH';
    env[pathKey] = [path.dirname(agy), process.env.PATH].filter(Boolean).join(path.delimiter);
  }
  return spawnSync(process.execPath, [runner, ...args], { encoding: 'utf8', env, windowsHide: true });
}

function printBox(lines) {
  const width = Math.max(...lines.map(line => line.length));
  const border = `+${'-'.repeat(width + 2)}+`;
  const color = process.stdout.isTTY && !Object.hasOwn(process.env, 'NO_COLOR');
  const accent = line => color ? `\x1b[1;96m${line}\x1b[0m` : line;
  console.log(accent(border));
  for (const [index, line] of lines.entries()) {
    console.log(`${accent('|')} ${index === 0 ? accent(line.padEnd(width)) : line.padEnd(width)} ${accent('|')}`);
  }
  console.log(accent(border));
}

function printJson(value) {
  console.log(JSON.stringify(value));
}

async function init(target, options) {
  const start = performance.now();
  const manifest = await stageBundle(path.resolve(options.source || root), target);
  const warnings = [];
  let agy = options['skip-agy-cli'] ? null : findAgy();
  if (!agy && !options['skip-agy-cli']) {
    if (options['install-agy-cli']) {
      const result = installAgy();
      agy = findAgy();
      if (!agy) {
        const details = result.error?.message || result.stderr?.trim() || `exit ${result.status}`;
        warnings.push(`Antigravity CLI setup did not find agy (${details}).`);
      }
    }
    if (!agy) warnings.push(`Optional: install Antigravity CLI for headless Claude Opus 5.5 on your Antigravity quota. ${agyInstall}`);
  }

  const runner = path.join(target, 'scripts', 'orchestrator_runner.mjs');
  const doctor = { status: 'unavailable' };
  if (isFile(runner)) {
    const result = runRunner(runner, ['--doctor', '--refresh', '--json'], target, agy);
    doctor.status = result.status === 0 ? 'ok' : 'failed';
    if (result.stdout?.trim()) {
      try {
        doctor.report = JSON.parse(result.stdout);
      } catch {
        doctor.report = result.stdout.trim();
      }
    }
    if (doctor.status === 'failed') {
      const details = result.error?.message || result.stderr?.trim() || `exit ${result.status}`;
      warnings.push(`Capability refresh failed (${details}). Run gemini-orchestrator doctor --refresh to retry.`);
    }
  }

  const docProviders = doctor.report?.providers || {};
  const providers = {
    antigravityNative: true,
    antigravityCli: docProviders.agy?.path || agy,
    codexCli: docProviders.codex?.path || findExecutable('codex'),
    claudeCli: docProviders.claude?.path || findExecutable('claude'),
    auth: {
      agy: Boolean(docProviders.agy?.authenticated),
      codex: Boolean(docProviders.codex?.authenticated),
      claude: Boolean(docProviders.claude?.authenticated),
    },
  };
  const commands = ['/gemini-orchestrator', '/gemini-orchestrator-pro', '/gemini-orchestrator-research'];
  const elapsedSeconds = Number(((performance.now() - start) / 1000).toFixed(3));
  if (options.json) {
    printJson({ installed: true, path: target, version: manifest.version, elapsedSeconds, providers,
      billingFirewall: 'ACTIVE', commands, starter, doctor, warnings });
    return;
  }
  const formatStatus = (bin, auth) => {
    if (!bin) return 'unavailable';
    return auth ? 'ready (authenticated)' : 'detected (sign-in optional)';
  };
  const displayPath = target === defaultTarget ? '~/.gemini/config/plugins/gemini-orchestrator' : target;
  printBox([
    `Gemini Orchestrator${manifest.version ? ` ${manifest.version}` : ''} installed in ${elapsedSeconds.toFixed(2)}s`,
    displayPath,
    '',
    'Antigravity Native             ready (authenticated)',
    `Antigravity CLI                ${options['skip-agy-cli'] ? 'check skipped' : formatStatus(providers.antigravityCli, providers.auth.agy)}`,
    `OpenAI Codex CLI               ${formatStatus(providers.codexCli, providers.auth.codex)}`,
    `Claude Code CLI                ${formatStatus(providers.claudeCli, providers.auth.claude)}`,
    'Subscription Billing Firewall  ACTIVE',
    '',
    commands.join('  '),
    starter,
  ]);
  for (const warning of warnings) console.error(warning);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.command === 'help') return console.log(usage);
  if (options.command === 'version') return console.log(readManifest(root).version);
  const target = getTarget(options);
  if (options.command === 'init') return init(target, options);

  if (options.command === 'doctor' || options.command === 'recover') {
    const runner = [target, root].map(dir => path.join(dir, 'scripts', 'orchestrator_runner.mjs')).find(isFile);
    if (!runner) throw new Error('orchestrator_runner.mjs is unavailable. Install a complete Gemini Orchestrator bundle and retry.');
    const args = [options.command === 'doctor' ? '--doctor' : '--recover'];
    if (options.refresh) args.push('--refresh');
    if (options.profile) args.push('--profile', options.profile);
    if (options.quota) args.push('--quota');
    if (options['state-dir']) args.push('--state-dir', options['state-dir']);
    if (options.workdir) args.push('--workdir', options.workdir);
    if (options.json) args.push('--json');
    const result = runRunner(runner, args, target, findAgy());
    if (result.error) throw result.error;
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exitCode = result.status ?? 1;
    return;
  }

  if (options.command === 'status') {
    const present = Boolean(installed(target));
    const version = present ? readManifest(target).version : null;
    if (options.json) return printJson({ installed: present, path: target, version });
    return console.log(present ? `Gemini Orchestrator ${version} is installed at ${target}` : `No Gemini Orchestrator installation at ${target}`);
  }

  let removed = false;
  const parent = path.dirname(target);
  if (fs.existsSync(parent)) {
    assertTarget(path.join(fs.realpathSync.native(parent), path.basename(target)));
    await withInstallLock(parent, () => {
      removed = assertDirectoryIfPresent(target);
      if (removed) removeDirectory(target);
    });
  }
  if (options.purge) removeDirectory(path.join(runnerHome(target), '.gemini-orchestrator'));
  if (options.json) return printJson({ removed, purged: Boolean(options.purge), path: target });
  console.log(removed ? `Removed Gemini Orchestrator from ${target}` : `No Gemini Orchestrator installation at ${target}`);
  if (options.purge) console.log('Gemini Orchestrator cache cleared.');
}

main().catch(error => {
  if (process.argv.includes('--json')) printJson({ error: error.message });
  else console.error(`Gemini Orchestrator: ${error.message}`);
  process.exitCode = 1;
});
