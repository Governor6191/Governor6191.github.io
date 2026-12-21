// Local regressions for generated routes, publication data, and legacy bookmarks.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { data } from './src/layout.mjs'
import { scenes } from './src/explorer/scenes.js'
import { brats, isic } from './src/explorer/results.js'
import { evaluate, models, spread, worst } from './src/treasury/model.js'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const root = 'https://governor6191.github.io'
const read = (f) => readFileSync(f, 'utf8')
const pages = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((v) => !v.name.startsWith('.') && v.name !== 'node_modules')
    .flatMap((v) => {
      const f = dir + v.name
      return v.isDirectory() ? files(f + '/') : [f]
    })
const siteFiles = files('./')
let count = 0
const linked = (url, source = '/') => {
  const u = new URL(url, root + source)
  if (u.origin !== root) {
    assert(['mailto:', 'https:'].includes(u.protocol), url)
    return
  }
  if (url.startsWith(root + '/tmc-math-hub/')) return
  const f = '.' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : '')
  assert(existsSync(f) && statSync(f).size, source + ' links to missing ' + url)
  if (u.hash && f.endsWith('.html'))
    assert(read(f).includes('id="' + u.hash.slice(1) + '"'), source + ' lost anchor ' + url)
  count++
}
for (const route of [...pages, '/404.html', '/og/og-card.html']) {
  linked(route)
  const f = '.' + route + (route.endsWith('/') ? 'index.html' : '')
  const content = read(f)
  assert.equal((content.match(/<h1\b/g) || []).length, 1, route)
  const ids = [...content.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  assert.equal(ids.length, new Set(ids).size, route + ' duplicate id')
  assert(!content.includes('undefined') && !content.includes('[object Object]'), route)
  for (const [, link] of content.matchAll(/ (?:href|src|action)="([^"]+)"/g)) linked(link, route)
  if (pages.includes(route)) {
    assert(content.includes('rel="canonical" href="' + root + route + '"'), route + ' canonical URL')
    assert(content.includes(data.availability), route + ' availability')
    assert(content.includes(data.email), route + ' contact')
  }
}
for (const f of siteFiles) {
  if (f.endsWith('.html'))
    assert(
      [...pages, '/404.html', '/og/og-card.html'].some(
        (p) => f === '.' + p + (p.endsWith('/') ? 'index.html' : ''),
      ),
      f + ' is orphaned',
    )
  if (/\.(?:json|html|css|js|svg)$/.test(f))
    assert(
      !/AKIA[A-Z0-9]{16}|ghp_[a-zA-Z0-9]{30}|x-api-key|execute-api\.|[A-Z]:[\\/]Users[\\/]|summer\s+['’]?(20)?26\b|pass rate/i.test(
        read(f),
      ),
      f + ' check privacy and dates',
    )
  if (f.endsWith('.css'))
    for (const [, asset] of read(f).matchAll(/url\(["']?([^)"']+)/g)) linked(asset, f.slice(1))
}
const original = {
  '/projects.html': ['sar-flood', 'sar-flood-aws', 'skin-lesion', 'brain-tumor'],
  '/research.html': ['aco', 'lwr', 'lwr-anim'],
  '/research/lwr/': [
    's1',
    's2',
    's3',
    's4',
    's5',
    's6',
    's7',
    's8',
    's9',
    's10',
    's11',
    'code',
    'refs',
    'cite',
    'cite-bibtex',
    'cite-copy',
  ],
  '/research/aco/': [
    's1',
    's2',
    's3',
    's4',
    's5',
    's6',
    's7',
    's8',
    'refs',
    'cite',
    'cite-bibtex',
    'cite-copy',
  ],
  '/projects/brain-tumor-uncertainty/': ['reproduce'],
  '/projects/skin-lesion-uncertainty/': ['reproduce'],
  '/projects/sar-flood/': ['code'],
  '/projects/sar-flood-aws/': ['links'],
  '/projects/flood-demo.html': ['map'],
  '/contact.html': [
    'contact-form',
    'contact-message',
    'contact-name',
    'contact-email',
    'contact-topic',
    'contact-status',
  ],
}
for (const [page, ids] of Object.entries(original)) for (const id of ids) linked(page + '#' + id)
for (const s of scenes) {
  linked(s.image)
  assert(s.f1 >= 0 && s.f1 <= 1 && s.iou >= 0 && s.iou <= 1)
}
for (const dataset of [isic, brats])
  for (const split of ['val', 'test'])
    for (const row of Object.values(dataset[split])) {
      assert.equal(row.task, dataset === isic ? 'classification' : 'segmentation')
      for (const metric of [
        'ece',
        'accuracy',
        'nll',
        'brier',
        ...(dataset === isic ? ['auroc'] : ['dice', 'iou']),
      ])
        assert(Number.isFinite(row[metric]), metric)
    }
linked('/projects/sample/harvey_houston_crop.tif')
linked('/research/lwr/lwr-ma8213-report.pdf')
const { days } = JSON.parse(read('src/content/treasury.json'))
assert.equal(days.length, 228)
for (const [i, day] of days.entries()) {
  assert(day.date >= '2026-01-02' && day.date <= '2026-11-30')
  assert(!i || day.date > days[i-1].date)
  for (const key of ['observed', ...Object.keys(models)]) {
    assert(day[key].length === 8 && day[key].every(Number.isFinite))
  }
  for (const key of ['protected3', 'anchors3']) {
    assert(Math.abs(spread(day.observed) - spread(day[key])) < 1e-7)
  }
}
const scores = evaluate(days)
assert.equal(days[worst(days, 'pca3')].date, '2026-11-23')
assert.equal(scores.pca3.curve_r2_pct.toFixed(2), '98.33')
assert.equal(scores.pca3.target_r2_pct.toFixed(2), '33.75')
assert.equal(scores.protected3.curve_r2_pct.toFixed(2), '97.28')
assert.equal((scores.pca3.curve_r2_pct - scores.protected3.curve_r2_pct).toFixed(2), '1.05')
linked('/projects/treasury-pca/#compare')
for (const page of ['index.html', 'projects.html']) {
  assert(read(page).includes('href="/projects/treasury-pca/"'))
}
assert(
  readFileSync('assets/cv/professional.pdf').equals(readFileSync('cv/sylvester-arhin-mensah-cv.pdf')),
  'CV mismatch. Run npm run build.',
)
assert.equal(new Set(pages).size, pages.length)
console.log(pages.length + ' pages. ' + count + ' local references, files, and bookmarks checked.')
