import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { pathToFileURL } from 'node:url'
import { inspect } from '../skills/harness-evaluation/scripts/evidence.ts'
import { prepare, result, runFlags } from '../skills/harness-evaluation/scripts/compare.ts'

function temporary(t: TestContext) {
  const temp = process.platform === 'darwin' ? '/tmp' : tmpdir()
  const prefix = join(temp, 'paired-test-')
  const directory = mkdtempSync(prefix)
  const root = realpathSync(directory)

  t.after(() => rm(root, {
    recursive: true,
    force: true
  }))

  return root
}

test('each request contains only its guidance and the selected case inputs', t => {
  const root = temporary(t)
  const folder = join(root, 'evals', 'files')

  mkdirSync(folder, { recursive: true })

  const fixture = join(folder, 'task.txt')

  writeFileSync(fixture, 'input')

  const suite = join(root, 'evals', 'evals.json')
  const guidance = join(root, 'guide.md')
  const references = join(root, 'references')
  const roles = join(references, 'roles.md')

  mkdirSync(references)
  writeFileSync(roles, 'Review roles')
  writeFileSync(guidance, 'candidate')

  const evals = [
    {
      id: 1,
      prompt: 'Explain',
      files: [fixture],
      expected_output: 'secret',
      expectations: ['secret']
    },
    {
      id: 2,
      prompt: 'secret',
      files: []
    },
    {
      id: 3,
      prompt: 'Read',
      files: ['evals/files/../evals.json']
    },
    {
      id: 4,
      prompt: 'Ask',
      files: [],
      follow_up: 'Then do'
    },
    {
      id: 5,
      prompt: 'Check the roles',
      files: ['references/roles.md']
    }
  ]

  const data = JSON.stringify({ evals })

  writeFileSync(suite, data)

  const variants = ['-', guidance]
  const rules = join(root, 'rules', 'evals', 'files')

  mkdirSync(rules, { recursive: true })

  const ruleInput = join(rules, 'task.txt')

  writeFileSync(ruleInput, 'instruction input')

  const taskCase = {
    id: 'check',
    prompt: 'Explain',
    files: ['evals/files/task.txt']
  }

  const other = JSON.stringify({
    instruction_file: '../rules/AGENTS.md',
    evals: [taskCase]
  })

  const otherSuite = join(root, 'evals', 'other.json')

  writeFileSync(otherSuite, other)

  const [instruction] = prepare(otherSuite, ['check'], 1, variants)

  assert.match(instruction.pair[0], /instruction input/)

  const [task] = prepare(suite, ['1'], 1, variants)
  const [a, b] = task.pair

  assert.match(a, /Explain/)
  assert.match(a, /"name":"evals\/files\/task.txt","content":"input"/)

  const privatePath = a.includes('paired-test-')

  assert.equal(privatePath, false)
  assert.doesNotMatch(a, /secret|candidate/)

  const expected = a.replace('"guidance":""', '"guidance":"candidate"')

  assert.equal(b, expected)
  assert.throws(() => prepare(suite, ['3'], 1, variants), /regular inputs/)
  assert.throws(() => prepare(suite, ['4'], 1, variants), /single-turn/)
  assert.throws(() => prepare(suite, ['1', '1'], 1, variants), /distinct/)
  assert.throws(() => prepare(suite, ['1'], 1, ['-', '-']), /identical/)
  assert.throws(() => prepare(suite, ['1'], 1, variants, 'text', 'aa'), /same setup/)

  const [reference] = prepare(suite, ['5'], 1, variants)

  assert.equal(reference.files[0].name, 'references/roles.md')
  assert.match(reference.pair[0], /Review roles/)
})

test('only completed text answers with usage count as evidence', () => {
  const message = '{"type":"item.completed","item":{"type":"agent_message","phase":"final_answer","text":"Done"}}'
  const end = '{"type":"turn.completed","usage":{"input_tokens":8,"output_tokens":2}}'
  const events = `${message}\n${end}\n`
  const actual = result(events)

  assert.deepEqual(actual, {
    answer: 'Done',

    usage: {
      input_tokens: 8,
      output_tokens: 2
    }
  })

  assert.throws(() => result(message), /Missing/)

  const partial = events.replace('final_answer', 'commentary')

  assert.throws(() => result(partial), /Missing/)

  const question = message.replace('"text":"Done"', '"delivery":"async","text":"Which one?"')
  const questionOnly = `${question}\n${end}`
  const followedByAnswer = `${question}\n${events}`

  assert.throws(() => result(questionOnly), /Missing/)

  const reply = result(followedByAnswer)

  assert.deepEqual(reply, actual)

  const tool = '{"type":"item.completed","item":{"type":"command_execution"}}\n'

  assert.throws(() => result(tool + events), /Unexpected/)
})

test('async notices in CLI output need a separate final answer', t => {
  const root = temporary(t)
  const message = '{"type":"item.completed","item":{"type":"agent_message","phase":"final_answer","text":"Which one?"}}'
  const call = '{"type":"item.completed","item":{"type":"tool_call","tool":"request_user_input_async"}}'
  const update = '{"type":"item.completed","item":{"type":"tool_call","tool":"send_message_to_user_async","status":"failed"}}'
  const answer = message.replace('Which one?', 'Done')
  const end = '{"type":"turn.completed","usage":{"input_tokens":8,"output_tokens":2}}'
  const question = `${message}\n${call}`
  const events = `${message}\n${update}\n${question}\n${answer}\n${end}`
  const questionOnly = `${question}\n${end}`
  const duplicate = `${message}\n${answer}\n${end}`
  const labelled = events.replace('"phase":', '"delivery":"unknown","phase":')
  const unrelated = events.replace('request_user_input_async', 'exec')
  const check = (source: string) => inspect(source, root, [], true, 'm', 'medium')
  const reply = check(events)

  assert.equal(reply.answer, 'Done')
  assert.equal(reply.failedCommands, 1)
  assert.throws(() => result(events), /Unexpected/)
  assert.throws(() => check(questionOnly), /Missing answer/)
  assert.throws(() => check(duplicate), /Unexpected/)
  assert.throws(() => check(labelled), /Unexpected/)
  assert.throws(() => check(unrelated), /Unexpected/)
})

test('the batch disables search and requests an explicit model and effort', () => {
  const flags = runFlags('model-a', 'high')
  const search = flags.indexOf('--web-search')
  const settings = flags.slice(-5)

  assert.equal(flags[search + 1], 'disabled')
  assert.deepEqual(settings, ['--model', 'model-a', '--effort', 'high', '-'])
  assert.throws(() => runFlags('', 'high'), /model ID/)
  assert.throws(() => runFlags('model-a', ''), /reasoning effort/)
})

test('one answer cannot borrow usage from another turn or a broken counter', () => {
  const answer = '{"type":"item.completed","item":{"type":"agent_message","phase":"final_answer","text":"First"}}'
  const end = '{"type":"turn.completed","usage":{"input_tokens":10,"output_tokens":2}}'
  const events = `${answer}\n${end}`
  const second = end.replace('10', '91')

  assert.throws(() => result(`${events}\n{"type":"turn.started"}\n${second}`))
  assert.throws(() => result(`${events}\n${second}`))
  assert.throws(() => result(`${answer}\n${events}`))
  assert.throws(() => result(`${end}\n${answer}`))
  assert.throws(() => result(events.replace('10', '-1')))
  assert.throws(() => result(events.replace('10', '1.5')))
  assert.throws(() => result(events.replace('"input_tokens"', '"cached_input_tokens":11,"input_tokens"')))
})

function lines(items: unknown[]) {
  return items.map(item => JSON.stringify(item)).join('\n')
}

interface TraceOptions {
  model?: string;
  parent?: string;
  events?: unknown[];
  launch?: unknown;
  followUp?: unknown[];
}

function traces(t: TestContext) {
  const root = temporary(t)
  const folder = join(root, 'sessions')

  const usage = {
    input_tokens: 80,
    cached_input_tokens: 50,
    output_tokens: 10
  }

  mkdirSync(folder)

  function trace(id: string, effort?: string, options: TraceOptions = {}) {
    const { parent = 'main', model = 'm', launch, events = [], followUp = [] } = options

    const requests = launch ? [{
      type: 'response_item',
      payload: launch
    }] : []

    const path = join(folder, 'rollout-' + id + '.jsonl')

    const payload = {
      type: 'token_count',
      info: { total_token_usage: usage }
    }

    const spawn = {
      parent_thread_id: parent,
      agent_path: '/root/review'
    }

    const source = id === 'main' ? 'exec' : { subagent: { thread_spawn: spawn } }
    const text = id === 'main' ? 'guide' : 'guide text\n'

    const response = {
      type: 'custom_tool_call_output',

      output: [{
        type: 'input_text',
        text
      }]
    }

    const contents = lines([
      {
        type: 'session_meta',

        payload: {
          id,
          source
        }
      },
      {
        type: 'turn_context',

        payload: {
          model,
          effort
        }
      },
      {
        type: 'response_item',
        payload: response
      },
      ...requests,
      {
        type: 'event_msg',
        payload
      },
      {
        type: 'event_msg',
        payload
      },
      ...events.map(payload => ({
        type: 'event_msg',
        payload
      })),
      {
        type: 'event_msg',
        payload: { type: 'task_complete' }
      },
      ...followUp
    ])

    writeFileSync(path, contents)
  }

  const source = lines([
    {
      type: 'thread.started',
      thread_id: 'main'
    },
    { type: 'turn.started' },
    {
      type: 'item.completed',

      item: {
        type: 'collab_tool_call',
        tool: 'spawn_agent',
        receiver_thread_ids: ['child']
      }
    },
    {
      type: 'item.completed',

      item: {
        type: 'command_execution',
        exit_code: 0,
        aggregated_output: 'guide text\n'
      }
    },
    {
      type: 'item.completed',

      item: {
        type: 'agent_message',
        phase: 'final_answer',
        text: 'Done'
      }
    },
    {
      type: 'turn.completed',
      usage
    }
  ])

  const content = Buffer.from('guide text')
  const name = '.agents/skills/sample/SKILL.md'

  const check = () => inspect(source, root, [{
    name,
    content
  }], true, 'm', 'medium')

  function verify(expected: string) {
    const evidence = check()

    assert.equal(evidence.verification, expected)
  }

  function verifyFailedCommand() {
    const evidence = check()

    assert.equal(evidence.failedCommands, 1)
  }

  const inherit = {
    type: 'function_call',
    name: 'spawn_agent',
    arguments: '{"task_name":"review"}'
  }

  trace('main', 'medium', { launch: inherit })

  return {
    root,
    trace,
    verify,
    check,
    source,
    name,
    content,
    inherit,
    usage,
    verifyFailedCommand
  }
}

test('a refused launch is a failed tool call, while a lost helper trace leaves the result unverified', t => {
  const { root, source, verify, trace, inherit } = traces(t)
  const refused = source.replace('"receiver_thread_ids":["child"]', '"receiver_thread_ids":[],"status":"failed"')
  const refusal = inspect(refused, root, [], true, 'm', 'medium')

  assert.equal(refusal.verification, 'matched')
  assert.equal(refusal.failedCommands, 1)
  verify('unverified')

  const missingName = {
    ...inherit,
    arguments: '{}'
  }

  trace('child', 'medium', { launch: missingName })
  verify('unverified')
})

test('helper follow-ups need fresh settings and cumulative counters', t => {
  const { trace, verify, usage } = traces(t)

  const start = {
    type: 'event_msg',
    payload: { type: 'task_started' }
  }

  const context = {
    type: 'turn_context',

    payload: {
      model: 'm',
      effort: 'medium'
    }
  }

  const count = {
    type: 'event_msg',

    payload: {
      type: 'token_count',
      info: { total_token_usage: usage }
    }
  }

  const end = {
    type: 'event_msg',
    payload: { type: 'task_complete' }
  }

  trace('child', 'medium', { followUp: [start, context, count, end] })
  verify('matched')
  trace('child', 'medium', { followUp: [start, context, end] })
  verify('unverified')
  trace('child', 'medium', { followUp: [start, count, end] })
  verify('unverified')
  trace('child', 'medium', { followUp: [context, end] })
  verify('unverified')
  trace('child', 'medium', { followUp: [count, end] })
  verify('unverified')
})

test('match actual settings and count the last usage of each session once', t => {
  const { root, trace, verify, check, source, name, content, inherit, verifyFailedCommand } = traces(t)

  trace('child')
  verify('unverified')
  trace('child', 'high')
  verify('mismatch')
  trace('child', 'medium', { parent: 'other' })
  verify('unverified')
  trace('child', 'medium')

  const result = check()
  const main = result.sessions.find(row => row.id === 'main')
  const child = result.sessions.find(row => row.id === 'child')

  assert.equal(result.verification, 'matched')
  assert.deepEqual(main?.reads, [name])
  assert.deepEqual(child?.reads, [name])

  assert.deepEqual(result.totals, {
    input: 160,
    cached: 100,
    output: 20,
    uncached: 80
  })

  const blocked = source.replace('"exit_code":0', '"exit_code":1')

  const failed = inspect(blocked, root, [{
    name,
    content
  }], true, 'm', 'medium')

  assert.equal(failed.failedCommands, 1)

  const command = {
    type: 'CommandExecution',
    status: 'failed',
    exit_code: 1
  }

  trace('child', 'medium', { events: [{
    type: 'item_completed',
    item: command
  }] })

  verifyFailedCommand()

  trace('child', 'medium', { events: [{
    type: 'exec_command_end',
    exit_code: 1
  }] })

  verifyFailedCommand()
  trace('child', 'medium', { events: [{ type: 'turn_aborted' }] })
  verify('unverified')
  trace('child', 'medium', { events: [{ type: 'error' }] })
  verify('unverified')

  const legacy = {
    type: 'exec_command_end',
    call_id: 'one',
    exit_code: 1
  }

  const current = {
    type: 'item_completed',

    item: {
      ...command,
      id: 'one'
    }
  }

  trace('child', 'medium', { events: [legacy, current] })
  verifyFailedCommand()

  const request = {
    type: 'function_call',
    name: 'spawn_agent',
    arguments: '{"task_name":"review","model":"other","reasoning_effort":"high"}'
  }

  trace('main', 'medium', { launch: request })
  trace('child', 'high', { model: 'other' })
  verify('matched')
  trace('child', 'medium', { model: 'other' })
  verify('mismatch')
  trace('child', 'high')
  verify('mismatch')
  trace('main', 'high', { launch: request })
  trace('child', 'high', { model: 'other' })
  verify('mismatch')
  trace('main', 'medium', { launch: request })

  trace('child', 'high', {
    model: 'other',
    launch: inherit
  })

  verify('unverified')
  trace('main', 'medium')
  trace('child', 'medium')
  verify('unverified')
  trace('child', 'high', { model: 'other' })
  verify('unverified')
})

function writeJson(file: string, value: unknown) {
  const json = JSON.stringify(value)

  writeFileSync(file, json)
}

function readJson(file: string) {
  const json = readFileSync(file, 'utf8')

  return JSON.parse(json)
}

function offline(t: TestContext) {
  const root = temporary(t)
  const skill = join(root, 'candidate')
  const guide = join(skill, 'SKILL.md')
  const folder = join(skill, 'evals', 'files')
  const suite = join(skill, 'evals', 'evals.json')
  const preload = join(root, 'offline.mjs')
  const input = join(folder, 'task.md')
  const rules = '---\nname: sample\n---\nPropose a fix.'

  const fixture = {
    id: 1,
    prompt: 'Check the file',
    files: ['evals/files/task.md'],
    expectations: ['secret']
  }

  const data = JSON.stringify({ evals: [fixture] })

  mkdirSync(folder, { recursive: true })
  writeFileSync(guide, rules)
  writeFileSync(input, 'initial')
  writeFileSync(suite, data)

  writeFileSync(preload, `
    import child from 'node:child_process'
    import { syncBuiltinESMExports } from 'node:module'
    import { writeFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
    import { join } from 'node:path'
    import assert from 'node:assert/strict'

    child.execFileSync = () => 'codex-cli 0.180.0'
    child.spawnSync = (_, flags, { cwd, env, input, stdio }) => {
      assert.equal(input, 'Check the file')
      assert.equal(flags.includes('workspace-write'), true)
      const guide = join(env.HOME, '.agents', 'skills', 'sample')
      const installed = existsSync(join(guide, 'SKILL.md'))
      assert.equal(existsSync(join(guide, 'evals')), false)
      const file = join(cwd, 'evals/files/task.md')
      assert.equal(readFileSync(file, 'utf8'), 'initial')
      writeFileSync(file, 'changed')
      if (installed && process.env.BLOCK) writeFileSync(stdio[2], 'approval request failed')
      const model = flags[flags.indexOf('--model') + 1]
      const effort = flags[flags.indexOf('--effort') + 1]
      const usage = { input_tokens: 10, cached_input_tokens: 4, output_tokens: installed ? 5 : 2 }
      const logs = join(env.CODEX_HOME, 'sessions')
      mkdirSync(logs)
      const format = rows => rows.map(row => JSON.stringify(row)).join('\\n')
      const question = process.env.BLOCK === 'question'
      const path = join(logs, 'rollout-test.jsonl')
      const trace = format([
        { type: 'session_meta', payload: { id: 'one' } },
        { type: 'turn_context', payload: { model, effort } },
        { type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: usage } } },
        { type: 'event_msg', payload: { type: 'task_complete' } }
      ])
      if (!question) writeFileSync(path, trace)
      if (process.env.BLOCK === 'interrupt') return { status: 1 }
      const commands = installed ? [1, 0].map(exit_code => ({
        type: 'item.completed',
        item: { type: 'command_execution', command: 'node --test', exit_code }
      })) : []
      const delivery = question ? 'async' : undefined
      const events = format([
        { type: 'thread.started', thread_id: 'one' },
        { type: 'turn.started' },
        ...commands,
        { type: 'item.completed', item: { type: 'agent_message', phase: 'final_answer', text: 'OK', delivery } },
        { type: 'turn.completed', usage }
      ])
      writeFileSync(stdio[1], events)
      return { status: 0 }
    }
    syncBuiltinESMExports()
  `)

  const script = join(import.meta.dirname, '../skills/harness-evaluation/scripts/compare.ts')

  function cli(options: string[], block = '') {
    const preloadUrl = pathToFileURL(preload)
    const params = ['--import', preloadUrl.href, script, ...options]

    const env = {
      CODEX_HOME: root,
      BLOCK: block
    }

    return spawnSync(process.execPath, params, {
      encoding: 'utf8',
      env
    })
  }

  function reject(options: string[], pattern: RegExp) {
    const result = cli(options)

    assert.notEqual(result.status, 0)
    assert.match(result.stderr, pattern)
  }

  function report(dir: string, grades?: string) {
    const args = grades ? ['report', dir, grades] : ['report', dir]
    const result = cli(args)

    assert.equal(result.status, 0, result.stderr)

    return JSON.parse(result.stdout)
  }

  function directory(result: ReturnType<typeof cli>) {
    const dir = /Private results: (.+)/.exec(result.stdout)?.[1]

    assert.ok(dir, result.stderr)

    t.after(() => rm(dir, {
      recursive: true,
      force: true
    }))

    return dir
  }

  const args = ['run', suite, '1', '2', '-', skill, 'm', 'medium', '--edit']

  return {
    root,
    guide,
    rules,
    input,
    cli,
    reject,
    report,
    directory,
    args,
    suite
  }
}

test('A/A uses the same setup and settings. A/B can vary either model or effort', t => {
  const { cli, directory, suite, args, reject, report } = offline(t)
  const same = ['run', suite, '1', '1', '-', '-', 'm', 'medium', '--edit']
  const inputs = args.slice(1)
  const combined = cli(['plan', ...inputs, '--b', 'm', 'alternative'])

  assert.match(combined.stdout, /comparison: combined/)
  assert.match(combined.stderr, /Both setup and settings differ/)

  const calibration = cli([...same, '--aa'])
  const control = directory(calibration)
  const aa = report(control)

  assert.equal(aa.comparison, 'aa')
  reject(same, /identical/)
  reject([...args, '--aa'], /same setup/)
  reject([...same, '--aa', '--b', 'm', 'high'], /same settings/)

  const effort = cli([...same, '--b', 'm', 'alternative'])
  const byEffort = directory(effort)
  const settingReport = report(byEffort)

  assert.equal(settingReport.matchedPairs, 1)

  const different = cli([...same, '--b', 'second', 'medium'])
  const paired = directory(different)
  const manifestB = join(paired, 'run.json')
  const comparison = readJson(manifestB)
  const [base, candidate] = comparison.records

  // Saved by the runner at 7f4a856 with separate settings for B.
  assert.equal(comparison.fingerprint, '7f45a655910fa7c1bce9c5ab926552974a2966d314465049c1e87068837f4f81')
  assert.equal(candidate.verification, 'matched')

  assert.deepEqual(base.sessions[0].settings, [{
    model: 'm',
    effort: 'medium'
  }])

  assert.deepEqual(candidate.sessions[0].settings, [{
    model: 'second',
    effort: 'medium'
  }])

  reject([...same, '--b', 'second', 'low', '--resume', paired], /changed/)
})

test('a broken reply preserves partial costs from either source without claiming a complete total', t => {
  const { cli, directory, args, report } = offline(t)

  for (const reason of ['interrupt', 'question']) {
    const interrupted = cli(args, reason)
    const dir = directory(interrupted)
    const batch = report(dir)

    assert.equal(batch.matchedPairs, 0)
    assert.equal(batch.attempts.A.failed, 1)
    assert.equal(batch.attempts.A.missingUsage, 1)
    assert.equal(batch.attempts.A.partialUncached, 8)
    assert.equal(batch.attempts.A.uncached, 0)
  }
})

test('older batches need a final answer and evidence for each helper', t => {
  const { cli, directory, args, report } = offline(t)
  const run = cli(args)
  const dir = directory(run)
  const manifest = join(dir, 'run.json')
  const batch = readJson(manifest)
  const file = join(dir, batch.records[0].name + '.jsonl')
  const log = readFileSync(file, 'utf8')
  const question = log.replace('"text":"OK"', '"text":"OK","delivery":"async"')
  const folder = batch.records[1].name + '.sessions'
  const trace = join(dir, folder, 'rollout-test.jsonl')
  const original = readFileSync(trace, 'utf8')

  const launch = {
    type: 'response_item',

    payload: {
      type: 'function_call',
      name: 'spawn_agent',
      arguments: '{"task_name":"review"}'
    }
  }

  const event = JSON.stringify(launch)
  const missingChild = original.replace('{"type":"event_msg"', event + '\n{"type":"event_msg"')

  delete batch.comparison

  writeJson(manifest, batch)
  writeFileSync(file, question)
  writeFileSync(trace, missingChild)

  const checked = report(dir)

  assert.equal(checked.matchedPairs, 1)
  assert.equal(checked.attempts.A.unverified, 1)
  assert.equal(checked.attempts.A.uncached, 8)
  assert.equal(checked.attempts.A.partialUncached, 8)
  assert.equal(checked.attempts.B.unverified, 1)
  assert.equal(checked.attempts.B.missingUsage, 1)
  assert.equal(checked.attempts.B.uncached, 11)
  assert.equal(checked.attempts.B.partialUncached, 11)
})

test('resume recovers a failed legacy call once from the logs without repeating completed calls', t => {
  const { cli, directory, args, report } = offline(t)
  const stopped = cli(args, 'yes')
  const dir = directory(stopped)
  const manifest = join(dir, 'run.json')
  const batch = readJson(manifest)

  // Saved by the runner at 7f4a856 for this edit fixture.
  batch.flags = [
    'exec', '--json', '--ignore-user-config', '--skip-git-repo-check',
    '--sandbox', 'workspace-write', '--disable', 'apps', '--disable', 'plugins',
    '-c', 'web_search="disabled"', '-c', 'shell_environment_policy.inherit="core"',
    '--model', 'm', '-c', 'model_reasoning_effort="medium"', '-'
  ]
  batch.fingerprint = 'f08411cc79d2371cbc1f123ceb2290a6ee0a6caa933ea5e4b1bc643324950f12'
  delete batch.comparison
  delete batch.records[1].totals

  writeJson(manifest, batch)

  const resumed = cli([...args, '--resume', dir])

  assert.equal(resumed.status, 0, resumed.stderr)

  const summary = report(dir)

  assert.equal(summary.matchedPairs, 2)
  assert.equal(summary.attempts.A.calls, 2)
  assert.equal(summary.attempts.B.failed, 1)
  assert.equal(summary.attempts.B.partialUncached, 11)
  assert.equal(summary.paired.B.partialUncached, 0)
})

test('resume skips successful calls and keeps failed attempts out of blind pairs', t => {
  const { cli, directory, args, root, guide, rules, input, reject, report } = offline(t)
  const stopped = cli(args, 'yes')
  const dir = directory(stopped)

  assert.match(stopped.stderr, /access failure/)

  const manifest = join(dir, 'run.json')
  const initial = readJson(manifest)
  const [first, second] = initial.records

  assert.equal(first.status, 'complete')
  assert.equal(second.status, 'failed')
  assert.equal(second.totals.uncached, 11)

  const original = readFileSync(input, 'utf8')

  assert.equal(original, 'initial')
  reject(['blind', dir], /No complete matched pairs/)

  const snapshot = report(dir)

  assert.equal(snapshot.matchedPairs, 0)
  assert.equal(snapshot.attempts.B.failed, 1)
  assert.equal(snapshot.attempts.B.uncached, 11)

  const resume = [...args, '--resume', dir]

  writeFileSync(guide, rules + ' changed')
  reject(resume, /changed/)
  writeFileSync(guide, rules)

  const resumed = cli(resume)

  assert.equal(resumed.status, 0, resumed.stderr)

  const batch = readJson(manifest)
  const rows = batch.records
  const order = rows.map((row: { variant: string }) => row.variant)

  assert.equal(rows.length, 5)
  assert.deepEqual(rows[0], first)
  assert.deepEqual(rows[1], second)
  assert.equal(rows[2].failedCommands, 1)
  assert.deepEqual(order, ['A', 'B', 'B', 'B', 'A'])

  const exported = cli(['blind', dir])
  const file = /Answers: 4 (.+)/.exec(exported.stdout)?.[1]

  assert.ok(file, exported.stderr)
  assert.match(exported.stdout, /Exported pairs: 2 of 2/)
  assert.match(exported.stdout, /A \d+ ms 16 uncached tokens 0 helpers/)

  const output = join(file, '..')

  t.after(() => rm(output, {
    recursive: true,
    force: true
  }))

  const answers = readFileSync(file, 'utf8')

  assert.doesNotMatch(answers, /variant|secret|digest|elapsed|medium/)

  const entries = JSON.parse(answers)

  assert.equal(entries.length, 4)

  const grades = join(root, 'grades.json')

  const votes = [
    {
      key: rows[0].name,
      verdict: 'fail'
    },
    {
      key: rows[2].name,
      verdict: 'pass'
    },
    {
      key: rows[3].name,
      verdict: 'pass'
    }
  ]

  writeJson(grades, votes)

  const summary = report(dir, grades)

  assert.equal(summary.attempts.B.uncached, 33)
  assert.equal(summary.paired.B.uncached, 22)
  assert.equal(summary.paired.B.withCommandErrors, 2)
  assert.equal(summary.matchedPairs, 2)
  assert.equal(summary.tasks.length, 1)
  assert.equal(summary.tasks[0].outcomes.bOnly, 1)
  assert.equal(summary.tasks[0].outcomes.unverified, 1)

  assert.deepEqual(summary.tasks[0].uncachedDelta, {
    min: 3,
    median: 3,
    max: 3
  })

  writeJson(grades, [...votes, votes[0]])
  reject(['report', dir, grades], /Duplicate/)

  writeJson(grades, [{
    key: second.name,
    verdict: 'fail'
  }])

  reject(['report', dir, grades], /Unknown/)

  writeJson(grades, [{
    key: first.name,
    verdict: 'ok'
  }])

  reject(['report', dir, grades], /verdict/)

  batch.records[0].verification = 'unverified'
  batch.records[0].sessions = [{
    id: 'child',
    parent: 'one'
  }]
  batch.records[3].verification = 'mismatch'

  writeJson(manifest, batch)
  reject(['blind', dir], /No complete matched pairs/)

  const incomplete = report(dir)

  assert.equal(incomplete.attempts.A.helpers, 1)
})
