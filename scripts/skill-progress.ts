import timers from 'node:timers/promises'
import { styleText } from 'node:util'
import { LiveProgress } from './setup-progress.ts'

const skillColours = {
  Installed: 'green',
  Updated: 'cyan',
  Unverified: 'yellow',
  Failed: 'red'
} as const

export type SkillStatus = keyof typeof skillColours

interface SkillRow {
  name: string;
  status: SkillStatus;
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

    if (!shown.length) return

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
