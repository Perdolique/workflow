import { randomInt } from 'node:crypto'

const styles = new Map([
  ['scan', ['Console', 'Outline', 'Quiet', 'Journal']],
  ['compare', ['Outline', 'Quiet', 'Console', 'Soft']],
  ['control', ['Quiet', 'Signal', 'Outline', 'Soft']],
  ['read', ['Journal', 'Quiet', 'Soft']],
  ['edit', ['Soft', 'Quiet', 'Outline', 'Console']]
])

const choices = styles.get(process.argv[2])

if (!choices || process.argv.length !== 3) {
  const tasks = [...styles.keys()].join(', ')

  console.error('Choose one of:', tasks)
  process.exit(1)
}

const index = randomInt(choices.length)

console.log('Direction:', choices[index])
