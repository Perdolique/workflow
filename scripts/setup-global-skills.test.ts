import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import type { ExecException } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify, stripVTControlCharacters } from 'node:util'

interface Skill {
  name: string;
  source: string;
}

interface State {
  skills: Skill[];
  workflow: string[];
  version: string | null;
  latest: string;
  fail?: string;
  failSkill?: string;
  listBody?: string;
  updateOutput?: string;
}

interface Result {
  stdout: string;
  stderr: string;
  code: number | string | undefined;
  calls: string[][];
  log: string;
}

interface Failure extends ExecException {
  stdout: string;
  stderr: string;
}

const exec = promisify(execFile)
const windows = process.platform === 'win32'
const launcher = windows ? 'setup-global-skills.ps1' : 'setup-global-skills.sh'
const scriptUrl = new URL(launcher, import.meta.url)
const script = fileURLToPath(scriptUrl)
const shell = windows ? 'powershell.exe' : '/bin/sh'
const shellArgs = windows ? ['-NoProfile', '-NonInteractive', '-File', script] : [script]

async function fixture(t: TestContext) {
  const tempDirectory = process.platform === 'darwin' ? '/tmp' : tmpdir()
  const prefix = join(tempDirectory, 'workflow-setup-test-')
  const directory = await mkdtemp(prefix)

  t.after(() => rm(directory, {
    recursive: true,
    force: true
  }))

  const fake = join(directory, 'fake-cli.mjs')
  const statePath = join(directory, 'state.json')
  const callsPath = join(directory, 'calls.jsonl')
  const installsPath = join(directory, 'installs.jsonl')
  const preload = join(directory, 'preload.mjs')
  const config = join(directory, '.playwright', 'cli.config.json')

  const state: State = {
    skills: [{
      name: 'unrelated',
      source: 'other/repo'
    }],

    workflow: ['alpha', 'beta'],
    version: null,
    latest: '0.1.19'
  }

  const save = () => writeFile(statePath, JSON.stringify(state))

  await save()

  await writeFile(preload, `
import childProcess from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import timers from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const homeVariable = process.platform === 'win32' ? 'USERPROFILE' : 'HOME';
process.env[homeVariable] = process.env.TEST_HOME;

const fake = fileURLToPath(new URL('./fake-cli.mjs', import.meta.url));
const spawn = childProcess.spawn;
childProcess.spawn = (program, args, options) => spawn(process.execPath, [fake, program, ...args], options);
performance.now = () => 0;
if (process.env.TEST_OVERLAP || process.env.TEST_INTERRUPT || process.env.TEST_PREPARATION) {
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = (text, ...args) => {
    const written = write(text, ...args);
    if (process.env.TEST_PREPARATION && text.includes('Discovering Workflow skills') && text.includes('2 found')) writeFileSync(process.env.TEST_STATE + '.discovered', '');
    if (process.env.TEST_INTERRUPT && text.includes(process.env.TEST_INTERRUPT)) process.emit('SIGINT');
    if (process.env.TEST_OVERLAP && text.endsWith(process.env.TEST_OVERLAP + '\\n')) writeFileSync(process.env.TEST_STATE + '.reporting', '');
    return written;
  };
}
const firstRows = Promise.withResolvers();
let waits = 0;
timers.setTimeout = async ms => {
  if (process.env.TEST_PARALLEL_ROWS) {
    // Hold each multi-skill source at its first row until all three are visible.
    if (++waits === 3) firstRows.resolve();
    const timeout = setTimeout(() => firstRows.reject(new Error('Serial skill output')), 3000);
    await firstRows.promise;
    clearTimeout(timeout);
  }
  console.log('Waited ' + ms + ' ms');
};
syncBuiltinESMExports();

if (process.env.TEST_TTY) {
  process.env.TERM = 'xterm-256color';
  process.stdout.isTTY = true;
  process.stdout.columns = Number(process.env.TEST_COLUMNS ?? 80);
  process.stdout.rows = 24;
}
globalThis.fetch = async () => new Response('API rate limit exceeded', { status: 403 });
`)

  await writeFile(fake, `
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
const [, , program, ...args] = process.argv;
const state = JSON.parse(readFileSync(process.env.TEST_STATE));
const invocation = [program, ...args];
appendFileSync(process.env.TEST_CALLS, JSON.stringify(invocation) + '\\n');
if (process.env.TEST_OVERLAP && ['add', 'update'].includes(args[1])) {
  // Only the chosen source can finish until its first result is visible.
  const ready = () => {
    const calls = readFileSync(process.env.TEST_CALLS, 'utf8').trim().split('\\n').map(line => JSON.parse(line));
    const jobs = calls.filter(call => call[1] === 'skills' && ['add', 'update'].includes(call[2]));
    return jobs.length === 5 && (args.includes(process.env.TEST_OVERLAP) || existsSync(process.env.TEST_STATE + '.reporting'));
  };
  const deadline = Date.now() + 3000;
  while (!ready()) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for concurrent setup');
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}
if (state.fail && invocation.join(' ').startsWith(state.fail)) {
  for (let i = 0; i < 45; i++) console.error('diagnostic ' + i);
  process.exit(7);
}
if (program === 'git' && args[0] === 'clone') {
  if (!args.includes('https://github.com/perdolique/workflow.git')) throw new Error('Unexpected repository');
} else if (program === 'git' && args.includes('ls-tree')) {
  console.log('skills/README.md');
  console.log('.agents/skills/codex-release-review/SKILL.md');
  console.log('skills/alpha/evals/files/demo/SKILL.md');
  for (const name of state.workflow) console.log('skills/' + name + '/SKILL.md');
} else if (program === 'vpx' && args[1] === 'ls') {
  if (process.env.TEST_PREPARATION) {
    const deadline = Date.now() + 3000;
    while (!existsSync(process.env.TEST_STATE + '.discovered')) {
      if (Date.now() > deadline) throw new Error('Workflow discovery did not finish during listing');
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }
  console.log(state.listBody ?? JSON.stringify(state.skills));
} else if (program === 'vpx' && args[1] === 'add') {
  const names = args.slice(args.indexOf('--skill') + 1, args.indexOf('--agent'));
  const results = names.map(name => ({ name, source: args[2], status: name === state.failSkill ? 'failed' : 'installed' }));
  const installed = results.filter(result => result.status === 'installed');
  if (installed.length < results.length) process.exitCode = 1;
  appendFileSync(process.env.TEST_INSTALLS, JSON.stringify(installed) + '\\n');
  console.log(JSON.stringify(results));
  console.error('installer stderr ' + args[2]);
} else if (program === 'vpx' && args[1] === 'update') {
  if (args.includes(state.failSkill)) process.exitCode = 1;
  console.log(state.updateOutput ?? '✓ All global skills are up to date');
} else if (program === 'vp' && args[0] === 'list') {
  console.log(JSON.stringify(state.version ? [{ name: '@playwright/cli', version: state.version }] : []));
} else if (program === 'vp' && args[0] === 'view') {
  console.log(JSON.stringify(state.latest));
} else if (program === 'vp' && args[0] === 'install') {
  state.version = args[2].split('@').at(-1);
  writeFileSync(process.env.TEST_STATE, JSON.stringify(state));
} else if (program === 'playwright-cli' && args[0] === '--version') {
  console.log(state.version);
} else if (program === 'playwright-cli' && args[0] === 'install-browser') {
  console.log('browser checked');
} else throw new Error('Unexpected command: ' + invocation.join(' '));
`)

  const preloadUrl = pathToFileURL(preload)

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    TEST_HOME: directory,
    TEST_STATE: statePath,
    TEST_CALLS: callsPath,
    TEST_INSTALLS: installsPath,
    NODE_OPTIONS: `--import=${preloadUrl.href}`
  }

  const run = async (args: string[] = []): Promise<Result> => {
    await writeFile(callsPath, '')
    await writeFile(installsPath, '')

    if (env.TEST_OVERLAP) await rm(`${statePath}.reporting`, { force: true })

    let result: Result

    try {
      const output = await exec(shell, [...shellArgs, ...args], {
        cwd: directory,
        env
      })

      result = {
        stdout: output.stdout,
        stderr: output.stderr,
        code: 0,
        log: '',
        calls: []
      }
    } catch (error) {
      const failed = error as Failure

      result = {
        stdout: failed.stdout,
        stderr: failed.stderr,
        code: failed.code,
        log: '',
        calls: []
      }
    }

    const logPath = result.stdout.match(/Setup log: (.+)/)?.[1]

    if (logPath) {
      const logDirectory = join(logPath, '..')

      t.after(() => rm(logDirectory, {
        recursive: true,
        force: true
      }))

      result.log = await readFile(logPath, 'utf8')
    }

    const calls = await readFile(callsPath, 'utf8')

    result.calls = calls.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))

    const current = await readFile(statePath, 'utf8')

    Object.assign(state, JSON.parse(current))

    const installs = await readFile(installsPath, 'utf8')

    for (const line of installs.trim().split('\n').filter(Boolean)) {
      const batch: Skill[] = JSON.parse(line)

      state.skills = state.skills.filter(skill => !batch.some(item => item.name === skill.name))

      state.skills.push(...batch)
    }

    await save()

    return result
  }

  return {
    state,
    save,
    run,
    config,
    env
  }
}

function success(result: Result) {
  assert.equal(result.code, 0, result.stderr)
  assert.match(result.stdout, /Setup complete/)
}

test('starts all five sources together and reports in order while Hono is still running', async t => {
  const f = await fixture(t)

  f.env.TEST_OVERLAP = 'alpha'

  const result = await f.run()

  success(result)
  assert.match(result.stdout, /Installed +alpha.*Installed +playwright-cli.*Installed +wrangler.*Installed +figma-use.*Installed +hono/s)
  assert.match(result.log, /installer stderr perdolique\/workflow.*Playwright skill.*installer stderr microsoft\/playwright-cli/s)

  f.state.updateOutput = 'Found 2 global update(s)\n✓ Updated alpha\n✓ Updated hono'

  await f.save()

  const rerun = await f.run()

  success(rerun)
  assert.match(rerun.stdout, /Updated +alpha.*Updated +hono/s)
})

test('shows discovery results while the installed list is still pending', async t => {
  const f = await fixture(t)

  f.env.TEST_TTY = '1'
  f.env.TEST_PREPARATION = '1'

  const result = await f.run()

  success(result)

  const output = stripVTControlCharacters(result.stdout)

  assert.match(output, /[\u2800-\u28ff] Checking installed skills\n  [\u2800-\u28ff] Discovering Workflow skills/)
  assert.match(output, /[\u2800-\u28ff] Checking installed skills\n  ✓ Discovering Workflow skills +2 found.*✓ Checking installed skills +1 found.*0\/18/s)
  assert.doesNotMatch(result.log, /Checking installed skills|Discovering Workflow skills|\x1b/)
})

test('logs a completed startup check before showing its count', async t => {
  const f = await fixture(t)

  f.env.TEST_TTY = '1'
  f.env.TEST_INTERRUPT = 'found'

  const result = await f.run()
  const output = stripVTControlCharacters(result.stdout)

  assert.equal(result.code, 130)
  assert.match(output, /[12] found/)

  if (output.includes('2 found')) assert.match(result.log, /skills\/beta\/SKILL.md/)
  else assert.match(result.log, /unrelated/)

  assert.match(result.stdout, /\x1b\[\?25h/)
})

test('shows Hono immediately when it finishes first and keeps animation out of the log', async t => {
  const f = await fixture(t)

  f.env.TEST_TTY = '1'
  f.env.TEST_OVERLAP = 'hono'

  const result = await f.run()

  success(result)

  const output = stripVTControlCharacters(result.stdout)

  assert.match(output, /Workflow +Adding +2/)
  assert.match(output, /0\/18/)
  assert.match(output, /Installed +hono.*Installed +alpha/s)
  assert.match(output, /18 skills processed in .*18 installed/s)
  assert.doesNotMatch(result.log, /\x1b|Adding +2/)
  assert.match(result.log, /installer stderr honojs\/skills.*Installed +hono/s)
})

test('finishes the live display after a source failure without claiming a full install', async t => {
  const f = await fixture(t)

  f.env.TEST_TTY = '1'
  f.env.TEST_COLUMNS = '20'
  f.state.fail = 'vpx skills add cloudflare/skills'

  await f.save()

  const result = await f.run()
  const output = stripVTControlCharacters(result.stdout)

  assert.equal(result.code, 1)
  assert.match(result.stderr, /Setup failed at Cloudflare skills/)
  assert.match(result.stdout, /\x1b\[\?25l.*\x1b\[\?25h/s)
  assert.match(output, /8\/18 skills reported/)
  assert.doesNotMatch(output, /18 skills processed|Setup complete/)
})

test('keeps completed results in the log when interrupted during the first row', async t => {
  const f = await fixture(t)

  f.env.TEST_TTY = '1'
  f.env.TEST_INTERRUPT = 'alpha'

  const result = await f.run()

  assert.equal(result.code, 130)
  assert.match(result.stdout, /\x1b\[\?25h/)
  assert.match(result.log, /installer stderr perdolique\/workflow.*Installed +alpha\n  Installed +beta\n/s)
})

for (const action of ['add', 'update']) {
  test('reports partial ' + action + ' results and still fails setup', async t => {
    const f = await fixture(t)

    f.env.TEST_TTY = '1'
    f.state.failSkill = 'beta'

    if (action === 'update') {
      f.state.skills = f.state.workflow.map(name => ({
        name,
        source: 'perdolique/workflow'
      }))
      f.state.updateOutput = 'Found 2 global update(s)\n  ✓ Updated alpha\n  ✗ Failed to update beta: error\n✓ Updated 1 skill(s)\nFailed to update 1 skill(s)'
    }

    await f.save()

    const result = await f.run()
    const output = stripVTControlCharacters(result.stdout)
    const successRow = action === 'add' ? /Installed +alpha\n/ : /Updated +alpha\n/

    assert.equal(result.code, 1)
    assert.match(output, successRow)
    assert.match(output, /Failed +beta\n/)
    assert.match(output, /18\/18 skills reported.*1 failed/s)
    assert.match(result.log, successRow)
    assert.match(result.stderr, /Setup failed at Workflow skills.*vpx failed \(exit 1\)/s)
    assert.ok(result.calls.every(call => call[0] === 'git' || call[0] === 'vpx'))
  })
}

test('marks only skills reported as deleted upstream as unverified', async t => {
  const f = await fixture(t)

  f.state.skills = f.state.workflow.map(name => ({
    name,
    source: 'perdolique/workflow'
  }))
  f.state.updateOutput = 'Warning: The following skills from perdolique/workflow appear to have been deleted upstream:\n  • beta\nSkipping deletion in non-interactive mode.\n✓ All global skills are up to date'

  await f.save()

  const result = await f.run()

  success(result)
  assert.match(result.stdout, /Workflow skills\n  Unverified +beta\n/)
})

test('rejects conflicting global skill names before any source writes files', async t => {
  const f = await fixture(t)

  f.state.workflow.push('Hono')
  await f.save()

  const result = await f.run()

  assert.equal(result.code, 1)
  assert.match(result.stderr, /Duplicate skill in setup: hono/)
  assert.ok(result.calls.every(call => call[0] === 'git' || call[2] === 'ls'))
})

test('keeps failure diagnostics separate and finishes other sources before stopping', async t => {
  const f = await fixture(t)

  f.state.fail = 'vpx skills add cloudflare/skills'

  await f.save()

  const result = await f.run()

  assert.equal(result.code, 1)
  assert.match(result.stderr, /Setup failed at Cloudflare skills\./)
  assert.doesNotMatch(result.stderr, /installer stderr/)
  assert.match(result.stdout, /Installed +hono/)
  assert.match(result.log, /diagnostic 44.*installer stderr honojs\/skills/s)
  assert.ok(result.calls.every(call => call[0] === 'git' || call[0] === 'vpx'))
})

test('first run installs; rerun delegates scoped updates and preserves config', async t => {
  const f = await fixture(t)
  const first = await f.run()

  success(first)

  const additions = first.calls.filter(call => call[1] === 'skills' && call[2] === 'add')
  const figmaInstall = additions.find(call => call[3] === 'figma/mcp-server-guide')
  const honoInstall = additions.find(call => call[3] === 'honojs/skills')

  assert.deepEqual(figmaInstall, ['vpx', 'skills', 'add', 'figma/mcp-server-guide', '--global', '--skill', 'figma-use', 'figma-generate-library', 'figma-generate-design', 'figma-create-new-file', '--agent', 'universal', '--yes', '--json'])
  assert.deepEqual(honoInstall, ['vpx', 'skills', 'add', 'honojs/skills', '--global', '--skill', 'hono', '--agent', 'universal', '--yes', '--json'])
  assert.equal(additions.length, 5)
  assert.match(first.stdout, /Workflow skills\n  Installed +alpha\n  Installed +beta\n/)
  assert.match(first.stdout, /Hono skill\n  Installed +hono\n/)
  assert.match(first.stdout, /\[8\/8\] Playwright config: created/)
  assert.doesNotMatch(first.stdout, /"status":"installed"|\x1b/)
  assert.equal(first.stderr, '')
  assert.match(first.log, /"status":"installed"/)
  assert.match(first.log, /installer stderr/)
  await writeFile(f.config, 'custom config')

  const second = await f.run()

  success(second)
  assert.doesNotMatch(second.stdout, /Installed|Updated|Unchanged|Workflow skills|Hono skill|unrelated/)
  assert.ok(!second.calls.some(call => call[2] === 'add' || call[1] === 'install'))

  const updates = second.calls.filter(call => call[2] === 'update')
  const workflowUpdate = updates.find(call => call.includes('alpha'))
  const figmaUpdate = updates.find(call => call.includes('figma-generate-design'))
  const honoUpdate = updates.find(call => call.includes('hono'))

  assert.deepEqual(figmaUpdate, ['vpx', 'skills', 'update', '--global', 'figma-use', 'figma-generate-library', 'figma-generate-design', 'figma-create-new-file', '--yes'])
  assert.deepEqual(honoUpdate, ['vpx', 'skills', 'update', '--global', 'hono', '--yes'])
  assert.equal(updates.length, 5)
  assert.deepEqual(workflowUpdate, ['vpx', 'skills', 'update', '--global', 'alpha', 'beta', '--yes'])
  assert.ok(updates.every(call => !call.includes('unrelated')))
  assert.equal(await readFile(f.config, 'utf8'), 'custom config')
  assert.ok(f.state.skills.some(skill => skill.name === 'unrelated'))
})

test('new, missing and wrong-source skills are added; CLI version changes install the resolved version', async t => {
  const f = await fixture(t)

  success(await f.run())
  f.state.workflow.push('gamma')

  f.state.skills = f.state.skills.filter(skill => skill.name !== 'beta')
  f.state.skills = f.state.skills.filter(skill => !['figma-use', 'figma-generate-library'].includes(skill.name))
  f.state.skills.find(skill => skill.name === 'alpha')!.source = 'wrong/repo'
  f.state.latest = '0.1.20'

  await f.save()

  const result = await f.run()

  success(result)

  const additions = result.calls.filter(call => call[2] === 'add')
  const workflow = additions.find(call => call[3] === 'perdolique/workflow')
  const figma = additions.find(call => call[3] === 'figma/mcp-server-guide')

  assert.equal(additions.length, 2)
  assert.deepEqual(workflow?.slice(6, -4), ['alpha', 'beta', 'gamma'])
  assert.deepEqual(figma, ['vpx', 'skills', 'add', 'figma/mcp-server-guide', '--global', '--skill', 'figma-use', 'figma-generate-library', '--agent', 'universal', '--yes', '--json'])
  assert.ok(result.calls.some(call => call.join(' ') === 'vpx skills update --global figma-generate-design figma-create-new-file --yes'))
  assert.ok(result.calls.some(call => call.join(' ') === 'vp install -g @playwright/cli@0.1.20'))
})

test('reports individual results for a mixed batch and flags failed checks even on exit 0', async t => {
  const f = await fixture(t)

  f.state.skills = ['alpha', 'beta'].map(name => ({
    name,
    source: 'Perdolique/workflow'
  }))

  f.state.workflow.push('gamma')

  f.state.updateOutput = 'Updating alpha, beta…\nFound 1 global update(s)\n  \x1b[32m✓\x1b[0m Updated beta\n✓ Updated 1 skill(s)'

  await f.save()

  const mixed = await f.run()

  success(mixed)
  assert.match(mixed.stdout, /Installed +gamma\n  Updated +beta\n/)
  assert.doesNotMatch(mixed.stdout, /\x1b|Updated +alpha/)
  assert.match(mixed.log, /^  Updated +beta$/m)

  f.state.updateOutput = '✗ Failed to check skills from perdolique/workflow\n✓ All global skills are up to date'

  await f.save()

  const failed = await f.run()

  success(failed)
  assert.match(failed.stdout, /Unverified +alpha\n/)
  assert.doesNotMatch(failed.stdout, /Unchanged|Updated/)
})

for (const failure of ['vpx skills ls', 'git clone', 'vpx skills add', 'vpx skills update', 'vp view', 'playwright-cli install-browser']) {
  test(`${failure} failure stops setup and preserves raw diagnostics`, async t => {
    const f = await fixture(t)

    if (failure.endsWith('update')) success(await f.run())

    f.state.fail = failure

    await f.save()

    const result = await f.run()

    assert.equal(result.code, 1)
    assert.doesNotMatch(result.stdout, /Setup complete|Playwright config:/)

    if (failure === 'git clone' || failure === 'vpx skills ls') {
      assert.ok(result.calls.some(call => call.join(' ').startsWith(failure)))
      assert.ok(result.calls.every(call => call[0] === 'git' || call[2] === 'ls'))
      assert.doesNotMatch(result.stderr, /unrelated|skills\/alpha/)
    } else {
      assert.ok(result.calls.at(-1)!.join(' ').startsWith(failure))
    }

    assert.match(result.log, /diagnostic 0\n/)
    assert.doesNotMatch(result.stderr, /diagnostic 0\n/)
    assert.match(result.stderr, /diagnostic 44/)
    assert.match(result.stderr, /Log: .+[/\\]workflow-setup-[^/\\]+[/\\]setup\.log/)
  })
}

test('empty Git discovery and malformed JSON fail before installation', async t => {
  const f = await fixture(t)

  f.state.workflow = []

  await f.save()

  const empty = await f.run()

  assert.equal(empty.code, 1)
  assert.match(empty.stderr, /Workflow discovery/)
  assert.match(empty.stderr, /No workflow skills found/)
  assert.doesNotMatch(empty.stderr, /unrelated/)
  assert.ok(empty.calls.every(call => call[0] === 'git' || call[2] === 'ls'))

  f.state.listBody = '{'
  f.env.TEST_TTY = '1'

  await f.save()

  const malformed = await f.run()

  assert.equal(malformed.code, 1)
  assert.match(malformed.stderr, /Invalid|SyntaxError/)
  assert.match(malformed.stderr, /Workflow discovery/)
  assert.match(malformed.stdout, /\x1b\[\?25l.*\x1b\[\?25h/s)
  assert.ok(malformed.calls.every(call => call[0] === 'git' || call[2] === 'ls'))
})

test('paces each repository independently in the normal terminal view and keeps help available', async t => {
  const f = await fixture(t)

  f.env.TEST_TTY = '1'

  const verbose = await f.run(['--verbose'])

  success(verbose)
  assert.match(verbose.stdout, /"status":"installed"/)
  assert.doesNotMatch(verbose.stdout, /Waited|\x1b\[0?J|\x1b\[\?25|skills processed/)
  assert.match(verbose.stderr, /installer stderr/)

  f.state.skills = []

  await f.save()

  f.env.TEST_PARALLEL_ROWS = '1'

  const tty = await f.run()

  success(tty)

  const rows = stripVTControlCharacters(tty.stdout)
  const firstRows = rows.split('Waited')[0]

  assert.match(firstRows, /Installed +alpha\n/)
  assert.match(firstRows, /Installed +basin\n/)
  assert.match(firstRows, /Installed +figma-use\n/)
  assert.doesNotMatch(firstRows, /Installed +(beta|cf-cli|figma-generate-library)/)
  assert.match(rows, /Waited 150 ms\n.*?Installed +beta\n/s)

  const waits = rows.match(/Waited 150 ms/g)

  assert.equal(waits?.length, 13)
  assert.match(tty.stdout, /\x1b\[\?25l.*0\/18.*18\/18.*\x1b\[\?25h/s)
  assert.match(rows, /18 skills processed in .*18 installed.*Playwright CLI/s)
  assert.match(rows, /[\u2800-\u28ff] Playwright CLI.*✓ Playwright CLI.*[\u2800-\u28ff] Chromium.*✓ Chromium/s)

  delete f.env.TEST_PARALLEL_ROWS

  const rerun = await f.run()

  success(rerun)

  const output = stripVTControlCharacters(rerun.stdout)

  assert.match(output, /18\/18.*18 skills processed in /s)
  assert.doesNotMatch(output, /unchanged|Waited|✓ Workflow|✓ Hono/i)

  const help = await f.run(['--help'])

  assert.equal(help.code, 0)
  assert.equal(help.stdout, `Usage: ${launcher} [--verbose]\n`)
  assert.deepEqual(help.calls, [])
})
