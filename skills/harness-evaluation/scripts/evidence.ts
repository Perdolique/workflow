import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Asset } from './inputs.ts'

interface Usage {
  input_tokens: number;
  cached_input_tokens?: number;
  output_tokens: number;
}

function counter(n: number) {
  return Number.isSafeInteger(n) && n >= 0
}

function valid(usage: Usage) {
  const cached = usage?.cached_input_tokens === undefined ? 0 : usage.cached_input_tokens

  return counter(usage?.input_tokens) && counter(usage?.output_tokens) && counter(cached) && cached <= usage.input_tokens
}

function* events(source: string) {
  for (const line of source.trim().split('\n')) yield JSON.parse(line)
}

function findGuides(output: string, guides: Asset[], reads: Set<string>) {
  const text = output.replaceAll('\r\n', '\n')

  for (const guide of guides) {
    const body = guide.content.toString().replaceAll('\r\n', '\n').trim()

    if (body && text.includes(body)) reads.add(guide.name)
  }
}

// The final answer and counters must belong to the same single turn.
function parse(source: string, tools: boolean, guides: Asset[] = []) {
  let thread: string | undefined
  let started = false
  let answer = ''
  let usage: Usage | undefined
  let failedCommands = 0
  const helpers = new Set<string>()
  const reads = new Set<string>()

  for (const event of events(source)) {
    const item = event.item

    if (usage || answer && event.type !== 'turn.completed') throw new Error('Unexpected event after answer')

    if (event.type === 'thread.started' && !thread && !started) {
      thread = event.thread_id
    } else if (event.type === 'turn.started' && !started) {
      started = true
    } else if (event.type === 'turn.completed') {
      if (!answer.trim() || !valid(event.usage)) throw new Error('Missing answer or usage')

      usage = event.usage
    } else if (event.type === 'item.completed' && item.type === 'agent_message') {
      if (item.phase === 'final_answer') answer = item.text
    } else if (tools && event.type === 'item.started') {
      continue
    } else if (tools && event.type === 'item.completed' && item.type !== 'error') {
      if (item.type === 'command_execution' && item.exit_code === 0) {
        findGuides(item.aggregated_output ?? '', guides, reads)
      } else if (item.type === 'command_execution' || item.status === 'failed') {
        failedCommands++
      }

      if (item.type === 'collab_tool_call' && item.tool === 'spawn_agent') {
        for (const id of item.receiver_thread_ids) helpers.add(id)
      }
    } else {
      throw new Error('Unexpected event or tool use. Inspect the local trace')
    }
  }

  if (!usage) throw new Error('Missing answer or usage')

  return {
    answer,
    usage,
    thread,
    helpers,
    failedCommands,
    reads
  }
}

export function result(source: string) {
  const { answer, usage } = parse(source, false)

  return {
    answer,
    usage
  }
}

interface Setting {
  model?: string;
  effort?: string;
}

function session(path: string, guides: Asset[]) {
  const source = readFileSync(path, 'utf8')
  const reads = new Set<string>()
  const settings: Setting[] = []
  let id: string | undefined
  let parent: string | undefined
  let usage: Usage | undefined
  const failures = new Set<string | symbol>()
  let aborted = false
  let complete = false

  for (const { type, payload } of events(source)) {
    if (type === 'session_meta') {
      id = payload.id
      parent = payload.source?.subagent?.thread_spawn?.parent_thread_id
    }

    if (type === 'turn_context') settings.push({
      model: payload.model,
      effort: payload.effort
    })

    if (payload.type === 'token_count' && payload.info) usage = payload.info.total_token_usage

    if (type === 'event_msg') {
      if (payload.type === 'task_started') complete = false

      if (payload.type === 'task_complete') complete = true

      if (payload.type === 'turn_aborted' || payload.type === 'turn_failed' || payload.type === 'error') aborted = true

      const item = payload.type === 'item_completed' ? payload.item : payload
      const command = item.type === 'CommandExecution' || item.type === 'exec_command_end'

      if (command && (item.exit_code !== 0 || item.status === 'failed')) {
        // Legacy and current events can describe the same command.
        const key = item.call_id ?? item.id ?? Symbol()

        failures.add(key)
      }
    }

    if (typeof payload.output === 'string') findGuides(payload.output, guides, reads)

    if (Array.isArray(payload.output)) {
      for (const part of payload.output) {
        if (typeof part?.text === 'string') findGuides(part.text, guides, reads)
      }
    }
  }

  return {
    id,
    parent,
    complete: complete && !aborted,
    failedCommands: failures.size,
    settings,
    usage,
    reads: [...reads]
  }
}

export function inspect(source: string, home: string, assets: Asset[], tools: boolean, model: string, effort: string) {
  const guides = assets.filter(file => file.name.endsWith('/SKILL.md'))
  const turn = parse(source, tools, guides)
  const files = globSync('sessions/**/rollout-*.jsonl', { cwd: home })
  const sessions = []
  const parents = new Map<string, string | undefined>()
  let input = 0
  let output = 0
  let cached = 0
  let mismatch = false
  let missing = false

  for (const file of files) {
    const path = join(home, file)
    const trace = session(path, guides)

    if (!trace.id || parents.has(trace.id)) throw new Error('Ambiguous session ID')

    if (trace.id === turn.thread) {
      for (const name of trace.reads) turn.reads.add(name)

      trace.reads = [...turn.reads]

      // The CLI and main session can both record the same command.
      turn.failedCommands = Math.max(turn.failedCommands, trace.failedCommands)
    }

    parents.set(trace.id, trace.parent)
    sessions.push(trace)

    if (!trace.complete || !trace.settings.length) missing = true

    for (const setting of trace.settings) {
      if (!setting.model || !setting.effort) missing = true
      else if (setting.model !== model || setting.effort !== effort) mismatch = true
    }

    // Each session reports cumulative usage. Count only its last snapshot.
    const usage = trace.usage

    if (!usage || !valid(usage)) {
      missing = true
      continue
    }

    if (trace.id === turn.thread && (usage.input_tokens !== turn.usage.input_tokens || usage.output_tokens !== turn.usage.output_tokens || usage.cached_input_tokens !== turn.usage.cached_input_tokens)) {
      missing = true
    }

    input += usage.input_tokens
    output += usage.output_tokens

    if (usage.cached_input_tokens === undefined) missing = true
    else cached += usage.cached_input_tokens
  }

  if (!turn.thread || !parents.has(turn.thread) || parents.get(turn.thread)) missing = true

  for (const id of turn.helpers) if (parents.get(id) !== turn.thread) missing = true

  for (const id of parents.keys()) {
    let root: string | undefined = id

    for (let i = 0; root && i < parents.size && root !== turn.thread; i++) root = parents.get(root)

    if (root !== turn.thread) missing = true
  }

  const verification = mismatch ? 'mismatch' : missing ? 'unverified' : 'matched'
  const helpers = sessions.filter(trace => trace.id !== turn.thread)
  const failedCommands = helpers.reduce((count, trace) => count + trace.failedCommands, turn.failedCommands)

  const totals = missing ? undefined : {
    input,
    cached,
    output,
    uncached: input - cached + output
  }

  return {
    answer: turn.answer,
    usage: turn.usage,
    thread: turn.thread,
    failedCommands,
    verification,
    sessions,
    totals
  }
}
