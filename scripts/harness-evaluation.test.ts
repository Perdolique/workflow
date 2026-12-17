import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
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

  const tool = '{"type":"item.completed","item":{"type":"command_execution"}}\n'

  assert.throws(() => result(tool + events), /Unexpected/)
})

test('the batch requests a specific model and effort without falling back to defaults', () => {
  const flags = runFlags('model-a', 'high')
  const settings = flags.slice(-5)

  assert.deepEqual(settings, ['--model', 'model-a', '-c', 'model_reasoning_effort="high"', '-'])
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

test('match actual settings and count the last usage of each session once', t => {
  const root = temporary(t)
  const folder = join(root, 'sessions')

  const usage = {
    input_tokens: 80,
    cached_input_tokens: 50,
    output_tokens: 10
  }

  mkdirSync(folder)

  function trace(id: string, effort?: string, parent = 'main', extra: unknown[] = []) {
    const path = join(folder, 'rollout-' + id + '.jsonl')

    const payload = {
      type: 'token_count',
      info: { total_token_usage: usage }
    }

    const source = id === 'main' ? 'exec' : { subagent: { thread_spawn: { parent_thread_id: parent } } }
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
          model: 'm',
          effort
        }
      },
      {
        type: 'response_item',
        payload: response
      },
      {
        type: 'event_msg',
        payload
      },
      {
        type: 'event_msg',
        payload
      },
      ...extra.map(payload => ({
        type: 'event_msg',
        payload
      })),
      {
        type: 'event_msg',
        payload: { type: 'task_complete' }
      }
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

  trace('main', 'medium')
  assert.equal(check().verification, 'unverified')
  trace('child')
  assert.equal(check().verification, 'unverified')
  trace('child', 'high')
  assert.equal(check().verification, 'mismatch')
  trace('child', 'medium', 'other')
  assert.equal(check().verification, 'unverified')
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

  trace('child', 'medium', 'main', [{
    type: 'item_completed',
    item: command
  }])

  assert.equal(check().failedCommands, 1)

  trace('child', 'medium', 'main', [{
    type: 'exec_command_end',
    exit_code: 1
  }])

  assert.equal(check().failedCommands, 1)
  trace('child', 'medium', 'main', [{ type: 'turn_aborted' }])
  assert.equal(check().verification, 'unverified')
  trace('child', 'medium', 'main', [{ type: 'error' }])
  assert.equal(check().verification, 'unverified')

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

  trace('child', 'medium', 'main', [legacy, current])
  assert.equal(check().failedCommands, 1)
})

test('resume skips successful calls and keeps failed attempts out of blind pairs', t => {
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

    child.execFileSync = () => 'offline'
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
      const usage = { input_tokens: 10, cached_input_tokens: 4, output_tokens: 2 }
      const logs = join(env.CODEX_HOME, 'sessions')
      mkdirSync(logs)
      const format = rows => rows.map(row => JSON.stringify(row)).join('\\n')
      writeFileSync(join(logs, 'rollout-test.jsonl'), format([
        { type: 'session_meta', payload: { id: 'one' } },
        { type: 'turn_context', payload: { model: 'm', effort: 'medium' } },
        { type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: usage } } },
        { type: 'event_msg', payload: { type: 'task_complete' } }
      ]))
      writeFileSync(stdio[1], format([
        { type: 'thread.started', thread_id: 'one' },
        { type: 'turn.started' },
        { type: 'item.completed', item: { type: 'agent_message', phase: 'final_answer', text: 'OK' } },
        { type: 'turn.completed', usage }
      ]))
      return { status: 0 }
    }
    syncBuiltinESMExports()
  `)

  const script = join(import.meta.dirname, '../skills/harness-evaluation/scripts/compare.ts')
  const args = ['run', suite, '1', '2', '-', skill, 'm', 'medium', '--edit']

  function cli(options: string[], block = '') {
    const params = ['--import', preload, script, ...options]

    const env = {
      CODEX_HOME: root,
      BLOCK: block
    }

    return spawnSync(process.execPath, params, {
      encoding: 'utf8',
      env
    })
  }

  const stopped = cli(args, 'yes')
  const dir = /Private results: (.+)/.exec(stopped.stdout)?.[1]

  assert.ok(dir)

  t.after(() => rm(dir, {
    recursive: true,
    force: true
  }))

  assert.match(stopped.stderr, /access failure/)

  const manifest = join(dir, 'run.json')
  const records = () => JSON.parse(readFileSync(manifest, 'utf8')).records
  const [first, second] = records()

  assert.equal(first.status, 'complete')
  assert.equal(second.status, 'failed')
  assert.equal(readFileSync(input, 'utf8'), 'initial')

  const incomplete = cli(['blind', dir])

  assert.match(incomplete.stderr, /No complete matched pairs/)

  const resume = [...args, '--resume', dir]

  writeFileSync(guide, rules + ' changed')
  assert.match(cli(resume).stderr, /changed/)
  writeFileSync(guide, rules)

  const resumed = cli(resume)

  assert.equal(resumed.status, 0, resumed.stderr)

  const rows = records()

  assert.equal(rows.length, 5)
  assert.deepEqual(rows[0], first)
  assert.deepEqual(rows[1], second)
  assert.deepEqual(rows.map((row: { variant: string }) => row.variant), ['A', 'B', 'B', 'B', 'A'])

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
  assert.equal(JSON.parse(answers).length, 4)

  const batch = JSON.parse(readFileSync(manifest, 'utf8'))

  batch.records[0].verification = 'unverified'
  batch.records[3].failedCommands = 1

  writeFileSync(manifest, JSON.stringify(batch))
  assert.match(cli(['blind', dir]).stderr, /No complete matched pairs/)
})
