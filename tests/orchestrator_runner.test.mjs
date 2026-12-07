import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { execute, classify, parseResetInfo } from '../scripts/orchestrator_runner.mjs';

const exec = promisify(execFile);
const runner = fileURLToPath(new URL('../scripts/orchestrator_runner.mjs', import.meta.url));
const keys = ['OPENAI_API_KEY', 'CODEX_API_KEY', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN',
  'CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX', 'CLAUDE_CODE_USE_FOUNDRY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY'];
const sentinels = Object.fromEntries(keys.map(k => [k, 'test-' + k]));
const readJSON = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const utf8Prompt = 'Café naïve π≈3.14159 🐋 & "|<> %PATH% $HOME \nLine 2 — Zürich / 東京 ! ^ ; $(echo never)';

// A real child process implements each provider's distinct wire format. Record
// argv and stdin separately, so passing a prompt on the command line cannot pass.
const shim = String.raw`
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const a = process.argv.slice(2), e = process.env;
const p = path.basename(process.argv[1], '.mjs');
const value = key => a[a.indexOf(key) + 1];
const model = value('--model');
const emit = obj => console.log(JSON.stringify(obj));
let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
if (p === 'agy' && a.includes('stream-json') && input.trim().startsWith('{')) input = JSON.parse(input.trim()).message.content;
const event = { p, a, input, model, cwd: process.cwd(), keys: {}, home: e.CODEX_HOME, config: e.CLAUDE_CONFIG_DIR };
for (const k of JSON.parse(e.SHIM_KEYS)) if (e[k] !== undefined) event.keys[k] = e[k];
fs.appendFileSync(e.SHIM_LOG, JSON.stringify(event) + '\n');
if (a[0] === 'models') console.log('gemini-4-carbon-high\nclaude-opus-5-5-medium');
else if (a[0] === 'login') console.error('Logged in using ChatGPT');
else if (a[0] === 'auth') emit({loggedIn: e.SHIM_CASE !== 'signed-out'});
else if (a[0] === 'usage') emit({status: 'SUCCESS', command: {name: 'usage', data: {groups: [
  {name: 'Gemini Models', buckets: [{id: 'gemini-5h', name: 'Five Hour', window: '5h', remaining_fraction: 0.85, reset_time: '2099-01-01T01:00:00Z'}]},
  {name: 'Claude and GPT models', buckets: [{id: '3p-5h', name: 'Five Hour', window: '5h', remaining_fraction: 0, reset_time: '2099-01-01T02:00:00Z'}]}
]}}});
else if ((e.SHIM_CASE === 'agy-3p-quota' || e.SHIM_3P_QUOTA === '1') && p === 'agy' && model.startsWith('claude-')) {
  fs.writeFileSync(path.join(process.cwd(), 'hub.css'), '/* partial 120KB draft */\n.hub { display: grid; }\n');
  emit({conversation_id: 'opus-partial-conv', status: 'ERROR', error: 'Third-party quota reached. Please switch to Gemini models or upgrade your subscription to increase your limits. Resets in 1h50m46s. (code 429)'});
  process.exitCode = 1;
} else if (e.SHIM_CASE === 'partial-timeout' && !a.includes('resume')) {
  emit({type: 'thread.started', thread_id: 'streamed-before-timeout'});
  fs.writeFileSync(path.join(process.cwd(), 'arena.ts'), 'export const partialArena = true;\n');
  setInterval(() => {}, 10000);
} else if (e.SHIM_CASE === 'quota' && model === 'gpt-6.2-astra') {
  emit({type: 'thread.started', thread_id: 'attempt-thread'});
  emit({type: 'turn.failed', error: {code: 'usage_limit_reached', message: 'weekly limit exhausted'}});
  process.exitCode = 1;
} else if (e.SHIM_CASE === 'model-error' && model.startsWith('claude-')) {
  emit({conversation_id: 'unsent', status: 'ERROR', error: 'model_not_found', response: ''});
} else if (e.SHIM_CASE === 'burst' && !fs.existsSync(e.SHIM_LOG + '.once')) {
  fs.writeFileSync(e.SHIM_LOG + '.once', '');
  console.error('HTTP 429: too many concurrent requests');
  process.exitCode = 1;
} else if (e.SHIM_CASE === 'overflow') {
  emit({type: 'error', message: 'context_length_exceeded'});
} else if (e.SHIM_CASE === 'tree') {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 10000)'], {stdio: 'ignore', windowsHide: true});
  fs.writeFileSync(e.SHIM_LOG + '.tree', JSON.stringify([process.pid, child.pid]));
  setInterval(() => {}, 10000);
} else {
  const resume = {codex: 'resume', agy: '--conversation', claude: '--resume'}[p];
  const id = a.includes(resume) ? value(resume) : p + '-session';
  const usage = {input_tokens: 11, output_tokens: 7};
  if (p === 'codex') {
    emit({type: 'thread.started', thread_id: id});
    emit({type: 'item.completed', item: {type: 'agent_message', text: input}});
    emit({type: 'turn.completed', usage});
  } else if (p === 'agy') console.log(JSON.stringify({conversation_id: id, status: 'SUCCESS', response: input, usage}, null, 2));
  else emit({type: 'result', subtype: 'success', session_id: id, result: input, usage});
}
`;

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'orchestrator test-')));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 40 }));
  const env = { ...process.env, ...sentinels, HOME: root, USERPROFILE: root, CODEX_HOME: path.join(root, '.codex'),
    CLAUDE_CONFIG_DIR: path.join(root, '.claude'), GIT_CONFIG_GLOBAL: path.join(root, '.gitconfig'), GIT_CONFIG_NOSYSTEM: '1',
    SHIM_LOG: path.join(root, 'calls.jsonl'), SHIM_KEYS: JSON.stringify(keys) };
  for (const p of ['codex', 'agy', 'claude']) {
    const file = path.join(root, p + '.mjs');
    await fs.writeFile(file, shim);
    env['GEMINI_ORCHESTRATOR_' + p.toUpperCase() + '_BIN'] = file;
  }
  const paths = ['--workdir', root, '--state-dir', path.join(root, 'state')];
  const args = ['--worker-id', 'w', '--mode', 'gemini-orchestrator', '--role', 'main', ...paths];
  const run = (...more) => execute([...args, ...more], { env });
  const log = async () => (await fs.readFile(env.SHIM_LOG, 'utf8')).trim().split('\n').map(s => JSON.parse(s));
  return { root, env, args, paths, run, log };
}
function succeeded(r) {
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.exit_code, 0);
  assert.equal(r.status, 'COMPLETED');
  return r;
}

test('orchestrator runner', { concurrency: true }, async t => {
  await Promise.all([
    t.test('doctor probes, firewall, binary/auth TTL, live models and cache latency', async t => {
      const f = await fixture(t);
      await fs.mkdir(f.env.CODEX_HOME);
      const modelCache = path.join(f.env.CODEX_HOME, 'models_cache.json');
      await fs.writeFile(modelCache, JSON.stringify({models: [{slug: 'gpt-6.2-sol'}]}));
      const d = await execute(['--doctor', '--refresh', '--json'], { env: f.env });
      assert.equal(d.antigravity_native, true);
      assert.equal(d.subscription_firewall, 'active');
      assert.deepEqual(d.ambient_api_keys_detected, {openai: true, anthropic: true, gemini: true});
      for (const [p, status] of Object.entries(d.providers)) {
        assert.equal(status.authenticated, true, p);
        assert.equal(status.path, f.env['GEMINI_ORCHESTRATOR_' + p.toUpperCase() + '_BIN']);
      }
      const cache = path.join(f.root, '.gemini-orchestrator', 'capabilities.json');
      assert.deepEqual(await readJSON(cache), d);
      const first = await f.log();
      assert.equal(first.length, 3);
      assert.ok(first.every(call => !Object.keys(call.keys).length));
      const start = performance.now();
      assert.deepEqual(await execute(['--doctor'], {env: f.env}), d);
      assert.ok(performance.now() - start < 500, 'cached probe took 500ms or more');
      assert.equal((await f.log()).length, 3);
      d.providers.codex.auth_checked_at -= 301000;
      await fs.writeFile(cache, JSON.stringify(d));
      await execute(['--doctor'], {env: f.env});
      assert.deepEqual((await f.log()).slice(3).map(c => c.p), ['codex']);
      await fs.writeFile(modelCache, JSON.stringify({models: [{slug: 'gpt-6.2-astra'}]}));
      const list = await execute(['--list-models'], {env: f.env});
      assert.deepEqual(Object.keys(list.aliases), ['astra','sol','carbon','neon','hydrogen','opus','sonnet']);
      assert.deepEqual(list.mode_pools['gemini-orchestrator-pro'], ['carbon','astra']);
      for (const slug of ['gemini-4-carbon-high', 'claude-opus-5-5-medium', 'gpt-6.2-sol', 'gpt-6.2-astra']) assert.ok(list.live_models.includes(slug));
    }),
    t.test('CLI strips all billing keys by default and preserves them only in an isolated API home', async t => {
      const f = await fixture(t);
      const cli = async (...args) => {
        const {stdout, stderr} = await exec(process.execPath, [runner, ...f.args, '--model', 'astra', ...args], {env: f.env});
        assert.equal(stderr, '');
        return succeeded(JSON.parse(stdout));
      };
      await cli('--profile', 'work');
      await cli('--allow-api');
      succeeded(await f.run('--model', 'astra', '--allow-api', '--profile', 'work'));
      const [sub, api, named] = await f.log();
      assert.deepEqual(sub.keys, {});
      assert.deepEqual(api.keys, sentinels);
      assert.deepEqual(named.keys, sentinels);
      assert.equal(sub.home, path.join(f.root, '.gemini-orchestrator', 'profiles', 'codex-work'));
      assert.equal(api.home, path.join(f.root, '.gemini-orchestrator', 'profiles', 'codex-api'));
      assert.notEqual(named.home, sub.home);
      assert.equal((await f.run('--model','astra','--profile','../escape')).status, 'INVALID_ARGUMENT');
    }),
    t.test('a fresh named API profile owns its requested path and keeps later subscription credentials separate', async t => {
      const f = await fixture(t);
      succeeded(await f.run('--model', 'astra', '--allow-api', '--profile', 'paid'));
      succeeded(await f.run('--model', 'astra', '--profile', 'paid'));
      const [api, subscription] = await f.log();
      assert.equal(api.home, path.join(f.root, '.gemini-orchestrator', 'profiles', 'codex-paid'));
      assert.notEqual(subscription.home, api.home);
      assert.deepEqual(subscription.keys, {});
      f.env.CODEX_HOME = api.home;
      assert.equal((await f.run('--model', 'sol')).status, 'INVALID_ARGUMENT');
      assert.equal((await f.log()).length, 2);
    }),
    t.test('binary cache takes precedence over a changed PATH until expiry or a new override', async t => {
      const f = await fixture(t);
      delete f.env.GEMINI_ORCHESTRATOR_CODEX_BIN;
      const win = process.platform === 'win32';
      const dirs = [path.join(f.root, 'first'), path.join(f.root, 'second')];
      const files = dirs.map(d => path.join(d, win ? 'codex.cmd' : 'codex'));
      for (const [i, dir] of dirs.entries()) {
        await fs.mkdir(dir);
        await fs.writeFile(files[i], win ? '@echo Logged in with fixture\r\n' : '#!/bin/sh\necho Logged in with fixture\n', {mode: 0o755});
      }
      f.env.PATH = dirs[0];
      const doctor = () => execute(['--doctor'], {env: f.env});
      const first = await doctor();
      assert.equal(first.providers.codex.path, files[0]);
      assert.equal(first.providers.codex.authenticated, true);
      f.env.PATH = dirs[1];
      assert.equal((await doctor()).providers.codex.path, files[0]);
      first.providers.codex.binary_checked_at -= 24 * 3600000 + 1;
      await fs.writeFile(path.join(f.root, '.gemini-orchestrator', 'capabilities.json'), JSON.stringify(first));
      assert.equal((await doctor()).providers.codex.path, files[1]);
      f.env.GEMINI_ORCHESTRATOR_CODEX_BIN = path.join(f.root, 'codex.mjs');
      assert.equal((await doctor()).providers.codex.path, f.env.GEMINI_ORCHESTRATOR_CODEX_BIN);
    }),
    ...(process.platform === 'win32' ? [
      t.test('Windows GUI discovery prefers the direct npm entry and highest installed Claude release', async t => {
        const f = await fixture(t);
        delete f.env.GEMINI_ORCHESTRATOR_CODEX_BIN;
        delete f.env.GEMINI_ORCHESTRATOR_CLAUDE_BIN;
        f.env.PATH = '';
        f.env.APPDATA = f.root;
        const npm = path.join(f.root, 'npm');
        const entry = path.join(npm, 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
        await fs.mkdir(path.dirname(entry), {recursive: true});
        await fs.writeFile(entry, 'console.error("Logged in with direct node entry")');
        await fs.writeFile(path.join(npm, 'codex.cmd'), '@exit /b 10');
        const releases = path.join(f.root, 'Claude', 'claude-code');
        for (const version of ['2.9.99', '2.10.0-beta.2', '2.10.0']) {
          const dir = path.join(releases, version, 'build');
          await fs.mkdir(dir, {recursive: true});
          // Discovery only: the fixture intentionally contains no executable code.
          await fs.writeFile(path.join(dir, 'claude.exe'), '');
        }
        const d = await execute(['--doctor', '--refresh'], {env: f.env});
        assert.equal(d.providers.codex.path, entry);
        assert.equal(d.providers.codex.authenticated, true);
        assert.equal(d.providers.claude.path, path.join(releases, '2.10.0', 'build', 'claude.exe'));
      }),
      t.test('Windows batch shim receives literal UTF-8 stdin and separate model arguments', async t => {
        const f = await fixture(t);
        const entry = path.join(f.root, 'mock codex.cmd');
        await fs.writeFile(entry, '@echo off\r\n"' + process.execPath + '" "%~dp0codex.mjs" %*\r\n');
        f.env.GEMINI_ORCHESTRATOR_CODEX_BIN = entry;
        succeeded(await f.run('--model', 'astra', '--prompt', utf8Prompt));
        const [call] = await f.log();
        assert.equal(call.model, 'gpt-6.2-astra');
        assert.ok(call.input.endsWith(utf8Prompt));
        assert.ok(!call.a.includes(utf8Prompt));
      }),
    ] : []),
    t.test('strict Claude policy, explicit exception and balanced visual routing', async t => {
      const f = await fixture(t);
      const call = (mode, model, ...more) => execute(['--mode', mode, '--role', 'visual', '--worker-id', 'v', '--model', model, ...f.paths, ...more], {env: f.env});
      for (const mode of ['gemini-orchestrator-pro', 'gemini-orchestrator-research']) {
        for (const model of ['opus','sonnet','sol','neon']) {
          const r = await call(mode, model);
          assert.equal(r.status, 'MODE_POLICY');
          assert.match(r.errors[0].message, /restricts workers to Carbon \+ Astra/);
        }
      }
      for (const r of [await call('gemini-orchestrator-pro','opus','--allow-claude-in-pro'), await call('gemini-orchestrator','opus')]) {
        succeeded(r);
        assert.equal(r.model,'claude-opus-5-5-medium');
        assert.equal(r.provider,'agy');
        assert.match(r.last_message,/typography.*spacing.*hierarchy.*zero-overflow/);
      }
      assert.equal((await f.log()).length, 2);
    }),
    t.test('quota switches Astra to Sol once in balanced mode and checkpoints the original strict session', async t => {
      const f = await fixture(t);
      f.env.SHIM_CASE = 'quota';
      const balanced = succeeded(await f.run('--model','astra'));
      assert.equal(balanced.requested_model,'astra');
      assert.equal(balanced.effective_model,'gpt-6.2-sol');
      assert.equal(balanced.effective_provider,'codex');
      assert.equal(balanced.effort,'xhigh');
      assert.match(balanced.fallback_notice,/QUOTA_EXHAUSTED.*sol/);
      const spec = path.join(f.root,'spec.txt');
      await fs.writeFile(spec, utf8Prompt);
      const strict = await execute(['--worker-id','strict','--role','moonshot','--model','astra-6.2','--mode','gemini-orchestrator-pro',
        '--resume','previous','--spec-file',spec,'--prompt','continue here',...f.paths], {env: f.env});
      assert.equal(strict.ok,false);
      assert.equal(strict.status,'CHECKPOINT_REQUIRED');
      assert.equal(strict.effort,'max');
      assert.deepEqual(strict.recovery_options,['fallback_explicit','schedule_wake_on_reset','switch_profile_or_api']);
      const cp = await readJSON(path.join(f.root,'state','checkpoints','strict.json'));
      assert.equal(cp.spec,utf8Prompt);
      assert.equal(cp.workdir,f.root);
      assert.equal(cp.classification,'QUOTA_EXHAUSTED');
      assert.equal(cp.session_id,'previous');
      assert.deepEqual((await f.log()).map(c => c.model),['gpt-6.2-astra','gpt-6.2-sol','gpt-6.2-astra']);
      const next = succeeded(await execute(['--worker-id','w','--continue',...f.paths], {env: f.env}));
      assert.equal(next.model, balanced.model);
      assert.equal(next.fallback_notice, balanced.fallback_notice);
    }),
    t.test('strict continuation checkpoints the saved specification after its source is gone', async t => {
      const f = await fixture(t);
      const spec = path.join(f.root, 'original.txt');
      await fs.writeFile(spec, utf8Prompt);
      const first = succeeded(await execute(['--worker-id', 'saved', '--role', 'main', '--model', 'astra',
        '--mode', 'gemini-orchestrator-research', '--spec-file', spec, ...f.paths], {env: f.env}));
      await fs.unlink(spec);
      f.env.SHIM_CASE = 'quota';
      const next = await execute(['--worker-id', 'saved', '--continue', '--prompt', 'Next turn', ...f.paths], {env: f.env});
      assert.equal(next.status, 'CHECKPOINT_REQUIRED');
      const cp = await readJSON(next.artifacts.checkpoint);
      assert.equal(cp.spec, utf8Prompt);
      assert.equal(cp.spec_file, spec);
      assert.equal(cp.session_id, first.session_id);
      assert.equal(cp.turn, 2);
      assert.equal((await readJSON(first.artifacts.worker)).turn_count, 1);
    }),
    t.test('burst 429 on stderr retries the original model after backoff', async t => {
      const f = await fixture(t);
      f.env.SHIM_CASE = 'burst';
      const r = succeeded(await f.run('--model','astra'));
      assert.ok(r.duration_sec >= 1.5);
      assert.equal(r.fallback_notice,null);
      assert.deepEqual((await f.log()).map(c => c.model), ['gpt-6.2-astra','gpt-6.2-astra']);
    }),
    ...[['codex','sol','resume'],['agy','neon','--conversation'],['claude','opus','--resume']].map(([p, model, flag]) =>
      t.test(p + ' resumes UTF-8/spec input and preserves saved worker state', async t => {
        const f = await fixture(t);
        const spec = path.join(f.root, 'brief.txt');
        await fs.writeFile(spec, 'Spec α/β');
        const r = succeeded(await f.run('--model',model,'--provider',p,'--profile','one','--effort','light','--sandbox','read-only','--spec-file',spec,'--prompt',utf8Prompt));
        assert.equal(r.session_id,p + '-session');
        assert.equal(r.effort,'low');
        assert.ok(r.last_message.endsWith('Spec α/β\n\n' + utf8Prompt));
        assert.deepEqual(r.usage,{input_tokens:11,output_tokens:7});
        const answer = 'A model may discuss 429, quota exceeded, and 401 without failing.';
        const second = succeeded(await execute(['--worker-id','w','--continue','--prompt',answer,...f.paths],{env:f.env}));
        assert.equal(second.session_id,r.session_id);
        assert.equal(second.turn,2);
        assert.equal(second.effort,'low');
        assert.equal(second.model,r.model);
        const state = await readJSON(second.artifacts.worker);
        assert.equal(state.turn_count,2);
        assert.equal(state.provider,p);
        const calls = (await f.log()).filter(c => !['auth','login','models'].includes(c.a[0]));
        assert.equal(calls.length,2);
        assert.equal(calls[1].a[calls[1].a.indexOf(flag)+1],r.session_id);
        assert.ok(!calls[0].a.includes(utf8Prompt));
        assert.equal(calls[0].input,r.last_message);
        assert.ok(calls[1].input.endsWith(answer));
        if (p === 'codex') assert.ok(calls[0].a.includes('--skip-git-repo-check'));
        if (p === 'agy') assert.ok(calls[0].a.includes('plan') && calls[0].a.includes('--disable-slash-commands'));
        if (p === 'claude') assert.equal(calls[0].config,path.join(f.root,'.gemini-orchestrator','profiles','claude-one'));
      })),
    t.test('six concurrent isolated Git workers retain distinct checkouts and share the requested base', async t => {
      const f = await fixture(t);
      const git = (...args) => exec('git',args,{cwd:f.root,env:f.env});
      await git('init','-q');
      await git('-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm','initial','--allow-empty');
      const head = (await git('rev-parse','HEAD')).stdout.trim();
      const result = await Promise.all(Array.from({length:6},(_,i) => execute([
        '--worker-id','git-'+i,'--role','main','--mode','gemini-orchestrator','--model','carbon',
        '--isolate-worktree','--base-ref',head,...f.paths], {env:f.env})));
      assert.equal(new Set(result.map(r => r.worktree)).size,6);
      const list = (await git('worktree','list','--porcelain')).stdout;
      for (const r of result) {
        succeeded(r);
        assert.deepEqual(r.git,{in_repo:true,head});
        assert.equal(r.workdir,r.worktree);
        assert.ok(list.includes('branch refs/heads/orchestrator/'+r.worker_id));
        assert.deepEqual(r.errors,[]);
      }
      const calls = await f.log();
      assert.deepEqual(calls.map(c=>c.cwd).sort(),result.map(r=>r.workdir).sort());
      const repeat = succeeded(await execute(['--worker-id', 'git-0', '--role', 'main', '--mode', 'gemini-orchestrator',
        '--model', 'carbon', '--isolate-worktree', ...f.paths], {env: f.env}));
      assert.equal(repeat.worktree, result[0].worktree);
    }),
    t.test('Opus spills over to authenticated Claude, and max prefers Claude then agy when signed out', async t => {
      const f = await fixture(t);
      f.env.SHIM_CASE = 'model-error';
      const spill = succeeded(await f.run('--model','opus-5.5','--effort','high'));
      assert.equal(spill.effective_provider,'claude');
      assert.match(spill.fallback_notice,/MODEL_UNAVAILABLE/);
      succeeded(await f.run('--model','opus','--effort','max'));
      f.env.SHIM_CASE = 'signed-out';
      const max = succeeded(await f.run('--model','opus','--effort','max'));
      assert.equal(max.model,'claude-opus-5-5-max');
      const calls = await f.log();
      assert.deepEqual(calls.map(c=>c.p), ['agy','claude','claude','claude','claude','claude','agy']);
      assert.equal(calls[4].a[calls[4].a.indexOf('--effort')+1],'max');
    }),
    t.test('context failure, unavailable siblings, explicit shell evaluation and ephemeral runs', async t => {
      const f = await fixture(t);
      f.env.SHIM_CASE = 'overflow';
      assert.equal((await f.run('--model','astra')).status,'CONTEXT_OVERFLOW');
      assert.equal((await f.log()).length,1);
      f.env.SHIM_CASE = '';
      f.env.GEMINI_ORCHESTRATOR_CODEX_BIN = path.join(f.root,'missing');
      const r = succeeded(await f.run('--model','astra','--ephemeral','--max-message-chars','4','--eval-cmd','echo first && echo second'));
      assert.equal(r.effective_model,'gemini-4-carbon-high');
      assert.equal(r.last_message,'[WOR');
      assert.equal(r.eval_result.exit_code,0);
      assert.match(r.eval_result.stdout,/first[\s\S]*second/);
      assert.equal(r.eval_result.stderr,'');
      await assert.rejects(fs.stat(path.join(f.root,'state','workers','w.json')), {code:'ENOENT'});
      const failed = await f.run('--model','hydrogen','--effort','max','--eval-cmd','exit 7');
      assert.equal(failed.model,'gemini-4-hydrogen-xhigh');
      assert.equal(failed.status,'EVAL_FAILED');
      assert.equal(failed.eval_result.exit_code,7);
      assert.equal((await readJSON(failed.artifacts.worker)).session_id,'agy-session');
    }),
    t.test('timeout kills provider and descendant', async t => {
      const f = await fixture(t);
      f.env.SHIM_CASE = 'tree';
      const r = await f.run('--model','carbon','--timeout-sec','1.5');
      assert.equal(r.status,'TIMEOUT');
      assert.equal(r.exit_code,124);
      for (const pid of await readJSON(f.env.SHIM_LOG+'.tree')) {
        // A killed child can briefly be a zombie awaiting reaping on Linux.
        if (process.platform === 'linux' && await fs.readFile('/proc/'+pid+'/stat','utf8').then(s=>s.includes(') Z '),()=>false)) continue;
        assert.throws(()=>process.kill(pid,0), {code:'ESRCH'});
      }
    }),
    t.test('Carbon and Neon workers resolve explicit effort tiers and fail over cleanly in balanced mode', async t => {
      const f = await fixture(t);
      const neonExplore = succeeded(await execute(['--worker-id', 'n1', '--role', 'explorer', '--mode', 'gemini-orchestrator', '--model', 'neon', ...f.paths], {env: f.env}));
      assert.equal(neonExplore.model, 'gemini-4-neon-low');
      assert.equal(neonExplore.effort, 'low');
      const carbonMed = succeeded(await execute(['--worker-id', 'c1', '--role', 'reviewer', '--mode', 'gemini-orchestrator', '--model', 'carbon', '--effort', 'medium', ...f.paths], {env: f.env}));
      assert.equal(carbonMed.model, 'gemini-4-carbon-medium');
      assert.equal(carbonMed.effort, 'medium');
      f.env.GEMINI_ORCHESTRATOR_AGY_BIN = path.join(f.root, 'missing-agy');
      const carbonFallback = succeeded(await execute(['--worker-id', 'c2', '--role', 'main', '--mode', 'gemini-orchestrator', '--model', 'carbon', ...f.paths], {env: f.env}));
      assert.equal(carbonFallback.effective_provider, 'codex');
      assert.equal(carbonFallback.effective_model, 'gpt-6.2-sol');
      assert.match(carbonFallback.fallback_notice, /UNAVAILABLE.*sol/);
    }),
    t.test('agy third-party quota reached parses reset window and baton-touches partial files cleanly', async t => {
      const f = await fixture(t);
      const work = path.join(f.root, 'game');
      await fs.mkdir(work);
      f.env.SHIM_CASE = 'signed-out'; // claude CLI signed out, so agy Opus spills over to agy Carbon
      f.env.SHIM_3P_QUOTA = '1';
      const r = succeeded(await execute(['--worker-id', 'opus-ui', '--mode', 'gemini-orchestrator', '--role', 'visual', '--model', 'opus',
        '--workdir', work, '--state-dir', path.join(f.root, 'state'), '--prompt', 'Build game UI'], { env: f.env }));
      assert.equal(r.effective_model, 'gemini-4-carbon-high');
      assert.equal(r.quota_reset.reset_in_sec, 6646);
      assert.equal(r.partial_work.has_changes, true);
      assert.deepEqual(r.partial_work.changed_files, ['hub.css']);
      assert.match(r.fallback_notice, /QUOTA_EXHAUSTED[\s\S]*Salvaged 1 file\(s\) via baton-touch/);
      assert.match(r.last_message, /\[SALVAGE BATON-TOUCH BRIEF\][\s\S]*hub\.css/);
      const quota = await execute(['--quota'], { env: f.env });
      assert.equal(quota.ok, true);
      assert.equal(quota.groups[1].buckets[0].remaining_pct, 0);
    }),
    t.test('timeout and hard-stopped workers preserve streamed session_id, reclaim dead locks, and resume via --recover and --continue', async t => {
      const f = await fixture(t);
      const work = path.join(f.root, 'proj');
      const state = path.join(f.root, 'state');
      await fs.mkdir(work);
      await execute(['--doctor', '--refresh'], { env: f.env });
      f.env.SHIM_CASE = 'partial-timeout';
      const timedOut = await execute(['--worker-id', 'arena', '--mode', 'gemini-orchestrator', '--role', 'main', '--model', 'sol',
        '--workdir', work, '--state-dir', state, '--timeout-sec', '2.0', '--prompt', 'Write arena'], { env: f.env });
      assert.equal(timedOut.status, 'TIMEOUT');
      assert.equal(timedOut.session_id, 'streamed-before-timeout');
      assert.deepEqual(timedOut.partial_work.changed_files, ['arena.ts']);
      // Simulate a hard-stopped worker (TerminateProcess left RUNNING status + dead PID .lock + partial file):
      const killedFile = path.join(state, 'workers', 'hud.json');
      await fs.writeFile(path.join(work, 'hud.css'), '.hud { inset: 0; }\n');
      await fs.writeFile(killedFile, JSON.stringify({
        worker_id: 'hud', status: 'RUNNING', last_status: 'RUNNING', pid: 99999999,
        mode: 'gemini-orchestrator', role: 'visual', requested_model: 'carbon', provider: 'agy', model: 'gemini-4-carbon-high',
        effort: 'high', session_id: 'saved-agy-conv', turn_count: 0, workdir: work, spec: 'Design HUD',
        baseline_files: { 'arena.ts': (await fs.stat(path.join(work, 'arena.ts'))).size + ':' + Math.round((await fs.stat(path.join(work, 'arena.ts'))).mtimeMs) },
      }));
      await fs.writeFile(killedFile + '.lock', '99999999');
      const rec = await execute(['--recover', '--workdir', work, '--state-dir', state], { env: f.env });
      assert.equal(rec.ok, true);
      assert.equal(rec.running.length, 0);
      assert.equal(rec.resumable.length, 2);
      await assert.rejects(fs.stat(killedFile + '.lock'), { code: 'ENOENT' });
      const hudRec = rec.resumable.find(x => x.worker_id === 'hud');
      assert.equal(hudRec.status, 'INTERRUPTED');
      assert.deepEqual(hudRec.partial_work.changed_files, ['hud.css']);
      f.env.SHIM_CASE = '';
      const resumedArena = succeeded(await execute(['--worker-id', 'arena', '--continue', '--workdir', work, '--state-dir', state, '--prompt', 'Continue'], { env: f.env }));
      assert.equal(resumedArena.session_id, 'streamed-before-timeout');
      assert.match(resumedArena.last_message, /\[SALVAGE RESUME BRIEF\][\s\S]*arena\.ts/);
      const resumedHud = succeeded(await execute(['--worker-id', 'hud', '--continue', '--workdir', work, '--state-dir', state, '--prompt', 'Continue'], { env: f.env }));
      assert.equal(resumedHud.session_id, 'saved-agy-conv');
      assert.match(resumedHud.last_message, /\[SALVAGE RESUME BRIEF\][\s\S]*hud\.css/);
    }),
    t.test('error classifier distinguishes context, auth, burst and reset windows', () => {
      for (const [text,expected] of [
        ['token expired','AUTH_MISSING'],['HTTP 401','AUTH_MISSING'],['HTTP 429','THROTTLED'],
        ['rate_limit exceeded in the 5-hour window','QUOTA_EXHAUSTED'],
        ['weekly usage limit reached','QUOTA_EXHAUSTED'],['quota exceeded','QUOTA_EXHAUSTED'],
        ['Third-party quota reached. Resets in 1h50m46s. (code 429)','QUOTA_EXHAUSTED'],
        ['You have hit your 5-hour limit, it will refresh in 1 hour, 36 minutes.','QUOTA_EXHAUSTED'],
        ['prompt is too long','CONTEXT_OVERFLOW'],['model_not_found','MODEL_UNAVAILABLE'],
        ['some other error','PROVIDER_ERROR'],
      ]) assert.equal(classify(text,1),expected,text);
      assert.equal(parseResetInfo('Resets in 1h50m46s', 0).reset_in_sec, 6646);
      assert.equal(parseResetInfo('it will refresh in 1 hour, 36 minutes.', 0).reset_in_sec, 5760);
      assert.equal(parseResetInfo('until 2026-12-06T16:57:29Z', Date.parse('2026-12-06T15:57:29Z')).reset_in_sec, 3600);
    }),
    t.test('doctor --profile scopes codex and claude auth_scope without clobbering default capabilities', async t => {
      const f = await fixture(t);
      const def = await execute(['--doctor', '--refresh'], { env: f.env });
      const work = await execute(['--doctor', '--refresh', '--profile', 'work', '--quota'], { env: f.env });
      assert.equal(work.profile, 'work');
      assert.match(work.providers.codex.auth_scope, /profiles[\\/]codex-work$/);
      assert.match(work.providers.claude.auth_scope, /profiles[\\/]claude-work$/);
      assert.equal(work.quota.ok, true);
      assert.notEqual(def.providers.codex.auth_scope, work.providers.codex.auth_scope);
    }),
    t.test('transient probe timeout preserves previously verified auth and model list on non-refresh runs', async t => {
      const f = await fixture(t);
      const first = await execute(['--doctor', '--refresh'], { env: f.env });
      assert.equal(first.providers.agy.authenticated, true);
      const capFile = path.join(f.root, '.gemini-orchestrator', 'capabilities.json');
      const cap = await readJSON(capFile);
      cap.providers.agy.auth_checked_at = 0; // force re-probe without --refresh
      await fs.writeFile(capFile, JSON.stringify(cap, null, 2));
      const slowAgy = path.join(f.root, 'agy.mjs');
      await fs.writeFile(slowAgy, 'setInterval(() => {}, 20000);\n');
      const second = await execute(['--doctor'], { env: f.env });
      assert.equal(second.providers.agy.authenticated, true);
      assert.ok(second.providers.agy.models.includes('claude-opus-5-5-medium'));
      assert.equal(second.providers.agy.probe_warning, 'TIMEOUT_REUSED_PREV_AUTH');
    }),
  ]);
});
