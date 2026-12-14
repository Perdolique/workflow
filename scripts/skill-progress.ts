import { writeSync } from 'node:fs'
import { clearScreenDown, moveCursor } from 'node:readline'
import timers from 'node:timers/promises'
import { styleText } from 'node:util'

const frames = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'

const skillColours = {
  Installed: 'green',
  Updated: 'cyan',
  Unchanged: 'gray',
  Unverified: 'yellow',
  Failed: 'red'
} as const

export type SkillStatus = keyof typeof skillColours

interface SkillRow {
  name: string;
  status: SkillStatus;
}

export function hideCursor() {
  function interrupt(code: number) {
    // The shell prompt would otherwise overwrite the top of the live block.
    writeSync(1, '\r \x1b[J\r')
    process.exit(code)
  }

  // A signal can bypass finally. Restore the terminal synchronously on exit.
  process.once('exit', () => writeSync(1, '\x1b[?25h'))
  process.once('SIGINT', () => interrupt(130))
  process.once('SIGTERM', () => interrupt(143))
  process.stdout.write('\x1b[?25l')
}

function formatRow({ name, status }: SkillRow, width = Infinity) {
  if (width < 30) {
    const short = name.slice(0, width - 4)
    const styled = styleText(skillColours[status], short)

    return `    ${styled}`
  }

  const label = status.padEnd(12)
  const styled = styleText(skillColours[status], label)
  const visible = name.slice(0, width - 16)

  return `    ${styled}${visible}`
}

abstract class LiveProgress {
  private visible = false
  private frame = 0
  private timer?: NodeJS.Timeout

  protected abstract lines(width: number, height: number, spinner: string): string[]

  start() {
    this.draw()

    this.timer = setInterval(() => {
      this.frame = (this.frame + 1) % frames.length

      this.draw()
    }, 90)
  }

  protected clear() {
    if (!this.visible) return

    // Clearing from column zero can push the entire screen into tmux history.
    process.stdout.write(' ')
    clearScreenDown(process.stdout)
    process.stdout.write('\r')

    this.visible = false
  }

  draw() {
    this.clear()

    // Leave space for the cursor and avoid wrapping the live rows.
    const width = (process.stdout.columns || 80) - 1
    const height = (process.stdout.rows || 24) - 1

    if (width < 5 || height < 1) return

    const spinner = styleText('cyan', frames[this.frame])
    const lines = this.lines(width, height, spinner)

    if (!lines.length) return

    const block = lines.join('\n')

    process.stdout.write(`${block}\n`)

    // Keep the cursor at the top so a resize can reflow the old rows safely.
    moveCursor(process.stdout, 0, -lines.length)

    this.visible = true
  }

  stop() {
    clearInterval(this.timer)
    this.clear()
  }
}

export class PreparationProgress extends LiveProgress {
  private readonly checks = new Map<string, number | 'failed' | undefined>()

  show(label: string, result?: number | 'failed') {
    this.checks.set(label, result)
  }

  protected lines(width: number, height: number, spinner: string) {
    const lines: string[] = []

    for (const [label, result] of this.checks) {
      if (lines.length >= height) break

      let marker = spinner
      let details = label

      if (result === 'failed') marker = styleText('red', '✗')
      else if (result !== undefined) {
        marker = styleText('green', '✓')
        details = `${label}  ${result} found`
      }

      const title = details.slice(0, width - 4)

      lines.push(`  ${marker} ${title}`)
    }

    return lines
  }
}

export class SkillProgress extends LiveProgress {
  private readonly active = new Map<string, string | SkillRow[]>()
  reported = 0
  private readonly total: number

  constructor(total: number) {
    super()

    this.total = total
  }

  show(name: string, action: 'Checking' | 'Adding', count: number) {
    const verb = action.padEnd(8)
    const amount = String(count).padStart(2)

    this.active.set(name, `${verb} ${amount}`)
  }

  async reveal(title: string, rows: Map<string, SkillStatus>, marker: string) {
    const shown: SkillRow[] = []

    this.active.set(title, shown)

    for (const [name, status] of rows) {
      if (shown.length) await timers.setTimeout(150)

      shown.push({
        name,
        status
      })

      this.reported++

      if (shown.length < rows.size) this.draw()
    }

    // Move the full group into terminal history once its last row is ready.
    this.active.delete(title)
    this.clear()

    const lines = shown.map(row => formatRow(row))

    lines.unshift(`\n  ${marker} ${title}`)

    const block = lines.join('\n')

    process.stdout.write(`${block}\n`)
  }

  protected lines(width: number, height: number, spinner: string) {
    const count = `${this.reported}/${this.total}`

    if (width < count.length) return []

    const lines: string[] = []
    let available = height - 1 - this.active.size
    let groups = this.active.values().reduce((count, state) => Array.isArray(state) ? count + 1 : count, 0)

    for (const [source, state] of this.active) {
      if (lines.length >= height - 1) break

      const name = source.padEnd(10)
      const details = width >= 26 && typeof state === 'string' ? `${name} ${state}` : source
      const title = details.slice(0, width - 4)

      lines.push(`  ${spinner} ${title}`)

      if (typeof state === 'string' || available <= 0) continue

      // Share the remaining lines between groups and keep their newest rows visible.
      const limit = Math.ceil(available / groups)
      const recent = state.slice(-limit)

      for (const row of recent) {
        const line = formatRow(row, width)

        lines.push(line)
      }

      available -= recent.length
      groups--
    }

    const size = Math.min(17, width - count.length - 2)

    if (size >= 4) {
      const completed = Math.floor(size * this.reported / this.total)
      const filled = '━'.repeat(completed)
      const empty = '─'.repeat(size - completed)
      const bar = styleText('cyan', filled) + styleText('gray', empty)

      lines.push(`${bar}  ${count}`)
    } else {
      lines.push(count)
    }

    return lines
  }
}
