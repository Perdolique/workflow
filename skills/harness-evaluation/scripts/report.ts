import { readFileSync } from 'node:fs'
import type { inspect } from './evidence.ts'
import type { Comparison, Mode } from './inputs.ts'

type Evidence = Omit<ReturnType<typeof inspect>, 'answer'>

export interface Attempt extends Partial<Evidence> {
  id: string;
  repeat: number;
  variant: 'A' | 'B';
  name: string;
  digest: string;
  status: 'running' | 'failed' | 'complete';
  elapsedMs?: number;
  partialUncached?: number;
  error?: string;
}

export interface Batch {
  version: string;
  flags: string[];
  flagsB?: string[];
  comparison?: Comparison | 'combined';
  mode: Mode;
  fingerprint: string;
  calls: number;
  records: Attempt[];
}

type Measured = Attempt & Required<Pick<Attempt, 'elapsedMs' | 'totals' | 'sessions'>>

interface Pair {
  A: Measured;
  B: Measured;
}

export function paired(records: Attempt[]) {
  const groups = new Map<string, Partial<Pair>>()
  const pairs: Pair[] = []

  for (const row of records) {
    if (row.status !== 'complete' || row.verification !== 'matched') continue

    if (!row.totals || !row.sessions || row.elapsedMs === undefined) throw new Error('Missing metrics')

    const key = JSON.stringify([row.id, row.repeat])
    const group: Partial<Pair> = groups.get(key) ?? {}

    if (group[row.variant]) throw new Error('Duplicate result for a case and repeat')

    group[row.variant] = row as Measured

    groups.set(key, group)

    if (group.A && group.B) pairs.push({
      A: group.A,
      B: group.B
    })
  }

  return pairs
}

function usage(records: Attempt[], variant: string) {
  const sum = {
    calls: 0,
    failed: 0,
    running: 0,
    mismatch: 0,
    unverified: 0,
    withCommandErrors: 0,
    elapsedMs: 0,
    missingTime: 0,
    input: 0,
    cached: 0,
    output: 0,
    uncached: 0,
    missingUsage: 0,
    partialUncached: 0,
    helpers: 0
  }

  for (const row of records) {
    if (row.variant !== variant) continue

    sum.calls++

    if (row.status !== 'complete') sum[row.status]++
    else if (row.verification === 'mismatch') sum.mismatch++
    else if (row.verification !== 'matched') sum.unverified++

    if (row.failedCommands) sum.withCommandErrors++

    if (row.elapsedMs === undefined) sum.missingTime++
    else sum.elapsedMs += row.elapsedMs

    for (const trace of row.sessions ?? []) {
      if (row.thread ? trace.id !== row.thread : trace.parent) sum.helpers++
    }

    if (!row.totals) {
      sum.missingUsage++
      sum.partialUncached += row.partialUncached ?? 0
      continue
    }

    sum.input += row.totals.input
    sum.cached += row.totals.cached
    sum.output += row.totals.output
    sum.uncached += row.totals.uncached
  }

  return sum
}

type Verdict = 'pass' | 'fail' | 'unverified'

function grades(path: string, rows: Attempt[]) {
  const names = rows.map(row => row.name)
  const keys = new Set(names)
  const votes = new Map<string, Verdict>()
  const data = readFileSync(path, 'utf8')
  const entries = JSON.parse(data)

  if (!Array.isArray(entries)) throw new Error('Expected a list of grades')

  for (const { key, verdict } of entries) {
    if (!keys.has(key)) throw new Error('Unknown answer key')

    if (votes.has(key)) throw new Error('Duplicate grade')

    if (verdict !== 'pass' && verdict !== 'fail' && verdict !== 'unverified') throw new Error('Invalid verdict')

    votes.set(key, verdict)
  }

  return votes
}

function outcomes(pairs: Pair[], votes: Map<string, Verdict>) {
  const counts = {
    aOnly: 0,
    bOnly: 0,
    bothPass: 0,
    bothFail: 0,
    unverified: 0
  }

  for (const { A, B } of pairs) {
    const a = votes.get(A.name) ?? 'unverified'
    const b = votes.get(B.name) ?? 'unverified'

    if (a === 'unverified' || b === 'unverified') counts.unverified++
    else if (a !== b) counts[a === 'pass' ? 'aOnly' : 'bOnly']++
    else counts[a === 'pass' ? 'bothPass' : 'bothFail']++
  }

  return counts
}

function spread(values: number[]) {
  values.sort((a, b) => a - b)

  const middle = Math.floor(values.length / 2)
  const median = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2

  return {
    min: values[0],
    median,
    max: values.at(-1)
  }
}

export function report(batch: Batch, pairs: Pair[], path?: string) {
  const rows = pairs.flatMap(({ A, B }) => [A, B])
  const votes = path ? grades(path, rows) : undefined
  const groups = Map.groupBy(pairs, pair => pair.A.id)
  const tasks = []

  for (const [id, group] of groups) {
    const time = group.map(({ A, B }) => B.elapsedMs - A.elapsedMs)
    const tokens = group.map(({ A, B }) => B.totals.uncached - A.totals.uncached)
    const results = votes && outcomes(group, votes)
    const elapsedMsDelta = spread(time)
    const uncachedDelta = spread(tokens)

    tasks.push({
      id,
      pairs: group.length,
      elapsedMsDelta,
      uncachedDelta,
      outcomes: results
    })
  }

  const attempts = {
    A: usage(batch.records, 'A'),
    B: usage(batch.records, 'B')
  }

  const matched = {
    A: usage(rows, 'A'),
    B: usage(rows, 'B')
  }

  return {
    comparison: batch.comparison ?? 'setup',
    plannedPairs: batch.calls / 2,
    matchedPairs: pairs.length,
    attempts,
    paired: matched,
    tasks
  }
}
