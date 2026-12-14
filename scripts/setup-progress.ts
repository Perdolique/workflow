import { writeSync } from 'node:fs'
import { clearScreenDown, moveCursor } from 'node:readline'
import { styleText } from 'node:util'

const frames = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'

export const supportsProgress = process.stdout.isTTY && process.env.TERM !== 'dumb'

function hideCursor() {
  function interrupt(code: number) {
    // The shell prompt would otherwise overwrite the top of the live block.
    writeSync(1, '\r \x1b[J\r')
    process.exit(code)
  }

  // A signal can bypass finally. Restore the terminal synchronously on exit.
  const show = () => writeSync(1, '\x1b[?25h')
  const onInterrupt = () => interrupt(130)
  const onTerminate = () => interrupt(143)

  process.once('exit', show)
  process.once('SIGINT', onInterrupt)
  process.once('SIGTERM', onTerminate)
  process.stdout.write('\x1b[?25l')

  return () => {
    process.off('exit', show)
    process.off('SIGINT', onInterrupt)
    process.off('SIGTERM', onTerminate)
    process.stdout.write('\x1b[?25h')
  }
}

export abstract class LiveProgress {
  private visible = false
  private restoreCursor?: () => void
  private frame = 0
  private timer?: NodeJS.Timeout

  protected abstract lines(width: number, height: number, spinner: string): string[]

  start() {
    this.restoreCursor ??= hideCursor()

    this.draw()

    if (this.timer) return

    this.timer = setInterval(() => {
      this.frame = (this.frame + 1) % frames.length

      this.draw()
    }, 90)
  }

  clear() {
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

    this.timer = undefined

    this.clear()
    this.restoreCursor?.()

    this.restoreCursor = undefined
  }
}

export class SetupProgress extends LiveProgress {
  private readonly checks = new Map<string, number | 'failed' | undefined>()

  startTask(label: string) {
    this.checks.clear()
    this.show(label)
    this.start()
  }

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

      const available = width - 4
      const title = details.length > available ? details.slice(0, available - 1).trimEnd() + '…' : details

      lines.push(`  ${marker} ${title}`)
    }

    return lines
  }
}
