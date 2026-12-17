import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

export type Mode = 'text' | 'skills' | 'edit'
export type Comparison = 'setup' | 'settings' | 'aa'

export interface Asset {
  name: string;
  content: Buffer;
}

function collect(path: string, name: string, assets: Asset[]) {
  const entry = lstatSync(path)

  if (entry.isFile()) {
    const content = readFileSync(path)

    assets.push({
      name,
      content
    })

    return
  }

  if (!entry.isDirectory()) throw new Error(`Expected a regular file or directory: ${path}`)

  const children = readdirSync(path).sort()

  for (const child of children) {
    const entryName = child.toLowerCase()

    if (['evals', '.git', 'node_modules', '.ds_store'].includes(entryName)) continue

    const source = join(path, child)
    const target = `${name}/${child}`

    collect(source, target, assets)
  }
}

function setup(path: string) {
  const assets: Asset[] = []

  if (path === '-') return assets

  const root = realpathSync(path)
  const entries = readdirSync(root)

  if (entries.includes('SKILL.md')) {
    const guide = join(root, 'SKILL.md')
    const entry = lstatSync(guide)

    if (!entry.isFile()) throw new Error('Expected a regular SKILL.md')

    const text = read(guide)
    const name = /^name: *([a-z0-9-]+) *\r?$/m.exec(text)?.[1]

    if (!name) throw new Error('Expected a skill name in SKILL.md')

    collect(root, `.agents/skills/${name}`, assets)
  } else {
    if (entries.includes('AGENTS.md')) collect(join(root, 'AGENTS.md'), '.codex/AGENTS.md', assets)

    if (entries.includes('skills')) collect(join(root, 'skills'), '.agents/skills', assets)

    if (!assets.length) throw new Error('Expected SKILL.md, skills/ or AGENTS.md')
  }

  return assets
}

function variant(path: string, mode: Mode) {
  const guidance = mode === 'text' && path !== '-' ? read(path) : ''
  const assets = mode === 'text' ? [] : setup(path)
  const hash = createHash('sha256')

  hash.update(guidance)

  for (const file of assets) {
    const header = JSON.stringify([file.name, file.content.length])

    hash.update(header)
    hash.update(file.content)
  }

  return {
    guidance,
    assets,
    digest: hash.digest('hex')
  }
}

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
  const entry = lstatSync(real)
  const fixture = parts[0] === 'evals' && parts[1] === 'files'
  const reference = parts[0] === 'references' && parts.length === 2 && /^[\w-]+\.md$/.test(parts[1])

  if (!entry.isFile() || real !== path || !(fixture || reference)) {
    throw new Error('Use regular inputs under evals/files or a named references/*.md file')
  }

  const label = parts.join('/')
  const content = read(real)

  return {
    name: label,
    content
  }
}

export function prepare(suite: string, ids: string[], repeats: number, variants: string[], mode: Mode = 'text', comparison: Comparison = 'setup') {
  const unique = new Set(ids)

  if (!Number.isSafeInteger(repeats) || repeats < 1 || !ids.length || unique.size !== ids.length) {
    throw new Error('Use distinct case IDs and a positive integer repeat count')
  }

  const directory = dirname(suite)
  const data = read(suite)
  const { instruction_file, evals: tasks } = JSON.parse(data) as Suite
  const source = instruction_file ? resolve(directory, instruction_file) : directory
  const target = dirname(source)
  const root = realpathSync(target)
  const setups = variants.map(path => variant(path, mode))

  if (setups.length !== 2) throw new Error('Provide exactly two variants')

  const same = setups[0].digest === setups[1].digest

  if (same && comparison === 'setup') throw new Error('The two variants are identical. Use --aa to measure noise')

  if (!same && comparison === 'aa') throw new Error('A/A requires the same setup on both sides')

  const requests = []

  for (const id of ids) {
    const matches = tasks.filter(task => String(task.id) === id)
    const task = matches[0]

    if (matches.length !== 1 || 'follow_up' in task || !task.prompt?.trim()) {
      throw new Error(`Expected one single-turn task for ${id}`)
    }

    const files = task.files.map(name => snapshot(root, name))
    const names = new Set(files.map(file => file.name))

    if (names.size !== files.length) throw new Error('Duplicate case input')

    const pair = setups.map(({ guidance }) => {
      if (mode !== 'text') return task.prompt

      const input = JSON.stringify({
        guidance,
        prompt: task.prompt,
        files
      })

      return 'Answer the prompt using the supplied guidance and file snapshots. Work from this message alone. Do not use tools or change files.\n' + input
    })

    requests.push({
      id,
      files,
      setups,
      pair
    })
  }

  return requests
}
