import { readFileSync } from 'node:fs'
import { esc, link } from './layout.mjs'
const { terms, source, generatedAt } = JSON.parse(
  readFileSync(new URL('./content/catalog.json', import.meta.url), 'utf8'),
)

export function catalogActivity() {
  const rows = terms.flatMap((t) => t.titles)
  const max = Math.max(...terms.map((term) => term.titles.length))
  const repeated = [...new Set(rows)].filter((title) => rows.indexOf(title) !== rows.lastIndexOf(title))
  const bars = terms
    .map(({ year, semester, titles }) => {
      const count = titles.length,
        unique = new Set(titles).size
      return `<div class="term">
      <span>Y${year} · S${semester}</span>
      <div aria-hidden="true"><i style="--all:${(count / max) * 100}%;--unique:${(unique / max) * 100}%"></i></div>
      <span data-all="${count}" data-unique="${unique}">${count}</span>
    </div>`
    })
    .join('')
  return `<section class="experiment" id="catalog">
  <h2>How many courses are there?</h2>
  <p class="deck">Count every listing, then count each title once. Watch the first semester of Year 4.</p>
  <div class="count-lab">
   <div>
    <div class="count-options" role="group" aria-label="Counting method">
     <button data-count="all" aria-pressed="true">All entries</button>
     <button data-count="unique" aria-pressed="false">Distinct titles</button>
    </div>
    <div class="term-chart" aria-label="Listings by year and semester" role="group">${bars}</div>
   </div>
   <div class="count-guide">
    <div role="status" class="count-result"><strong data-all="${rows.length}" data-unique="${new Set(rows).size}">${rows.length}</strong><span>catalog entries</span></div>
    <code>SELECT COUNT(*)<br>FROM courses</code>
    <p>${esc(repeated.join(', ').replace(/, ([^,]+)$/, ', and $1'))} appear under multiple tracks. Those listings matter to students browsing by track. Counting distinct titles answers a different question about the breadth of the catalog.</p>
    <span class="meta">Snapshot · ${generatedAt}</span>${link(source, 'Catalog data', 'diagonal')}
   </div>
  </div></section>`
}
