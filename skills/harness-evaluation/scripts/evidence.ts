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

interface Guide {
  name: string;
  body: string;
}

interface Answer {
  text: string;
  delivery?: string;
}

function findGuides(output: string, guides: Guide[], reads: Set<string>) {
  if (!guides.length || !output) return

  const text = output.replaceAll('\r\n', '\n')

  for (const { name, body } of guides) if (body && text.includes(body)) reads.add(name)
}

// The final answer and counters must belong to the same single turn.
function parse(source: string, tools: boolean, guides: Guide[] = []) {
  let thread: string | undefined
  let started = false
  let answer: Answer | undefined
  let usage: Usage | undefined
  let failedCommands = 0
  let refused = 0
  const helpers = new Set<string>()
  const reads = new Set<string>()

  for (const event of events(source)) {
    const item = event.item

    // Codex 0.180 emits an async message as a final answer just before its tool call.
    const asyncMessage = tools && answer && answer.delivery === undefined
      && event.type === 'item.completed' && item.type === 'tool_call'
      && (item.tool === 'request_user_input_async' || item.tool === 'send_message_to_user_async')

    if (asyncMessage) answer = undefined

    if (usage || answer && event.type !== 'turn.completed') throw new Error('Unexpected event after answer')

    if (event.type === 'thread.started' && !thread && !started) {
      thread = event.thread_id
    } else if (event.type === 'turn.started' && !started) {
      started = true
    } else if (event.type === 'turn.completed') {
      if (!answer?.text.trim() || !valid(event.usage)) throw new Error('Missing answer or usage')

      usage = event.usage
    } else if (event.type === 'item.completed' && item.type === 'agent_message') {
      if (item.phase === 'final_answer' && item.delivery !== 'async') answer = item
    } else if (tools && event.type === 'item.started') {
      continue
    } else if (tools && event.type === 'item.completed' && item.type !== 'error') {
      if (item.type === 'command_execution' && item.exit_code === 0) {
        findGuides(item.aggregated_output ?? '', guides, reads)
      } else if (item.type === 'command_execution' || item.status === 'failed') {
        failedCommands++
      }

      if (item.type === 'collab_tool_call' && item.tool === 'spawn_agent') {
        const recipients = item.receiver_thread_ids ?? []

        if (item.status === 'failed' && !recipients.length) refused++

        for (const id of recipients) helpers.add(id)
      }
    } else {
      throw new Error('Unexpected event or tool use. Inspect the local trace')
    }
  }

  if (!answer || !usage) throw new Error('Missing answer or usage')

  return {
    answer: answer.text,
    usage,
    thread,
    helpers,
    refused,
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

interface Launch extends Setting {
  path?: string;
}

function session(path: string, guides: Guide[]) {
  const source = readFileSync(path, 'utf8')
  const reads = new Set<string>()
  const settings: Setting[] = []
  const launches: Launch[] = []
  let id: string | undefined
  let parent: string | undefined
  let agent: string | undefined
  let usage: Usage | undefined
  const failures = new Set<string | symbol>()
  let aborted = false
  let complete = false
  let started = false
  let start = 0
  let snapshot: Usage | undefined

  for (const { type, payload } of events(source)) {
    if (type === 'session_meta') {
      const spawn = payload.source?.subagent?.thread_spawn

      id = payload.id
      parent = payload.parent_thread_id ?? spawn?.parent_thread_id
      agent = payload.agent_path ?? spawn?.agent_path
    }

    if (type === 'response_item' && payload.type === 'function_call' && payload.name === 'spawn_agent') {
      const request = JSON.parse(payload.arguments)
      const path = request.task_name ? `${agent ?? '/root'}/${request.task_name}` : undefined

      launches.push({
        path,
        model: request.model,
        effort: request.reasoning_effort
      })
    }

    if (type === 'turn_context') settings.push({
      model: payload.model,
      effort: payload.effort
    })

    if (payload.type === 'token_count' && payload.info) snapshot = payload.info.total_token_usage

    if (type === 'event_msg') {
      if (payload.type === 'task_started') {
        if (started) aborted = true

        started = true
        start = settings.length
        complete = false
        snapshot = undefined
      }

      if (payload.type === 'task_complete') {
        // A follow-up cannot borrow settings or counters from the previous turn.
        if (settings.length === start || !snapshot || !valid(snapshot)) aborted = true

        usage = snapshot
        snapshot = undefined
        start = settings.length
        started = false
        complete = true
      }

      if (payload.type === 'turn_aborted' || payload.type === 'turn_failed' || payload.type === 'error') aborted = true

      const item = payload.type === 'item_completed' ? payload.item : payload
      const command = item.type === 'CommandExecution' || item.type === 'exec_command_end'

      if (command && (item.exit_code !== 0 || item.status === 'failed')) {
        // Legacy and current events can describe the same command.
        const key = item.call_id ?? item.id ?? Symbol()

        failures.add(key)
      }
    }

    if (!guides.length) continue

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
    agent,
    launches,
    complete: complete && !aborted && settings.length === start,
    failedCommands: failures.size,
    settings,
    usage,
    reads: [...reads]
  }
}

// After a failed call, count only the last valid snapshot for each session.
function recover(source: string, costs: Map<string, number>) {
  let id: string | undefined
  let tokens: number | undefined
  let ended = false

  try {
    for (const event of events(source)) {
      if (event.type === 'session_meta' || event.type === 'thread.started') {
        if (id) return

        id = event.thread_id ?? event.payload?.id
      }

      const end = event.type === 'turn.completed'

      if (end && ended) return

      if (end) ended = true

      if (!end && event.payload?.type !== 'token_count') continue

      const usage = end ? event.usage : event.payload.info?.total_token_usage

      if (!valid(usage) || usage.cached_input_tokens === undefined) continue

      tokens = usage.input_tokens - usage.cached_input_tokens + usage.output_tokens
    }
  } catch (issue) {
    // A cut-off last line does not invalidate earlier snapshots.
    if (!(issue instanceof SyntaxError)) throw issue
  }

  if (id && tokens !== undefined) costs.set(id, tokens)
}

export function partialUsage(home: string, output: string, folder = 'sessions') {
  const root = join(home, folder)
  const files = globSync('**/rollout-*.jsonl', { cwd: root })
  const costs = new Map<string, number>()

  for (const file of files) {
    const path = join(root, file)
    const source = readFileSync(path, 'utf8')

    recover(source, costs)
  }

  recover(output, costs)

  if (!costs.size) return

  let total = 0

  for (const tokens of costs.values()) total += tokens

  return total
}

export function inspect(source: string, home: string, assets: Asset[], tools: boolean, model: string, effort: string, folder = 'sessions') {
  const guides = []

  for (const { name, content } of assets) {
    if (!name.endsWith('/SKILL.md') && !/\/references\/.*\.md$/.test(name)) continue

    const body = content.toString().replaceAll('\r\n', '\n').trim()

    guides.push({
      name,
      body
    })
  }

  const turn = parse(source, tools, guides)
  const root = join(home, folder)
  const files = globSync('**/rollout-*.jsonl', { cwd: root })
  const sessions = []
  const byId = new Map<string, ReturnType<typeof session>>()
  let input = 0
  let output = 0
  let cached = 0
  let mismatch = false
  let missing = false

  for (const file of files) {
    const path = join(root, file)
    const trace = session(path, guides)

    if (!trace.id || byId.has(trace.id)) throw new Error('Ambiguous session ID')

    if (trace.id === turn.thread) {
      for (const name of trace.reads) turn.reads.add(name)

      trace.reads = [...turn.reads]

      // The CLI and main session can both record the same command.
      turn.failedCommands = Math.max(turn.failedCommands, trace.failedCommands)
    }

    byId.set(trace.id, trace)
    sessions.push(trace)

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

  if (!turn.thread || !byId.has(turn.thread) || byId.get(turn.thread)?.parent) missing = true

  for (const id of turn.helpers) if (byId.get(id)?.parent !== turn.thread) missing = true

  for (const trace of sessions) {
    if (!trace.complete || !trace.settings.length) missing = true

    let refused = trace.id === turn.thread ? turn.refused : 0

    for (const launch of trace.launches) {
      const children = sessions.filter(child => child.parent === trace.id && child.agent && child.agent === launch.path)

      if (!children.length && refused) refused--
      else if (children.length !== 1) missing = true
    }

    // Follow this helper's own launch chain. A specialist may use a different effort.
    let node = trace
    let expectedModel: string | undefined
    let expectedEffort: string | undefined

    for (let i = 0; node.parent && i < byId.size; i++) {
      const parent = byId.get(node.parent)

      if (!parent) break

      const requests = parent.launches.filter(request => request.path && request.path === node.agent)

      if (requests.length !== 1) break

      expectedModel ??= requests[0].model
      expectedEffort ??= requests[0].effort
      node = parent
    }

    if (node.id !== turn.thread) {
      missing = true
      continue
    }

    for (const setting of trace.settings) {
      if (!setting.model || !setting.effort) missing = true
      else if (setting.model !== (expectedModel ?? model) || setting.effort !== (expectedEffort ?? effort)) mismatch = true
    }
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
