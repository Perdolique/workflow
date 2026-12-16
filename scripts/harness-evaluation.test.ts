import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { prepare, result, runFlags } from '../skills/harness-evaluation/scripts/compare.ts'

test('each request contains only its guidance and the selected case inputs', t => {
  const temp = process.platform === 'darwin' ? '/tmp' : tmpdir()
  const prefix = join(temp, 'paired-test-')
  const directory = mkdtempSync(prefix)
  const root = realpathSync(directory)

  t.after(() => rm(root, {
    recursive: true,
    force: true
  }))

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
