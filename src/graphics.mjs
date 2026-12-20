import { readFileSync } from 'node:fs'
const seq = (length, fn) => Array.from({ length }, (_, i) => fn(i)).join('')
const readIcon = (name) =>
  readFileSync(new URL('./identity/' + name + '.svg', import.meta.url), 'utf8')
    .trim()
    .replace('<svg ', '<svg aria-hidden="true" ')
export const logos = { github: readIcon('github'), linkedin: readIcon('linkedin') }
export const mark = readIcon('mark')
const dot = (x, y, r, fill = '#efffff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const path = (d, color, width = 1, attrs = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${attrs}/>`
// Schematic illustrations, independent of the research data.
function ambulance() {
  // Drawn facing right. The cab, wheels and light bar all turn with the route.
  return `<g class="ambulance" transform="translate(66 218)">
    <path d="M26 -10 52 -16V16L26 10Z" fill="#fafdc8" opacity=".13"/>
    <rect x="-32" y="-17" width="64" height="38" rx="9" fill="#011826" opacity=".52"/>
    <path d="M-22 -16h9m28 0h6M-22 16h9m28 0h6" stroke="#021727" stroke-width="6" stroke-linecap="round"/>
    <rect x="-30" y="-16" width="44" height="32" rx="5" fill="#fff" stroke="#073749" stroke-width="2"/>
    <path d="M9 -14H23Q30 -13 30 -7V7Q30 13 23 14H9Z" fill="#f7ffff" stroke="#073749" stroke-width="2"/>
    <path d="M-27 -12H6M-27 12H6" stroke="#f24535" stroke-width="4"/>
    <path d="M-10 -8V8M-18 0H-2" stroke="#01778a" stroke-width="6"/>
    <path d="M14 -11 21 -9Q24 0 21 9L14 11Z" fill="#062846"/>
    <path d="M16 -9 19 -8 16 5Z" fill="#5ccce5"/>
    <path d="M27 -10V-5M27 5V10" stroke="#ffd168" stroke-width="4"/>
    <rect x="4" y="-14" width="9" height="28" rx="3" fill="#002e49"/>
    <path d="M8.5 -12v11" stroke="#ff433d" stroke-width="6"/>
    <path d="M8.5 1v11" stroke="#358bff" stroke-width="6"/>
    <g class="beacon" fill="#ff5042"><circle cx="8.5" cy="-10" r="17" opacity=".27"/><circle cx="8.5" cy="-9" r="4" fill="#fff2d9"/></g>
    <g class="beacon" fill="#2cbfff"><circle cx="8.5" cy="10" r="17" opacity=".36"/><circle cx="8.5" cy="9" r="4" fill="#efffff"/></g>
  </g>`
}
function routes() {
  const grid = seq(24, (i) =>
    path(`M${i * 28 - 100} -50v480M-150 ${i * 24 - 70}h950`, '#bbf4ff36', i % 4 === 0 ? 5 : 1.5),
  )
  const roads = seq(5, (i) =>
    path(`M-60 ${64 * i} Q185 ${84 * i} 284 ${88 * i - 145} T550 ${72 * i - 98}`, '#0e4b5e', 7),
  )
  const route =
    'M66 218H135Q152 218 152 201V157Q152 140 169 140H247Q264 140 264 157V171Q264 188 281 188H321Q338 188 338 171V109Q338 92 355 92H426'
  const nodes = [
    [148, 214],
    [156, 144],
    [260, 144],
    [268, 184],
    [334, 184],
    [342, 96],
  ]
  return `<g transform="rotate(-14 250 155)">${grid}${roads}
 ${path('M66 218H218V282H396V92H426M152 140V54H338V92', '#8ae9e7', 2, 'stroke-dasharray="7 7"')}
 <g stroke-linecap="round">${path(route, '#34effa35', 19)}${path(route, '#48c7d0', 5)}
 ${path(route, '#acffdf', 7, 'class="trail" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"')}</g>
 ${nodes.map(([x, y]) => dot(x, y, 9, '#128288') + dot(x, y, 5)).join('')}
 ${ambulance()}
 </g><g transform="translate(418 51)">
 <circle class="arrival" r="29" fill="none" stroke="#8effdf" stroke-width="5" opacity="0"/>
 <rect x="-25" y="-25" width="50" height="50" rx="11" fill="#e1ffff"/><path d="M0 -15V15M-15 0H15" stroke="#007685" stroke-width="10"/></g>`
}
function hubs() {
  const lines = seq(12, (i) => {
    const q = (i * Math.PI) / 6 + 0.32,
      r = 143 + (i % 2) * 69,
      x = Math.round(250 + r * Math.cos(q)),
      y = Math.round(155 + 0.62 * r * Math.sin(q))
    return (
      path(`M250 155 Q${250 + (x - 250) * 0.31 + 26} ${y + 18} ${x} ${y}`, '#8bd6ffad', 2, 'class="spoke"') +
      '<circle class="sample" r="5" fill="#fecc80" opacity="0"/>' +
      dot(x, y, 16, '#509bfe50') +
      dot(x, y, 8, '#b1eeff') +
      dot(x, y, 4, '#457afa')
    )
  })
  return `<g>${seq(7, (i) => `<ellipse cx="250" cy="155" rx="${i * 51}" ry="${i * 31}" stroke="#9fceff3a" stroke-dasharray="3 6"/>`)}${lines}${dot(250, 155, 46, '#7fceff45') + dot(250, 155, 35, '#ebf9ff')}<g stroke="#144ff7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M240 136H260M244 136V164a6 6 0 0 0 12 0V136M245 153H255"/></g></g>`
}
function axes() {
  // Reflect each pair so the illustrated cloud has exactly orthogonal principal axes.
  const pts = seq(30, (i) => {
    const a = i * 2.4,
      r = Math.sqrt((i + 1) / 30),
      x = Math.round(Math.cos(a) * 184 * r),
      y = Math.round(Math.sin(a) * 65 * r)
    return [-1, 1]
      .map((sign) => {
        const color = i % 6 === 0 ? '#fff' : '#8ce4ff'
        return `<g transform="translate(0 ${y * sign})">${dot(x, 0, (i % 3) + 2, color)}${dot(-x, 0, (i % 3) + 2, color)}</g>`
      })
      .join('')
  })
  const guides = seq(8, (i) => {
    const x = (i - 3.5) * 41
    const h = Math.round(64 * Math.sqrt(1 - (x / 184) ** 2))
    return path(`M${x} ${-h}V${h}`, '#a4f3ff', 1.5, 'stroke-dasharray="4 4"')
  })
  return `<g transform="translate(250 155) rotate(-25)">${seq(6, (j) => `<ellipse rx="${j * 45}" ry="${j * 16}" stroke="#b8cdf264" stroke-dasharray="5 5"/>`)}
 <g class="guides" opacity="0">${guides}</g>
 <g class="point-cloud" opacity=".84">${pts}</g>
 <g class="basis">
 ${path('M-237 0H237l-15 -9M237 0l-15 9', '#fff', 4)}${path('M0 122V-122l-9 15M0 -122l9 15', '#ffc86b', 4)}
 ${dot(0, 0, 8)}</g></g>`
}
function trajectories() {
  // Position increases to the right and time runs upward. Each vehicle
  // changes slope where it meets the queue boundary x = 95 + y.
  const tracks = seq(41, (i) => {
    const y = i * 16 - 160,
      x = y + 95
    const at = (row) => x + (y - row) * (row > y ? 0.8 : 0.15)
    const bend = y > 0 && y < 310 ? `L${x} ${y}` : ''
    return path(`M${at(310).toFixed(1)} 310${bend}L${at(0).toFixed(1)} 0`, '#87c5ff', 1.7)
  })
  const cars = seq(2, (i) => {
    const y = 90 + i * 155
    return `<g class="vehicles" transform="translate(${95 + y} ${y})" stroke-linecap="round">
     ${path('M0 0H-410', '#fff', 8, `stroke-dasharray="0 28.8" stroke-dashoffset="${-1.8 * (y % 16)}"`)}
     ${path('M0 0H410', '#fff', 8, `stroke-dasharray="0 18.4" stroke-dashoffset="${1.15 * (y % 16)}"`)}
     ${dot(0, 0, 16, '#ffb05b55')}${dot(0, 0, 7, '#ffbb72')}</g>`
  })
  return `<g opacity=".76">${tracks}</g>${path('M95 0 405 310', '#ffc381', 3, 'stroke-dasharray="6 7"')}${cars}`
}
export function researchArt(id) {
  if (id === 'lwr') return trajectories()
  if (id === 'aco') return routes()
  if (id === 'sample-referrals') return hubs()
  if (id === 'pca') return axes()
}
// Keep the static illustration available without a canvas or JavaScript.
export function journeyFallback() {
  const meridians = seq(10, (i) => `<ellipse rx="${(115 * Math.cos(i * 0.155)).toFixed(1)}" ry="115"/>`)
  const latitudes = seq(11, (i) => {
    const y = (i - 5) * 19,
      r = Math.sqrt(115 ** 2 - y ** 2)
    return `<ellipse cx="0" cy="${y}" rx="${r.toFixed(1)}" ry="${(r * 0.17).toFixed(1)}"/>`
  })
  return `<svg class="journey-static" viewBox="0 0 420 284" aria-hidden="true" fill="none">
 <defs><radialGradient id="earth" cx="38%" cy="21%" r="80%"><stop stop-color="currentColor" stop-opacity=".34"/><stop offset=".7" stop-color="currentColor" stop-opacity=".06"/><stop offset="1" stop-color="currentColor" stop-opacity=".27"/></radialGradient></defs>
 <g transform="translate(210 142) rotate(-21)" stroke="currentColor" stroke-opacity=".38"><circle r="115" fill="url(#earth)"/>${meridians}${latitudes}
 <ellipse rx="183" ry="56" stroke-dasharray="3 6"/><ellipse rx="163" ry="47" opacity=".55"/></g>
 ${path('M292 170 Q223 19 125 109', 'var(--ink)', 2.2, 'stroke-dasharray="6 4"')}
 ${[
   [292, 170],
   [125, 109],
 ]
   .map(([x, y]) => dot(x, y, 14, 'var(--glow)') + dot(x, y, 7, 'var(--ink)') + dot(x, y, 4, 'var(--paper)'))
   .join('')}
 <g fill="var(--ink)" font-size="14" font-weight="730"><text x="26" y="103">Starkville</text><text x="315" y="184">Kumasi</text></g>
 </svg>`
}
