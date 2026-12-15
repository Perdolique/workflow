import { spawn } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { stripVTControlCharacters, styleText } from 'node:util'
import type { SkillStatus } from './skill-progress.ts'
import { SetupProgress, supportsProgress } from './setup-progress.ts'
import { SkillProgress } from './skill-progress.ts'

interface SkillSource {
  label: string;
  repo: string;
  names?: string[];
}

interface InstalledSkill {
  name: string;
  source: string | null;
}

const workflowRepo = 'perdolique/workflow'

const sources: SkillSource[] = [
  {
    label: 'Workflow skills',
    repo: workflowRepo
  },
  {
    label: 'Playwright skill',
    repo: 'microsoft/playwright-cli',
    names: ['playwright-cli']
  },
  {
    label: 'Cloudflare skills',
    repo: 'cloudflare/skills',
    names: ['basin', 'cf-cli', 'cloudflare', 'cloudflare-email-service', 'durable-objects', 'turnstile-spin', 'web-perf', 'workers-best-practices', 'workers-profiling', 'wrangler']
  },
  {
    label: 'Figma skills',
    repo: 'figma/mcp-server-guide',
    names: ['figma-use', 'figma-generate-library', 'figma-generate-design', 'figma-create-new-file']
  },
  {
    label: 'Hono skill',
    repo: 'honojs/skills',
    names: ['hono']
  }
]

const totalSteps = sources.length + 3
const home = homedir()
const args = process.argv.slice(2)
const verbose = args.includes('--verbose')
const inline = supportsProgress && !verbose
let logFile: string | undefined
let stepOutput = ''
let stepLabel = 'Startup'
let stepNumber = 0

function record(text: string) {
  if (!logFile) throw new Error('Setup log is not initialized')

  appendFileSync(logFile, text)

  stepOutput = (stepOutput + text).slice(-65536)
}

interface OutputChunk {
  text: string;
  stream?: 'stdout' | 'stderr';
}

function writeOutput({ text, stream }: OutputChunk) {
  record(text)

  if (verbose && stream) process[stream].write(text)
}

interface CommandResult {
  output: string;
  error?: Error;
}

function runCommand(program: string, args: string[], write = writeOutput): Promise<CommandResult> {
  const invocation = [program, ...args].join(' ')

  write({ text: `\n$ ${invocation}\n` })

  return new Promise((resolve, reject) => {
    const timeout = program === 'git' ? 30000 : undefined

    const child = spawn(program, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout
    })

    let stdout = ''

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')

    child.stdout.on('data', chunk => {
      stdout += chunk

      write({
        text: chunk,
        stream: 'stdout'
      })
    })

    child.stderr.on('data', chunk => {
      write({
        text: chunk,
        stream: 'stderr'
      })
    })

    child.on('error', reject)

    child.on('close', (code, signal) => {
      const output = stdout.trim()

      if (code === 0) {
        resolve({ output })
      } else {
        const reason = signal ?? `exit ${code}`
        const error = new Error(`${program} failed (${reason})`)

        resolve({
          output,
          error
        })
      }
    })
  })
}

async function command(program: string, args: string[], write = writeOutput) {
  const { output, error } = await runCommand(program, args, write)

  if (error) throw error

  return output
}

function startStep(label: string) {
  stepLabel = label
  stepNumber += 1
  stepOutput = ''

  const prefix = `[${stepNumber}/${totalSteps}] ${label}`

  record(`\n${prefix}\n`)

  return prefix
}

async function step(label: string, action: () => Promise<string>) {
  const prefix = startStep(label)
  const progress = inline ? new SetupProgress() : undefined

  if (progress) progress.startTask(label)
  else process.stdout.write(`${prefix}...\n`)

  let result: string

  try {
    result = await action()
  } finally {
    progress?.stop()
  }

  const summary = `${prefix}: ${result}\n`

  record(summary)

  const tick = styleText('green', '✓')
  const output = inline ? `  ${tick} ${label}  ${result}\n` : summary

  process.stdout.write(output)
}

async function installedSkills(write: typeof writeOutput): Promise<InstalledSkill[]> {
  const output = await command('vpx', ['skills', 'ls', '--global', '--json'], write)
  const installed = JSON.parse(output)

  if (!Array.isArray(installed)) throw new Error('Invalid skills list')

  return installed
}

async function workflowSkills(directory: string, write: typeof writeOutput): Promise<string[]> {
  const tree = join(directory, 'workflow.git')
  const url = `https://github.com/${workflowRepo}.git`

  try {
    // Read the published tree without checking out files or using the GitHub API.
    await command('git', ['clone', '--quiet', '--bare', '--depth=1', '--filter=blob:none', url, tree], write)

    const paths = await command('git', ['-C', tree, 'ls-tree', '-r', '--name-only', 'HEAD', '--', 'skills/'], write)
    const names: string[] = []

    for (const match of paths.matchAll(/^skills\/([^/\r\n]+)\/SKILL\.md$/gm)) names.push(match[1])

    if (!names.length) throw new Error('No workflow skills found')

    return names.sort()
  } finally {
    await rm(tree, {
      recursive: true,
      force: true
    })
  }
}

function resultMarker(failed: boolean, unverified: boolean) {
  if (failed) return styleText('red', '✗')

  if (unverified) return styleText('yellow', '?')

  return styleText('green', '✓')
}

function collectAdditions(names: string[], result: CommandResult, rows: Map<string, SkillStatus>) {
  // A failed batch can still contain successful installations.
  let results: unknown

  try {
    results = JSON.parse(result.output)
  } catch (error) {
    throw result.error ?? error
  }

  if (!Array.isArray(results)) throw result.error ?? new Error('Invalid skill installation results')

  for (const name of names) {
    const item = results.find(entry => entry?.name === name)

    if (!item && result.error) continue

    const status = item?.status === 'installed' ? 'Installed' : item?.status === 'failed' ? 'Failed' : 'Unverified'

    rows.set(name, status)
  }
}

function collectUpdates(names: string[], result: CommandResult, rows: Map<string, SkillStatus>) {
  // Only add supports JSON. An update can report a failed check and still exit successfully.
  const text = stripVTControlCharacters(result.output)
  const updated = new Set<string>()
  const failed = new Set<string>()
  const deleted = new Set<string>()

  for (const match of text.matchAll(/^\s*✓ Updated (\S+)\s*$/gm)) updated.add(match[1])

  for (const match of text.matchAll(/^\s*✗ Failed to update ([^\s:]+)/gm)) failed.add(match[1])

  for (const warning of text.matchAll(/deleted upstream:((?:\r?\n[ \t]*•[ \t]+[^\r\n]+)+)/g)) {
    for (const item of warning[1].matchAll(/•[ \t]+(\S+)/g)) deleted.add(item[1])
  }

  const summary = updated.size ? `Found ${updated.size} global update(s)` : '✓ All global skills are up to date'
  const verified = !result.error && text.includes(summary) && !/Failed to check|cannot be checked automatically/.test(text)
  let unchanged = 0

  for (const name of names) {
    if (updated.has(name)) rows.set(name, 'Updated')
    else if (failed.has(name)) rows.set(name, 'Failed')
    else if (deleted.has(name)) rows.set(name, 'Unverified')
    else if (verified) unchanged++
    else if (!result.error) rows.set(name, 'Unverified')
  }

  return unchanged
}

async function syncSkills(source: SkillSource, names: string[], installed: InstalledSkill[], progress?: SkillProgress) {
  const chunks: OutputChunk[] = []
  const rows = new Map<string, SkillStatus>()
  const write = (chunk: OutputChunk) => chunks.push(chunk)
  const title = source.label.replace(/ skills?$/, '')

  try {
    const repo = source.repo.toLowerCase()
    const missing = names.filter(name => !installed.some(skill => skill.name === name && skill.source?.toLowerCase() === repo))
    const existing = names.filter(name => !missing.includes(name))

    if (missing.length) {
      progress?.show(title, 'Adding', missing.length)

      const args = ['skills', 'add', source.repo, '--global', '--skill', ...missing, '--agent', 'universal', '--yes', '--json']
      const result = await runCommand('vpx', args, write)

      collectAdditions(missing, result, rows)

      if (result.error) throw result.error

      if (rows.values().some(status => status === 'Failed')) throw new Error('Some skills failed to install')
    }

    if (existing.length) {
      progress?.show(title, 'Checking', existing.length)

      const args = ['skills', 'update', '--global', ...existing, '--yes']
      const result = await runCommand('vpx', args, write)
      const unchanged = collectUpdates(existing, result, rows)

      if (progress) progress.reported += unchanged

      if (result.error) throw result.error

      if (rows.values().some(status => status === 'Failed')) throw new Error('Some skills failed to update')
    }

    return {
      source,
      title,
      chunks,
      rows
    }
  } catch (error) {
    return {
      source,
      title,
      chunks,
      rows,
      error
    }
  }
}

async function prepareSkills(directory: string) {
  const progress = inline ? new SetupProgress() : undefined

  async function check<T>(label: string, action: (write: typeof writeOutput) => Promise<T[]>) {
    const chunks: OutputChunk[] = []
    const write = (chunk: OutputChunk) => chunks.push(chunk)

    progress?.show(label)

    try {
      const items = await action(write)

      progress?.show(label, items.length)

      return {
        items,
        chunks
      }
    } catch (error) {
      progress?.show(label, 'failed')

      return {
        error,
        chunks
      }
    }
  }

  const failures: string[] = []

  function report(label: string, result: Awaited<ReturnType<typeof check>>) {
    stepLabel = label
    stepOutput = ''

    for (const chunk of result.chunks) writeOutput(chunk)

    if ('error' in result) {
      const message = recordFailure(result.error)

      failures.push(message)
    }

    progress?.draw()
  }

  const listing = check('Checking installed skills', installedSkills)
  const discovery = check('Discovering Workflow skills', write => workflowSkills(directory, write))

  progress?.start()

  // Log live results before drawing them. Keep verbose and redirected output in order.
  const listReport = listing.then(result => {
    report('Installed skills', result)

    return result
  })

  const discoveryReport = discovery.then(async result => {
    if (!progress) await listReport

    report('Workflow discovery', result)

    return result
  })

  const [installed, workflow] = await Promise.all([listReport, discoveryReport]).finally(() => progress?.stop())

  for (const message of failures) process.stderr.write(message)

  if ('error' in installed || 'error' in workflow) return

  return {
    installed: installed.items,
    workflow: workflow.items
  }
}

async function syncSources(installed: InstalledSkill[], workflow: string[]) {
  const selected = new Set<string>()

  // Two sources must never write the same global skill directory concurrently.
  for (const source of sources) {
    for (const name of source.names ?? workflow) {
      const directory = name.toLowerCase()

      if (selected.has(directory)) throw new Error(`Duplicate skill in setup: ${name}`)

      selected.add(directory)
    }
  }

  const started = performance.now()
  const progress = inline ? new SkillProgress(selected.size) : undefined
  const jobs = sources.map(source => syncSkills(source, source.names ?? workflow, installed, progress))

  const counts = {
    Installed: 0,
    Updated: 0,
    Unverified: 0,
    Failed: 0
  }

  let failed = false

  async function report(result: Awaited<ReturnType<typeof syncSkills>>) {
    // Keep each log section and any failure diagnostics together.
    const prefix = startStep(result.source.label)
    const showSource = verbose || result.rows.size > 0 || 'error' in result

    if (!progress && showSource) process.stdout.write(`${prefix}\n`)

    for (const chunk of result.chunks) writeOutput(chunk)

    for (const [name, status] of result.rows) {
      counts[status]++

      const label = status.padEnd(12)
      const row = `  ${label}${name}\n`

      record(row)

      if (!progress) process.stdout.write(row)
    }

    const failure = 'error' in result ? recordFailure(result.error) : ''

    if (progress) {
      const unverified = result.rows.values().some(status => status === 'Unverified')
      const marker = resultMarker('error' in result, unverified)

      await progress.reveal(result.title, result.rows, marker)
    }

    if (failure) {
      process.stderr.write(failure)

      failed = true
    }

    progress?.draw()
  }

  if (!progress) {
    for (const job of jobs) {
      const result = await job

      await report(result)
    }

    return !failed
  }

  progress.start()

  try {
    const reports = jobs.map(job => job.then(report))

    await Promise.all(reports)
  } finally {
    progress.stop()
  }

  const elapsed = ((performance.now() - started) / 1000).toFixed(1)
  const summary = failed ? `${progress.reported}/${selected.size} skills reported` : `${selected.size} skills processed`
  const totals = Object.entries(counts).filter(([, count]) => count > 0).map(([status, count]) => `${count} ${status.toLowerCase()}`).join(' · ')
  const marker = resultMarker(failed, counts.Unverified > 0)
  const details = totals ? `    ${totals}\n` : ''

  process.stdout.write(`\n  ${marker} ${summary} in ${elapsed}s\n${details}\n`)

  return !failed
}

async function syncCli() {
  const listOutput = await command('vp', ['list', '-g', '--json'])
  const packages = JSON.parse(listOutput)

  if (!Array.isArray(packages) || packages.some(pkg => !pkg
    || typeof pkg.name !== 'string' || typeof pkg.version !== 'string')) {
    throw new Error('Malformed global package list from vp')
  }

  const versionOutput = await command('vp', ['view', '@playwright/cli@latest', 'version', '--json'])
  const latest = JSON.parse(versionOutput)

  if (typeof latest !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(latest)) {
    throw new Error('Malformed latest Playwright CLI version from vp')
  }

  const installed = packages.find(pkg => pkg.name === '@playwright/cli')?.version

  if (installed !== latest) await command('vp', ['install', '-g', `@playwright/cli@${latest}`])

  const actual = await command('playwright-cli', ['--version'])

  if (actual !== latest) throw new Error(`Playwright CLI version mismatch: expected ${latest}, got ${actual}`)

  return installed === latest ? `current (${latest})` : installed ? `updated (${installed} -> ${latest})` : `installed (${latest})`
}

async function ensureConfig() {
  const directory = join(home, '.playwright')

  await mkdir(directory, { recursive: true })

  try {
    const path = join(directory, 'cli.config.json')

    const config = { browser: {
      browserName: 'chromium',
      launchOptions: { channel: 'chromium' }
    } }

    const json = JSON.stringify(config, null, 2)
    const content = `${json}\n`

    await writeFile(path, content, { flag: 'wx' })

    return 'created'
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') return 'kept'

    throw error
  }
}

async function main() {
  const launcher = process.platform === 'win32' ? 'setup-global-skills.ps1' : 'setup-global-skills.sh'
  const usage = `Usage: ${launcher} [--verbose]`

  if (args.some(arg => !['--verbose', '--help'].includes(arg))) throw new Error(usage)

  if (args.includes('--help')) {
    process.stdout.write(`${usage}\n`)

    return
  }

  const tempDirectory = process.platform === 'darwin' ? '/tmp' : tmpdir()
  const prefix = join(tempDirectory, 'workflow-setup-')
  const directory = await mkdtemp(prefix)

  logFile = join(directory, 'setup.log')

  await writeFile(logFile, '', { mode: 0o600 })
  process.stdout.write(`Setup log: ${logFile}\n`)

  const prepared = await prepareSkills(directory)

  if (!prepared) return

  const skillsReady = await syncSources(prepared.installed, prepared.workflow)

  if (!skillsReady) return

  await step('Playwright CLI', syncCli)

  await step('Chromium', async () => {
    await command('playwright-cli', ['install-browser', 'chromium'])

    return 'ready'
  })

  await step('Playwright config', ensureConfig)
  process.stdout.write(`Setup complete. Log: ${logFile}\n`)
}

function recordFailure(error: unknown) {
  process.exitCode = 1

  const detail = error instanceof Error ? error.stack ?? error.message : String(error)

  if (!logFile) return `${detail}\n`

  const cause = error instanceof Error && error.cause instanceof Error ? error.cause.stack : ''

  record(`${detail}\n${cause ?? ''}`)

  const lines = stepOutput.trimEnd().split('\n')
  const tail = lines.slice(-30).join('\n')

  return `Setup failed at ${stepLabel}.\n${tail}\nLog: ${logFile}\n`
}

try {
  await main()
} catch (error) {
  const message = recordFailure(error)

  process.stderr.write(message)
}
