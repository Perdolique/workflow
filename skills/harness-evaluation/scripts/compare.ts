import { execFileSync, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'

interface Suite {
  instruction_file?: string;
  evals: Task[];
}

interface Task {
  id: string | number;
  prompt: string;
  files: string[];
  follow_up?: unknown;
}

function read(path: string) {
  return readFileSync(path, 'utf8')
}

function snapshot(root: string, name: string) {
  const path = resolve(root, name)
  const real = realpathSync(path)
  const local = relative(root, real)
  const parts = local.split(sep)

  if (real !== path || parts[0] !== 'evals' || parts[1] !== 'files') {
    throw new Error('Use regular inputs under evals/files only')
  }

  const label = parts.join('/')
  const content = read(real)

  return {
    name: label,
    content
  }
}

export function prepare(suite: string, ids: string[], repeats: number, variants: string[]) {
  const unique = new Set(ids)

  if (!Number.isSafeInteger(repeats) || repeats < 1 || unique.size !== ids.length) {
    throw new Error('Use distinct case IDs and a positive integer repeat count')
  }

  const directory = dirname(suite)
  const data = read(suite)
  const { instruction_file, evals: tasks } = JSON.parse(data) as Suite
  const source = instruction_file ? resolve(directory, instruction_file) : directory
  const target = dirname(source)
  const root = realpathSync(target)
  const instructions = variants.map(path => path === '-' ? '' : read(path))

  if (instructions[0] === instructions[1]) throw new Error('The two variants are identical')

  const requests = []

  for (const id of ids) {
    const matches = tasks.filter(task => String(task.id) === id)
    const task = matches[0]

    if (matches.length !== 1 || 'follow_up' in task || !task.prompt?.trim()) {
      throw new Error(`Expected one single-turn task for ${id}`)
    }

    const files = task.files.map(name => snapshot(root, name))

    const pair = instructions.map(guidance => {
      const input = JSON.stringify({
        guidance,
        prompt: task.prompt,
        files
      })

      return 'Answer the prompt using the supplied guidance and file snapshots. Work from this message alone. Do not use tools or change files.\n' + input
    })

    requests.push({
      id,
      pair
    })
  }

  return requests
}

export function result(events: string) {
  const lines = events.trim().split('\n')
  let answer = ''
  let usage

  for (const line of lines) {
    const event = JSON.parse(line)

    if (event.type === 'thread.started' || event.type === 'turn.started') continue

    if (event.type === 'item.completed' && event.item.type === 'agent_message') {
      if (event.item.phase === 'final_answer') answer = event.item.text
    } else if (event.type === 'turn.completed') {
      usage = event.usage
    } else {
      throw new Error('Unexpected event or tool use. Inspect the local trace')
    }
  }

  if (!answer.trim() || !Number.isFinite(usage?.input_tokens) || !Number.isFinite(usage?.output_tokens)) {
    throw new Error('Missing answer or usage')
  }

  return {
    answer,
    usage
  }
}

const commonFlags = [
  'exec', '--json', '--ephemeral', '--ignore-user-config', '--skip-git-repo-check',
  '--sandbox', 'read-only', '--disable', 'shell_tool', '--disable', 'apps',
  '--disable', 'plugins', '--disable', 'multi_agent', '--disable', 'multi_agent_v2',
  '-c', 'web_search="disabled"'
]

export function runFlags(model: string, effort: string) {
  if (!model || model.startsWith('-') || /\s/.test(model) || !effort || !/^[a-z0-9_-]+$/i.test(effort)) {
    throw new Error('Provide a model ID and reasoning effort for both variants')
  }

  const setting = `model_reasoning_effort="${effort}"`

  return [...commonFlags, '--model', model, '-c', setting, '-']
}

function run(input: string, prefix: string, cwd: string, flags: string[]) {
  const start = Date.now()

  const child = spawnSync('codex', flags, {
    cwd,
    input,
    encoding: 'utf8',
    timeout: 180_000
  })

  const elapsedMs = Date.now() - start

  writeFileSync(prefix + '.jsonl', child.stdout ?? '')
  writeFileSync(prefix + '.stderr', child.stderr ?? '')

  if (child.error) throw child.error

  if (child.status !== 0) throw new Error('Codex failed. Inspect the local trace')

  const { answer, usage } = result(child.stdout)

  writeFileSync(prefix + '.txt', answer)

  return {
    elapsedMs,
    usage
  }
}

function main() {
  const [mode, suite, cases, count, a, b, model, effort] = process.argv.slice(2)
  const length = mode === 'run' ? 10 : 8

  if (process.argv.length !== length || (mode !== 'plan' && mode !== 'run')) {
    throw new Error('Usage: node compare.ts plan|run SUITE IDS REPEATS A B (append MODEL EFFORT for run)')
  }

  const ids = cases.split(',')
  const repeats = Number(count)
  const requests = prepare(suite, ids, repeats, [a, b])
  const calls = requests.length * repeats * 2

  console.log('Codex calls:', calls)

  if (mode === 'plan') return

  const flags = runFlags(model, effort)
  const temp = process.platform === 'darwin' ? '/tmp' : tmpdir()
  const prefix = join(temp, 'harness-evaluation-')
  const directory = mkdtempSync(prefix)

  console.log('Private results:', directory)

  const cli = execFileSync('codex', ['--version'], { encoding: 'utf8' })
  const version = cli.trim()
  const records = []
  const manifest = join(directory, 'run.json')

  for (let repeat = 1; repeat <= repeats; repeat++) {
    for (const [index, { id, pair }] of requests.entries()) {
      const first = (index + repeat - 1) % 2
      const order = [first, 1 - first]

      for (const side of order) {
        const name = randomUUID()
        const path = join(directory, name)
        const workspace = join(directory, 'empty-')
        const cwd = mkdtempSync(workspace)
        const input = pair[side]
        const digest = createHash('sha256').update(input).digest('hex')
        const variant = side === 0 ? 'A' : 'B'
        const metrics = run(input, path, cwd, flags)

        records.push({
          name,
          id,
          repeat,
          variant,
          digest,
          ...metrics
        })

        const report = JSON.stringify({
          version,
          flags,
          calls,
          records
        }, null, 2)

        writeFileSync(manifest, report)
      }
    }
  }
}

if (import.meta.main) main()
