import { tenors, bp, spread, error, dateLabel } from './model.js'

export const notes = {
  pca3: 'Three factors follow the main patterns across all eight maturities.',
  protected3: 'One factor preserves the spread. Two more capture the remaining patterns.',
  pca4: 'A fourth factor gives ordinary PCA more room to capture smaller movements.',
  anchors3: 'Keep the 2-, 5- and 10-year changes and interpolate between them. Hold the ends flat.',
}

export const spreadStats = (day, id) => {
  const actual = spread(day.observed)
  const fit = spread(day[id])
  const miss = error(day, id)
  const descriptor = id === 'protected3' || id === 'anchors3' ? 'Exact by design' : 'Absolute error'
  return `<div><dt>Observed</dt><dd>${bp(actual)}</dd></div>
  <div><dt>Rebuilt</dt><dd>${bp(fit)}</dd></div>
  <div><dt>${descriptor}</dt><dd>${miss.toFixed(2)}</dd></div>`
}

export function focusLabel(day, id, index) {
  return `<b>${tenors[index]}Y</b> <span>Observed <strong>${bp(day.observed[index])}</strong></span>
    <span>Rebuilt <strong>${bp(day[id][index])}</strong></span>`
}

// Keep one vertical scale per date across the different reconstructions.
export function chart(day, id, compact = false) {
  const width = compact ? 340 : 620,
    height = compact ? 245 : 270
  const left = 36,
    right = width - 20,
    top = 20,
    bottom = height - 36
  const range = Object.values(day).filter(Array.isArray).flat()
  const lo = Math.min(0, ...range),
    hi = Math.max(0, ...range)
  const step =
    [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 25].find((v) => Math.ceil(hi / v) - Math.floor(lo / v) <= 5) || 50
  const min = Math.floor(lo / step) * step
  const max = Math.max(min + step, Math.ceil(hi / step) * step)
  const xs = tenors.map((_, i) => left + ((right - left) * i) / 7)
  const y = (v) => top + ((bottom - top) * (max - v)) / (max - min)
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step)
  const points = (values) => values.map((v, i) => [xs[i], y(v)].map((n) => +n.toFixed(2)).join(',')).join(' ')
  const path = points(day.observed)
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Observed and reconstructed yield changes in basis points on ${dateLabel(day.date)}. Values follow in the data table." stroke-linejoin="round">
    <defs><linearGradient id="yield-fill" x2="0" y2="1">
      <stop stop-color="#32dfff" stop-opacity=".26"/><stop offset="1" stop-color="#0880ef" stop-opacity="0"/>
    </linearGradient></defs>
    <g fill="#bfd6f2" font-size="${compact ? 12 : 14}" font-family="IBM Plex Mono,monospace">
    ${ticks
      .map(
        (v) => `<path d="M${left} ${y(v)}H${right}" stroke="${v === 0 ? '#afdaf599' : '#b9ddff29'}"/>
    <text x="${left - 10}" y="${y(v) + 4}" text-anchor="end">${v}</text>`,
      )
      .join('')}
    ${xs
      .map(
        (x, i) => `<path d="M${x} ${top}V${bottom}" stroke="#a9dcff32" stroke-dasharray="4 4"/>
      <text text-anchor="middle" x="${x}" y="${height - 10}">${tenors[i]}Y</text>`,
      )
      .join('')}
    </g>
    <rect class="inspect-band" x="${xs[3] - 14}" y="5" width="28" height="${bottom + 6}" rx="8" fill="#78eaff" fill-opacity=".12"/>
    <polygon points="${path} ${right},${bottom} ${left},${bottom}" fill="url(#yield-fill)"/>
    <polyline points="${path}" stroke="#69edff" stroke-width="3" fill="none"/>
    <polyline points="${points(day[id])}" stroke="#ffca79" stroke-width="2.8" stroke-dasharray="7 4" fill="none"/>
    ${xs
      .map(
        (
          x,
          i,
        ) => `<circle class="measured" cx="${x}" cy="${y(day.observed[i])}" r="5.5" fill="#6bf1ff" stroke="#063352" stroke-width="1.6"/>
    <rect x="${x - 3.7}" y="${y(day[id][i]) - 3.7}" width="7.4" height="7.4" rx=".75" fill="#ffca79" stroke="#542d07" stroke-width="1.2"/>`,
      )
      .join('')}
    </svg>`
}

export function tableRows(day, id) {
  return tenors
    .map(
      (t, i) =>
        `<tr><th scope="row">${t} ${t === 1 ? 'year' : 'years'}</th><td>${bp(day.observed[i])}</td><td>${bp(day[id][i])}</td></tr>`,
    )
    .join('')
}
