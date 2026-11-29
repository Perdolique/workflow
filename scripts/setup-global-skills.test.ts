import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import type { ExecException } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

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
  githubStatus?: number;
  listBody?: string;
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
import { readFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { fileURLToPath } from 'node:url';

const homeVariable = process.platform === 'win32' ? 'USERPROFILE' : 'HOME';
process.env[homeVariable] = process.env.TEST_HOME;

const fake = fileURLToPath(new URL('./fake-cli.mjs', import.meta.url));
const spawn = childProcess.spawn;
childProcess.spawn = (program, args, options) => spawn(process.execPath, [fake, program, ...args], options);
syncBuiltinESMExports();

if (process.env.TEST_TTY) process.stdout.isTTY = true;
globalThis.fetch = async () => {
  const state = JSON.parse(readFileSync(process.env.TEST_STATE));
  const tree = state.workflow.map(name => ({ path: 'skills/' + name + '/SKILL.md', type: 'blob' }));
  return new Response(JSON.stringify({ truncated: false, tree }), { status: state.githubStatus ?? 200 });
};
`)

  await writeFile(fake, `
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
const [, , program, ...args] = process.argv;
const state = JSON.parse(readFileSync(process.env.TEST_STATE));
const invocation = [program, ...args];
appendFileSync(process.env.TEST_CALLS, JSON.stringify(invocation) + '\\n');
if (state.fail && invocation.join(' ').startsWith(state.fail)) {
  for (let i = 0; i < 45; i++) console.error('diagnostic ' + i);
  process.exit(7);
}
if (program === 'vpx' && args[1] === 'ls') {
  console.log(state.listBody ?? JSON.stringify(state.skills));
} else if (program === 'vpx' && args[1] === 'add') {
  const names = args.slice(args.indexOf('--skill') + 1, args.indexOf('--agent'));
  state.skills = state.skills.filter(skill => !names.includes(skill.name));
  state.skills.push(...names.map(name => ({ name, source: args[2] })));
  console.log('INSTALLER BANNER');
  console.error('installer stderr');
} else if (program === 'vpx' && args[1] === 'update') {
  console.log('Native update check');
} else if (program === 'vp' && args[0] === 'list') {
  console.log(JSON.stringify(state.version ? [{ name: '@playwright/cli', version: state.version }] : []));
} else if (program === 'vp' && args[0] === 'view') {
  console.log(JSON.stringify(state.latest));
} else if (program === 'vp' && args[0] === 'install') {
  state.version = args[2].split('@').at(-1);
} else if (program === 'playwright-cli' && args[0] === '--version') {
  console.log(state.version);
} else if (program === 'playwright-cli' && args[0] === 'install-browser') {
  console.log('browser checked');
} else throw new Error('Unexpected command: ' + invocation.join(' '));
writeFileSync(process.env.TEST_STATE, JSON.stringify(state));
`)

  const preloadUrl = pathToFileURL(preload)

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    TEST_HOME: directory,
    TEST_STATE: statePath,
    TEST_CALLS: callsPath,
    NODE_OPTIONS: `--import=${preloadUrl.href}`
  }

  const run = async (args: string[] = []): Promise<Result> => {
    await writeFile(callsPath, '')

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

test('first run installs; rerun delegates scoped updates and preserves config', async t => {
  const f = await fixture(t)
  const first = await f.run()

  success(first)

  const additions = first.calls.filter(call => call[1] === 'skills' && call[2] === 'add')
  const figmaInstall = additions.find(call => call[3] === 'figma/mcp-server-guide')
  const openPencilInstall = additions.find(call => call[3] === 'open-pencil/open-pencil')

  assert.deepEqual(figmaInstall, ['vpx', 'skills', 'add', 'figma/mcp-server-guide', '--global', '--skill', 'figma-use', 'figma-generate-library', 'figma-generate-design', 'figma-create-new-file', '--agent', 'universal', '--yes'])
  assert.deepEqual(openPencilInstall, ['vpx', 'skills', 'add', 'open-pencil/open-pencil', '--global', '--skill', 'open-pencil', '--agent', 'universal', '--yes'])
  assert.equal(additions.length, 5)
  assert.match(first.stdout, /\[8\/8\] Playwright config: created/)
  assert.doesNotMatch(first.stdout, /INSTALLER BANNER|\x1b/)
  assert.match(first.log, /INSTALLER BANNER/)
  assert.match(first.log, /installer stderr/)
  await writeFile(f.config, 'custom config')

  const second = await f.run()

  success(second)
  assert.ok(!second.calls.some(call => call[2] === 'add' || call[1] === 'install'))

  const updates = second.calls.filter(call => call[2] === 'update')
  const figmaUpdate = updates.find(call => call.includes('figma-generate-design'))
  const openPencilUpdate = updates.find(call => call.includes('open-pencil'))

  assert.deepEqual(figmaUpdate, ['vpx', 'skills', 'update', '--global', 'figma-use', 'figma-generate-library', 'figma-generate-design', 'figma-create-new-file', '--yes'])
  assert.deepEqual(openPencilUpdate, ['vpx', 'skills', 'update', '--global', 'open-pencil', '--yes'])
  assert.equal(updates.length, 5)
  assert.deepEqual(updates[0], ['vpx', 'skills', 'update', '--global', 'alpha', 'beta', '--yes'])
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

  assert.equal(additions.length, 2)
  assert.deepEqual(additions[0].slice(6, -3), ['alpha', 'beta', 'gamma'])
  assert.deepEqual(additions[1], ['vpx', 'skills', 'add', 'figma/mcp-server-guide', '--global', '--skill', 'figma-use', 'figma-generate-library', '--agent', 'universal', '--yes'])
  assert.ok(result.calls.some(call => call.join(' ') === 'vpx skills update --global figma-generate-design figma-create-new-file --yes'))
  assert.ok(result.calls.some(call => call.join(' ') === 'vp install -g @playwright/cli@0.1.20'))
})

for (const failure of ['vpx skills ls', 'vpx skills add', 'vpx skills update', 'vp view', 'playwright-cli install-browser']) {
  test(`${failure} failure stops setup and preserves raw diagnostics`, async t => {
    const f = await fixture(t)

    if (failure.endsWith('update')) success(await f.run())

    f.state.fail = failure

    await f.save()

    const result = await f.run()

    assert.equal(result.code, 1)
    assert.doesNotMatch(result.stdout, /Setup complete|Playwright config:/)
    assert.ok(result.calls.at(-1)!.join(' ').startsWith(failure))
    assert.match(result.log, /diagnostic 0\n/)
    assert.doesNotMatch(result.stderr, /diagnostic 0\n/)
    assert.match(result.stderr, /diagnostic 44/)
    assert.match(result.stderr, /Log: .+[/\\]workflow-setup-[^/\\]+[/\\]setup\.log/)
  })
}

test('discovery and malformed JSON fail before installation', async t => {
  const f = await fixture(t)

  f.state.githubStatus = 503

  await f.save()

  const github = await f.run()

  assert.equal(github.code, 1)
  assert.match(github.stderr, /HTTP 503/)
  assert.equal(github.calls.length, 1)

  f.state.listBody = '{'

  await f.save()

  const malformed = await f.run()

  assert.equal(malformed.code, 1)
  assert.equal(malformed.calls.length, 1)
})

test('verbose, terminal progress and help keep working', async t => {
  const f = await fixture(t)
  const verbose = await f.run(['--verbose'])

  success(verbose)
  assert.match(verbose.stdout, /INSTALLER BANNER/)
  assert.match(verbose.stderr, /installer stderr/)

  f.env.TEST_TTY = '1'

  const tty = await f.run()

  success(tty)
  assert.match(tty.stdout, /\r\x1b\[2K/)

  const help = await f.run(['--help'])

  assert.equal(help.code, 0)
  assert.equal(help.stdout, `Usage: ${launcher} [--verbose]\n`)
  assert.deepEqual(help.calls, [])
})
