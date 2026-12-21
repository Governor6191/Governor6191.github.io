import { readFileSync } from 'node:fs'
import { icon, link } from '../layout.mjs'
import { models, evaluate, worst, pct, dateLabel, error } from './model.js'
import { notes, chart, spreadStats, focusLabel, tableRows } from './chart.js'

const { days, revision } = JSON.parse(
  readFileSync(new URL('../content/treasury.json', import.meta.url), 'utf8'),
)
const initial = worst(days, 'pca3')
export const example = days[initial]
const scores = evaluate(days)
const base = 'https://github.com/Governor6191/treasury-pca/blob/' + revision + '/'
const score = (n) => `<span style="--score:${n}%">${pct(n)}</span>`
const summary = () =>
  Object.entries(models)
    .map(([id, name]) => {
      const s = scores[id]
      return `<tr data-method="${id}"><th scope="row">${name}</th><td>${score(s.curve_r2_pct)}</td><td>${score(s.target_r2_pct)}</td><td>${s.target_rmse_bp.toFixed(3)}</td></tr>`
    })
    .join('')
const options = Object.entries(models)
  .map(
    ([id, name]) =>
      `<button type="button" data-model="${id}" aria-pressed="${id === 'pca3'}">${name}</button>`,
  )
  .join('')
const timeline = days
  .map((d, i) => `M${i} 38v-${(1 + (36 * error(d, 'pca3')) / error(example, 'pca3')).toFixed(1)}`)
  .join('')

export function treasuryLab() {
  return `<section id="compare" class="yield-lab" aria-labelledby="yield-title">
    <div class="yield-top"><h2 id="yield-title">Daily yield changes</h2>
    <div class="date-nav">
     <button type="button" data-step="-1" aria-label="Previous observation" hidden>${icon('prev')}</button>
     <time datetime="${example.date}">${dateLabel(example.date)}</time>
     <button type="button" data-step="1" aria-label="Next observation" hidden>${icon('next')}</button>
    </div></div>
    <div class="yield-split">
      <div class="yield-figure">
        <div class="yield-key"><span>Observed</span><span>Rebuilt</span><small>Basis points</small></div>
        <div class="yield-chart">${chart(example, 'pca3')}</div>
        <div class="yield-readout">${focusLabel(example, 'pca3', 3)}</div>
      </div>
      <div class="yield-measures">
        <div class="model-options" role="group" aria-label="Reconstruction method" hidden>${options}</div>
        <noscript>Ordinary PCA · Three factors</noscript>
        <p class="model-note">${notes.pca3}</p>
        <h3>Five-year spread change <small>(bp)</small></h3>
        <p>5Y change − ½ × (2Y change + 10Y change)</p>
        <dl class="yield-stat">${spreadStats(example, 'pca3')}</dl>
      </div>
    </div>
    <div class="yield-history" hidden>
      <div class="history-head">
        <label for="yield-day">Absolute spread error <span>· Ordinary PCA (bp)</span></label>
        <button type="button" class="return-worst" title="Show the largest ordinary PCA spread error">${icon('reset')} Largest miss</button>
      </div>
      <div class="date-track">
        <svg preserveAspectRatio="none" viewBox="-.5 0 ${days.length} 38" aria-hidden="true"><path d="${timeline}" stroke="#69c9ff" stroke-width=".65"/></svg>
        <input id="yield-day" type="range" min="0" max="${days.length - 1}" value="${initial}" aria-label="Observation date" aria-valuetext="${dateLabel(example.date)}">
      </div>
      <div class="date-legend"><span>Jan 2026</span><span class="date-count"></span><span>Nov 2026</span></div>
    </div>
    <div class="visually-hidden" role="status"></div>
    <div class="lab-tools">
    <button type="button" class="copy-view" hidden>${icon('copy')} <span>Copy view link</span></button>
    <details class="day-table"><summary>All eight maturities</summary>
      <table><caption>Daily changes in basis points</caption><thead><tr><th>Maturity</th><th>Observed</th><th>Rebuilt</th></tr></thead>
      <tbody>${tableRows(example, 'pca3')}</tbody></table>
    </details>
    </div>
    <input class="view-url" aria-label="Link to this view" type="text" readonly hidden>
  </section>
  <p class="yield-caption">November 23 was ordinary three-factor PCA’s largest spread miss. The observed spread rose 3 basis points, but the model showed a fall of 0.26. Try constrained PCA on that date. One basis point (bp) is 0.01 percentage point of yield.</p>
  <section class="yield-scores" aria-labelledby="score-title">
    <div class="eyebrow">January–November 2026 · 228 days</div>
    <h2 id="score-title">What did exact recovery cost?</h2>
    <p>Keeping one factor for the spread reduced overall fit from 98.33% to 97.28%. Storing the two-, five- and ten-year changes directly also recovered the spread exactly, but retained less of the whole curve.</p>
    <table>
      <caption class="visually-hidden">Reconstruction scores over all evaluation dates</caption>
      <thead><tr><th scope="col">Method</th><th scope="col">Curve R²</th><th scope="col">Spread R²</th><th scope="col">Spread RMSE <small>(bp)</small></th></tr></thead>
      <tbody>${summary()}</tbody>
    </table>
    <p class="score-help">R² measures the share of variation recovered. Higher is better. Root mean squared error (RMSE) measures the size of spread errors in basis points. Lower is better.</p>
    <div class="actions">${link(base + 'results/daily.csv', 'Daily results', 'diagonal')}${link(base + 'PROTOCOL.md', 'Evaluation design', 'diagonal')}${link(base + 'results/summary.json', 'Full estimates', 'diagonal')}</div>
  </section>`
}
