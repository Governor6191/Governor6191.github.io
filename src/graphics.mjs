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
function routes() {
  const grid = seq(24, (i) =>
    path(`M${i * 28 - 100} -50v480M-150 ${i * 24 - 70}h950`, '#bbf4ff36', i % 4 === 0 ? 5 : 1.5),
  )
  const roads = seq(5, (i) =>
    path(`M-60 ${64 * i} Q185 ${84 * i} 284 ${88 * i - 145} T550 ${72 * i - 98}`, '#0e4b5e', 7),
  )
  const route = 'M66 225H152V140H264V188H358V92H442'
  const nodes = [
    [66, 225],
    [152, 225],
    [152, 140],
    [264, 140],
    [264, 188],
    [358, 188],
    [358, 92],
    [442, 92],
  ]
  return `<g transform="rotate(-14 250 155)">${grid}${roads}
 ${path('M66 225H218V282H396V92H442M152 140V54H358V92', '#8ae9e7', 2, 'stroke-dasharray="7 7"')}
 ${path(route, '#34effa40', 20)}${path(route, '#6affe7', 6)}
 ${nodes.map(([x, y]) => dot(x, y, 10, '#128288') + dot(x, y, 6)).join('')}
 ${dot(66, 225, 21, '#08e4d83d') + dot(66, 225, 10, '#ffc782')}
 </g><g transform="translate(418 47)"><rect x="-25" y="-25" width="50" height="50" rx="11" fill="#e1ffff"/><path d="M0 -15V15M-15 0H15" stroke="#007685" stroke-width="10"/></g>`
}
function hubs() {
  const lines = seq(12, (i) => {
    const q = (i * Math.PI) / 6 + 0.32,
      r = 143 + (i % 2) * 69,
      x = Math.round(250 + r * Math.cos(q)),
      y = Math.round(155 + 0.62 * r * Math.sin(q))
    return (
      path(`M250 155 Q${250 + (x - 250) * 0.31 + 26} ${y + 18} ${x} ${y}`, '#8bd6ffad', 2) +
      dot(x, y, 16, '#509bfe50') +
      dot(x, y, 8, '#b1eeff') +
      dot(x, y, 4, '#457afa')
    )
  })
  return `<g>${seq(7, (i) => `<ellipse cx="250" cy="155" rx="${i * 51}" ry="${i * 31}" stroke="#9fceff3a" stroke-dasharray="3 6"/>`)}${lines}${dot(250, 155, 46, '#7fceff45') + dot(250, 155, 35, '#ebf9ff')}<g stroke="#144ff7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M240 136H260M244 136V164a6 6 0 0 0 12 0V136M245 153H255"/></g></g>`
}
function axes() {
  const pts = seq(122, (i) => {
    const a = i * 2.4,
      r = Math.sqrt(i / 122)
    return dot(
      Math.round(Math.cos(a) * 184 * r),
      Math.round(Math.sin(a) * 65 * r),
      (i % 3) + 2,
      i % 6 === 0 ? '#fff' : '#8ce4ff',
    )
  })
  return `<g transform="translate(250 155) rotate(-25)">${seq(6, (j) => `<ellipse rx="${j * 45}" ry="${j * 16}" stroke="#b8cdf264" stroke-dasharray="5 5"/>`)}
 <g opacity=".84">${pts}</g>
 ${path('M-237 0H237l-15 -9M237 0l-15 9', '#fff', 4)}${path('M0 122V-122l-9 15M0 -122l9 15', '#ffc86b', 4)}
 ${dot(0, 0, 8)}</g>`
}
export function researchArt(id) {
  if (id === 'aco') return routes()
  if (id === 'sample-referrals') return hubs()
  if (id === 'pca') return axes()
}
// A schematic academic journey. Longitude meridians are projected on a sphere.
export function journey() {
  const meridians = seq(10, (i) => `<ellipse rx="${(115 * Math.cos(i * 0.155)).toFixed(1)}" ry="115"/>`)
  const latitudes = seq(11, (i) => {
    const y = (i - 5) * 19,
      r = Math.sqrt(115 ** 2 - y ** 2)
    return `<ellipse cx="0" cy="${y}" rx="${r.toFixed(1)}" ry="${(r * 0.17).toFixed(1)}"/>`
  })
  return `<svg class="journey" viewBox="0 0 420 284" aria-hidden="true" fill="none">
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
