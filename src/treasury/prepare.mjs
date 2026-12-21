// Offline import. Run from the project root with the daily CSV, summary and Git commit.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { models, tenors, spread, evaluate } from './model.js'

const [, , csv, summaryFile, revision] = process.argv
assert(/^[0-9a-f]{40}$/.test(revision), 'Pass a full treasury-pca commit ID')
const source = JSON.parse(readFileSync(summaryFile, 'utf8'))
const check = source['2026']
const [header, ...lines] = readFileSync(csv, 'utf8').trim().split(/\r?\n/)
const names = tenors.map((y) => y + 'y_bp')
assert.equal(header.split(',').slice(5).join(), [...names, ...names.map((s) => 'rebuilt_' + s)].join())
const dates = new Map()
for (const line of lines) {
  const [date, id, original, rebuilt, sse, ...values] = line.split(',')
  if (date < check.first || date > check.last || !Object.hasOwn(models, id)) continue
  const row = values.map(Number)
  assert(row.length === 16 && row.every(Number.isFinite))
  const observed = row.slice(0, 8)
  const fit = row.slice(8)
  const entry = dates.get(date) ?? { date, observed }
  assert.deepEqual(entry.observed, observed)
  assert(!entry[id])
  assert(
    Math.abs(spread(observed) - Number(original)) < 1e-7 && Math.abs(spread(fit) - Number(rebuilt)) < 1e-7,
  )
  assert(Math.abs(fit.reduce((sum, v, i) => sum + (v - observed[i]) ** 2, 0) - Number(sse)) < 1e-5)
  entry[id] = fit
  dates.set(date, entry)
}
const days = [...dates.values()].sort((a, b) => a.date.localeCompare(b.date))
assert.equal(days.length, check.n)
for (const [id, metrics] of Object.entries(evaluate(days))) {
  for (const [key, value] of Object.entries(metrics)) {
    assert(Math.abs(value - check.overall[id][key]) < 0.000001, id + ' ' + key)
  }
}
const meta = { revision, window: source.window, interval: check.gap_95_by_block['10'] }
writeFileSync(
  new URL('../content/treasury.json', import.meta.url),
  JSON.stringify(meta).slice(0, -1) +
    ',"days":[\n' +
    days.map((d) => JSON.stringify(d)).join(',\n') +
    '\n]}\n',
)
console.log(days.length + ' dates verified against published curve and spread scores.')
