import { tenors } from './model.js'

// A fixed observation with two model fits. The faint echoes give the observed line depth.
export function treasuryCover(day) {
  const points = (values) => values.map((v, i) => [40 + i * 60, 198 - v * 19].map((n) => +n.toFixed(2)))
  const path = (values) => 'M' + points(values).join('L')
  const dots = (values, fill) =>
    points(values)
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${fill}" stroke="#071738" stroke-width="2"/>`)
      .join('')
  const fit = (values, id) => `<g class="fit-${id}" opacity="${id === 0 ? 1 : 0}">
    <path d="${path(values)}" stroke="#ffb454" stroke-width="9" opacity=".16"/>
    <path d="${path(values)}" stroke="#ffd085" stroke-width="3.6"/>${dots(values, '#ffd085')}
    <text x="280" y="42" fill="#ffe0b2">${id === 0 ? 'Ordinary' : 'Constrained'} PCA</text>
  </g>`
  return `<svg viewBox="0 0 500 310" fill="none" font-family="Manrope,sans-serif" font-weight="650" font-size="19" stroke-linejoin="round">
  <defs>
   <radialGradient id="tb-bg" cx=".4" cy=".9" r=".9"><stop stop-color="#075db8"/><stop offset=".68" stop-color="#082c65"/><stop offset="1" stop-color="#04142e"/></radialGradient>
   <linearGradient id="tb-area" x2="0" y2="1"><stop stop-color="#16d8ff" stop-opacity=".46"/><stop offset="1" stop-color="#0066ee" stop-opacity=".05"/></linearGradient>
   <linearGradient id="tb-shine"><stop stop-color="#51dbff" stop-opacity="0"/><stop offset=".5" stop-color="#51dbff" stop-opacity=".21"/><stop offset="1" stop-color="#51dbff" stop-opacity="0"/></linearGradient>
   <path id="tb-observed" d="${path(day.observed)}"/>
  </defs>
  <rect width="500" height="310" fill="url(#tb-bg)"/>
  <g stroke="#b3ecff" stroke-opacity=".16">
  ${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${65 + i * 38}h500"/>`).join('')}
  ${tenors.map((_, i) => `<path d="M${40 + i * 60} 65v190"/>`).join('')}</g>
  <path d="${path(day.observed)}V255H40Z" fill="url(#tb-area)"/>
  <g stroke="#68dcff" stroke-width="1">${Array.from({ length: 16 }, (_, i) => `<use href="#tb-observed" transform="translate(${(i + 1) * 1.7} ${(i + 1) * 2.4})" opacity="${(0.52 - i * 0.03).toFixed(2)}"/>`).join('')}</g>
  <path d="M220 65V255" stroke="#7bdeff" stroke-dasharray="4 5"/>
  <use href="#tb-observed" stroke="#87f8ff" stroke-width="3.8"/>${dots(day.observed, '#9dffff')}
  <circle cx="112" cy="36" r="5" fill="#93ffff"/><text x="125" y="42" fill="#befcff">Observed</text>
  <circle cx="267" cy="36" r="5" fill="#ffd085"/>
  ${fit(day.pca3, 0)}${fit(day.protected3, 1)}
  <g class="tb-cursor" transform="translate(220)">
    <rect x="-38" y="65" width="76" height="190" fill="url(#tb-shine)"/>
    <path d="M0 65V255" stroke="#d4fcff" stroke-opacity=".65"/>
    <g class="tb-focus" transform="translate(0,141)"><circle r="13" fill="#75faff" fill-opacity=".23" stroke="#9effff"/><circle r="5" fill="white"/></g>
  </g>
  ${tenors.map((y, i) => `<text text-anchor="middle" font-family="IBM Plex Mono,monospace" x="${40 + i * 60}" y="282" fill="${y === 5 ? '#a1ffff' : '#d1e9ff'}">${y}Y</text>`).join('')}
  </svg>`
}
