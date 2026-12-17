import { execFileSync, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'

import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'

import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { inspect } from './evidence.ts'
import { prepare, type Mode } from './inputs.ts'

export { prepare }
export { result } from './evidence.ts'

type Trial = ReturnType<typeof prepare>[number]
type Evidence = Omit<ReturnType<typeof inspect>, 'answer'>

interface FileInput {
  name: string;
  content: string | Buffer;
}

interface Attempt extends Partial<Evidence> {
  id: string;
  repeat: number;
  variant: string;
  name: string;
  digest: string;
  status: 'running' | 'failed' | 'complete';
  elapsedMs?: number;
  error?: string;
}

interface Batch {
  version: string;
  flags: string[];
  mode: Mode;
  fingerprint: string;
  calls: number;
  records: Attempt[];
}

const temp = process.platform === 'darwin' ? '/tmp' : tmpdir()

export function runFlags(model: string, effort: string, mode: Mode = 'text') {
  if (!model || model.startsWith('-') || /\s/.test(model) || !effort || !/^[a-z0-9][a-z0-9_-]*$/i.test(effort)) {
    throw new Error('Provide a model ID and reasoning effort for both variants')
  }

  const sandbox = mode === 'edit' ? 'workspace-write' : 'read-only'

  const flags = [
    'exec', '--json', '--ignore-user-config', '--skip-git-repo-check',
    '--sandbox', sandbox, '--disable', 'apps', '--disable', 'plugins',
    '-c', 'web_search="disabled"', '-c', 'shell_environment_policy.inherit="core"'
  ]

  if (mode === 'text') flags.push('--disable', 'shell_tool', '--disable', 'multi_agent', '--disable', 'multi_agent_v2')

  const setting = `model_reasoning_effort="${effort}"`

  return [...flags, '--model', model, '-c', setting, '-']
}

function materialise(root: string, files: FileInput[]) {
  mkdirSync(root, { recursive: true })

  for (const file of files) {
    const path = join(root, file.name)
    const folder = dirname(path)

    mkdirSync(folder, { recursive: true })
    writeFileSync(path, file.content, { flag: 'wx' })
  }
}

function environment(home: string, config: string) {
  const env: NodeJS.ProcessEnv = {
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: config,
    NO_COLOR: '1'
  }

  for (const key of ['PATH', 'LANG', 'LC_ALL', 'TERM', 'TMPDIR', 'TMP', 'TEMP', 'USER', 'LOGNAME', 'SHELL', 'TZ', 'SYSTEMROOT', 'PATHEXT', 'COMSPEC']) {
    if (process.env[key]) env[key] = process.env[key]
  }

  return env
}

function launch(flags: string[], input: string, cwd: string, env: NodeJS.ProcessEnv, prefix: string) {
  const stdout = openSync(prefix + '.jsonl', 'wx')
  const stderr = openSync(prefix + '.stderr', 'wx')

  try {
    const child = spawnSync('codex', flags, {
      cwd,
      env,
      input,
      stdio: ['pipe', stdout, stderr],
      timeout: 180_000
    })

    if (child.error) throw child.error

    if (child.status !== 0) throw new Error(`Codex failed (${child.signal ?? child.status})`)
  } finally {
    closeSync(stdout)
    closeSync(stderr)
  }
}

function execute(directory: string, attempt: Attempt, trial: Trial, side: number, batch: Batch, model: string, effort: string) {
  const prefix = join(directory, attempt.name)
  const folder = join(temp, 'trial-')
  const home = mkdtempSync(folder)
  const cwd = join(home, 'work')
  const config = join(home, '.codex')
  const assets = trial.setups[side].assets
  const source = process.env.CODEX_HOME ?? join(homedir(), '.codex')
  const auth = resolve(source, 'auth.json')
  const link = join(config, 'auth.json')
  const sessions = join(config, 'sessions')

  try {
    mkdirSync(config)
    materialise(home, assets)
    materialise(cwd, batch.mode === 'text' ? [] : trial.files)

    if (existsSync(auth)) symlinkSync(auth, link, 'file')

    const env = environment(home, config)

    launch(batch.flags, trial.pair[side], cwd, env, prefix)

    const diagnostics = readFileSync(prefix + '.stderr', 'utf8')

    if (/approval request failed|permission denied|operation not permitted/i.test(diagnostics)) {
      throw new Error('Codex reported an access failure')
    }

    const events = readFileSync(prefix + '.jsonl', 'utf8')
    const { answer, ...evidence } = inspect(events, config, assets, batch.mode !== 'text', model, effort)

    Object.assign(attempt, evidence)
    writeFileSync(prefix + '.txt', answer)
  } finally {
    rmSync(link, { force: true })

    if (existsSync(cwd)) renameSync(cwd, prefix + '.work')

    if (existsSync(sessions)) renameSync(sessions, prefix + '.sessions')

    rmSync(home, {
      recursive: true,
      force: true
    })
  }
}

function digest(value: unknown) {
  const text = JSON.stringify(value)

  return createHash('sha256').update(text).digest('hex')
}

function save(manifest: string, batch: Batch) {
  const temporary = manifest + '.tmp'
  const data = JSON.stringify(batch, null, 2)

  writeFileSync(temporary, data)
  renameSync(temporary, manifest)
}

function run(directory: string, batch: Batch, trials: Trial[], repeats: number, model: string, effort: string) {
  const manifest = join(directory, 'run.json')
  const lock = join(directory, 'running')

  mkdirSync(lock)

  try {
    if (existsSync(manifest)) {
      const data = readFileSync(manifest, 'utf8')
      const previous: Batch = JSON.parse(data)

      if (previous.fingerprint !== batch.fingerprint) throw new Error('Inputs, settings or Codex version changed')

      batch.records = previous.records

      for (const record of batch.records) {
        if (record.status === 'running') {
          record.status = 'failed'
          record.error = 'Interrupted'
        }
      }
    }

    save(manifest, batch)

    for (let repeat = 1; repeat <= repeats; repeat++) {
      for (const [index, trial] of trials.entries()) {
        const first = (index + repeat - 1) % 2

        for (const side of [first, 1 - first]) {
          const variant = side === 0 ? 'A' : 'B'
          const id = trial.id
          const done = batch.records.some(row => row.status === 'complete' && row.id === id && row.repeat === repeat && row.variant === variant)

          if (done) continue

          const name = randomUUID()
          const hash = digest([trial.pair[side], trial.files, trial.setups[side].digest])

          const attempt: Attempt = {
            id,
            repeat,
            variant,
            name,
            digest: hash,
            status: 'running'
          }

          batch.records.push(attempt)
          save(manifest, batch)

          const start = Date.now()

          try {
            execute(directory, attempt, trial, side, batch, model, effort)

            attempt.status = 'complete'
          } catch (error) {
            attempt.status = 'failed'
            attempt.error = String(error)
            throw error
          } finally {
            attempt.elapsedMs = Date.now() - start

            save(manifest, batch)
          }

          console.log(id, repeat, variant, attempt.verification, attempt.elapsedMs, 'ms', attempt.failedCommands, 'failed commands')
        }
      }
    }
  } finally {
    rmSync(lock, { recursive: true })
  }
}

function blind(directory: string) {
  const manifest = join(directory, 'run.json')
  const contents = readFileSync(manifest, 'utf8')
  const { records, calls } = JSON.parse(contents) as Batch
  const ready = records.filter(record => record.status === 'complete' && record.verification === 'matched' && record.failedCommands === 0)
  const paired = ready.filter(row => ready.some(other => other.id === row.id && other.repeat === row.repeat && other.variant !== row.variant))
  const answers = []

  for (const row of paired) {
    const path = join(directory, row.name + '.txt')
    const answer = readFileSync(path, 'utf8')

    answers.push({
      id: row.id,
      key: row.name,
      answer
    })
  }

  answers.sort((a, b) => a.key.localeCompare(b.key))

  if (!answers.length) throw new Error('No complete matched pairs without command failures')

  const prefix = join(temp, 'blind-')
  const folder = mkdtempSync(prefix)
  const path = join(folder, 'answers.json')
  const json = JSON.stringify(answers, null, 2)

  writeFileSync(path, json)
  console.log('Exported pairs:', paired.length / 2, 'of', calls / 2)

  for (const variant of ['A', 'B']) {
    let ms = 0
    let tokens = 0
    let helpers = 0

    for (const row of paired) {
      if (row.variant !== variant) continue

      if (row.elapsedMs === undefined || !row.totals || !row.sessions) throw new Error('Missing metrics')

      ms += row.elapsedMs
      tokens += row.totals.uncached
      helpers += row.sessions.length - 1
    }

    console.log(variant, ms, 'ms', tokens, 'uncached tokens', helpers, 'helpers')
  }

  console.log('Answers:', answers.length, path)
}

function main() {
  const args = process.argv.slice(2)
  const command = args.shift()

  if (command === 'blind' && args.length === 1) return blind(args[0])

  let resume: string | undefined

  if (args.includes('--resume')) {
    if (args.at(-2) !== '--resume' || !args.at(-1)) throw new Error('Provide a results directory after --resume')

    resume = args.pop()

    args.pop()
  }

  let mode: Mode = 'text'

  if (args.at(-1) === '--skills' || args.at(-1) === '--edit') {
    mode = args.pop() === '--skills' ? 'skills' : 'edit'
  }

  const plan = command === 'plan'

  if (!(plan && args.length === 5 && !resume || command === 'run' && args.length === 7)) {
    throw new Error('Use plan|run SUITE IDS REPEATS A B [MODEL EFFORT] [--skills|--edit] [--resume DIR] or blind DIR')
  }

  const [suite, cases, count, a, b, model, effort] = args
  const ids = cases.split(',')
  const repeats = Number(count)
  const trials = prepare(suite, ids, repeats, [a, b], mode)
  const calls = trials.length * repeats * 2

  if (!Number.isSafeInteger(calls)) throw new Error('Too many calls')

  console.log('Codex calls:', calls)

  if (plan) return

  const flags = runFlags(model, effort, mode)
  const version = execFileSync('codex', ['--version'], { encoding: 'utf8' }).trim()
  const setups = trials[0].setups.map(item => item.digest)

  const casesHash = trials.map(({ id, pair, files }) => ({
    id,
    pair,
    files
  }))

  const fingerprint = digest([version, flags, mode, repeats, setups, casesHash])
  const prefix = join(temp, 'harness-evaluation-')
  const directory = resume ? resolve(resume) : mkdtempSync(prefix)

  if (resume && !existsSync(join(directory, 'run.json'))) throw new Error('No manifest to resume')

  console.log('Private results:', directory)

  run(directory, {
    version,
    flags,
    mode,
    fingerprint,
    calls,
    records: []
  }, trials, repeats, model, effort)
}

if (import.meta.main) main()
