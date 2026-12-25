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
import { inspect, partialUsage } from './evidence.ts'
import { prepare, type Mode } from './inputs.ts'
import { paired, report, type Attempt, type Batch } from './report.ts'

export { prepare }
export { result } from './evidence.ts'

type Trial = ReturnType<typeof prepare>[number]

interface FileInput {
  name: string;
  content: string | Buffer;
}

interface Settings {
  model: string;
  effort: string;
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
    '--web-search', 'disabled', '-c', 'shell_environment_policy.inherit="core"'
  ]

  if (mode === 'text') flags.push('--disable', 'shell_tool', '--disable', 'multi_agent', '--disable', 'multi_agent_v2')

  flags.push('--model', model, '--effort', effort, '-')

  return flags
}

// Batches started on Codex 0.180 before the flag change used -c in their fingerprints.
function fingerprintFlags(flags: string[]) {
  return flags.map((flag, index) => {
    if (flag === '--web-search' || flag === '--effort') return '-c'

    const previous = flags[index - 1]

    if (previous !== '--web-search' && previous !== '--effort') return flag

    const key = previous === '--web-search' ? 'web_search' : 'model_reasoning_effort'
    const setting = `${key}="${flag}"`

    return setting
  })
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

    if (child.error) return child.error

    if (child.status !== 0) return new Error(`Codex failed (${child.signal ?? child.status})`)
  } finally {
    closeSync(stdout)
    closeSync(stderr)
  }
}

function execute(directory: string, attempt: Attempt, trial: Trial, side: number, batch: Batch, settings: Settings) {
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
    const flags = side === 1 && batch.flagsB ? batch.flagsB : batch.flags
    const error = launch(flags, trial.pair[side], cwd, env, prefix)
    const diagnostics = readFileSync(prefix + '.stderr', 'utf8')
    const denied = /approval request failed|permission denied|operation not permitted/i.test(diagnostics)
    const failure = error ?? (denied ? new Error('Codex reported an access failure') : undefined)
    const events = readFileSync(prefix + '.jsonl', 'utf8')

    // Even a failed call can have a complete usage record.
    try {
      const { answer, ...evidence } = inspect(events, config, assets, batch.mode !== 'text', settings.model, settings.effort)

      Object.assign(attempt, evidence)

      if (!failure) writeFileSync(prefix + '.txt', answer)
    } catch (issue) {
      throw failure ?? issue
    } finally {
      if (!attempt.totals) attempt.partialUncached = partialUsage(config, events)
    }

    if (failure) throw failure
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

function savedEffort(flags: string[]) {
  const index = flags.indexOf('--effort')

  if (index >= 0) return flags[index + 1]

  const setting = flags.find(flag => flag.startsWith('model_reasoning_effort='))
  const match = /^model_reasoning_effort="([^"]+)"$/.exec(setting ?? '')

  return match?.[1]
}

function load(manifest: string) {
  const data = readFileSync(manifest, 'utf8')
  const batch = JSON.parse(data) as Batch

  // Older batches accepted interim replies and checked helpers against the main agent.
  const directory = dirname(manifest)
  const index = batch.flags.indexOf('--model')
  const model = index < 0 ? undefined : batch.flags[index + 1]
  const effort = savedEffort(batch.flags)

  for (const row of batch.records) {
    const recheck = !batch.comparison && row.status === 'complete'
    const missing = !row.totals && row.partialUncached === undefined

    if (!recheck && !missing) continue

    if (recheck) row.verification = 'unverified'

    // Keep an old total as partial until every session is accounted for.
    const recorded = row.totals

    if (recorded) {
      row.partialUncached = recorded.uncached
      delete row.totals
    }

    const path = join(directory, row.name + '.jsonl')
    const folder = row.name + '.sessions'

    try {
      const source = existsSync(path) ? readFileSync(path, 'utf8') : ''

      if (missing) row.partialUncached = partialUsage(directory, source, folder)

      if (!recorded || !model || !effort || !source) continue

      const result = inspect(source, directory, [], batch.mode !== 'text', model, effort, folder)

      row.verification = result.verification

      if (result.totals) {
        row.totals = result.totals
        delete row.partialUncached
      }
    } catch (issue) {
      row.error ??= String(issue)
    }
  }

  return batch
}

function run(directory: string, batch: Batch, trials: Trial[], repeats: number, settings: Settings[]) {
  const manifest = join(directory, 'run.json')
  const lock = join(directory, 'running')

  mkdirSync(lock)

  try {
    if (existsSync(manifest)) {
      const previous = load(manifest)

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
            execute(directory, attempt, trial, side, batch, settings[side])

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

function results(directory: string, blind: boolean, grades?: string) {
  const manifest = join(directory, 'run.json')
  const batch = load(manifest)
  const pairs = paired(batch.records)
  const summary = report(batch, pairs, grades)

  if (!blind) {
    const json = JSON.stringify(summary, null, 2)

    console.log(json)

    return
  }

  if (!pairs.length) throw new Error('No complete matched pairs. Run report to check attempts')

  const answers = []

  for (const { A, B } of pairs) {
    for (const row of [A, B]) {
      const path = join(directory, row.name + '.txt')
      const answer = readFileSync(path, 'utf8')

      answers.push({
        id: row.id,
        key: row.name,
        answer
      })
    }
  }

  answers.sort((a, b) => a.key.localeCompare(b.key))

  const prefix = join(temp, 'blind-')
  const folder = mkdtempSync(prefix)
  const path = join(folder, 'answers.json')
  const json = JSON.stringify(answers, null, 2)

  writeFileSync(path, json)
  console.log('Exported pairs:', pairs.length, 'of', summary.plannedPairs)

  for (const [variant, totals] of Object.entries(summary.paired)) {
    console.log(variant, totals.elapsedMs, 'ms', totals.uncached, 'uncached tokens', totals.helpers, 'helpers', totals.withCommandErrors, 'runs with command errors')
  }

  console.log('Answers:', answers.length, path)
}

function main() {
  const args = process.argv.slice(2)
  const command = args.shift()

  if (command === 'blind' && args.length === 1) return results(args[0], true)

  if (command === 'report' && (args.length === 1 || args.length === 2)) return results(args[0], false, args[1])

  const plan = command === 'plan'
  const usage = 'Use plan|run SUITE IDS REPEATS A B [MODEL EFFORT] [--b MODEL EFFORT | --aa] [--skills|--edit] [--resume DIR] or blind DIR or report DIR [GRADES]'

  if (!(plan || command === 'run') || args.length < 5) throw new Error(usage)

  const [suite, cases, count, a, b] = args.splice(0, 5)
  let mode: Mode = 'text'
  let resume: string | undefined
  let calibration = false
  let first: Settings | undefined
  let second: Settings | undefined

  if (args.length && !args[0].startsWith('--')) {
    const [model, effort] = args.splice(0, 2)

    first = {
      model,
      effort
    }
  }

  while (args.length) {
    const flag = args.shift()

    if ((flag === '--edit' || flag === '--skills') && mode === 'text') {
      mode = flag === '--edit' ? 'edit' : 'skills'
    } else if (flag === '--resume' && !plan && !resume && args[0] && !args[0].startsWith('--')) {
      resume = args.shift()
    } else if (flag === '--aa' && !calibration) {
      calibration = true
    } else if (flag === '--b' && first && !second) {
      const [model, effort] = args.splice(0, 2)

      second = {
        model,
        effort
      }
    } else {
      throw new Error(usage)
    }
  }

  if (calibration && second) throw new Error('A/A requires the same settings on both sides')

  if (!plan && !first) throw new Error(usage)

  const flags = first && runFlags(first.model, first.effort, mode)
  const flagsB = second && runFlags(second.model, second.effort, mode)
  const changed = second && (second.model !== first?.model || second.effort !== first?.effort)
  const kind = calibration ? 'aa' : changed ? 'settings' : 'setup'
  const ids = cases.split(',')
  const repeats = Number(count)
  const trials = prepare(suite, ids, repeats, [a, b], mode, kind)
  const calls = trials.length * repeats * 2

  if (!Number.isSafeInteger(calls)) throw new Error('Too many calls')

  const setups = trials[0].setups.map(item => item.digest)
  const comparison = changed && setups[0] !== setups[1] ? 'combined' : kind
  const other = second ?? first

  console.log('Codex calls:', calls, 'mode:', mode, 'comparison:', comparison)

  if (first && other) console.log('A:', first.model, first.effort, 'B:', other.model, other.effort)

  if (comparison === 'combined') console.warn('Both setup and settings differ. Only compare the combined result.')

  if (plan || !flags || !first || !other) return

  const version = execFileSync('codex', ['--version'], { encoding: 'utf8' }).trim()

  const casesHash = trials.map(({ id, pair, files }) => ({
    id,
    pair,
    files
  }))

  const optionsA = fingerprintFlags(flags)
  const optionsB = flagsB && fingerprintFlags(flagsB)
  const options = optionsB ? [optionsA, optionsB] : optionsA
  const fingerprint = digest([version, options, mode, repeats, setups, casesHash])
  const prefix = join(temp, 'harness-evaluation-')
  const directory = resume ? resolve(resume) : mkdtempSync(prefix)

  if (resume && !existsSync(join(directory, 'run.json'))) throw new Error('No manifest to resume')

  console.log('Private results:', directory)

  const batch: Batch = {
    version,
    flags,
    flagsB,
    comparison,
    mode,
    fingerprint,
    calls,
    records: []
  }

  run(directory, batch, trials, repeats, [first, other])
}

if (import.meta.main) main()
