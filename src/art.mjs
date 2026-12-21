import { researchArt } from './graphics.mjs'
import { treasuryCover } from './treasury/cover.mjs'
import { example } from './treasury/view.mjs'
// Decorative project covers. Scientific plots on the detail pages retain their original colors and axes.
export function art(id) {
  let content = ''
  if (id === 'treasury-pca') {
    content = treasuryCover(example)
  } else if (id === 'sar-flood') {
    const map =
      '<image href="/assets/images/flood-cover.jpg" width="500" height="310" preserveAspectRatio="xMidYMid slice"/>'
    content = `<svg viewBox="0 0 500 310" preserveAspectRatio="xMidYMid slice">
      <clipPath id="map-sweep"><rect width="500" height="310"/></clipPath>
      <g style="filter:grayscale(1) brightness(.85)">${map}</g>
      <g clip-path="url(#map-sweep)">${map}</g>
      <path class="scan" d="M0 0V310" transform="translate(510)" stroke="#aff" stroke-width="3"/>
    </svg>`
  } else if (id === 'brain-tumor-uncertainty') {
    content = `<svg viewBox="60 151 340 211">
      <clipPath id="mri-sweep"><rect x="60" y="151" width="340" height="211"/></clipPath>
      <image href="/assets/images/brats_uncertainty.png" width="1920" height="480" style="filter:brightness(.88) contrast(2.05)"/>
      <image href="/assets/images/brats_uncertainty.png" width="1920" height="480" x="-1392" clip-path="url(#mri-sweep)" style="mix-blend-mode:screen;filter:saturate(2)"/>
      <path class="scan" d="M0 151V362" transform="translate(410)" stroke="#9de8ff" stroke-width="1.7"/>
    </svg>`
  } else {
    const n = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')
    if (['lwr', 'aco', 'sample-referrals', 'pca'].includes(id)) content = researchArt(id)
    else if (id === 'sar-flood-aws') {
      content = n(
        8,
        (i) =>
          `<path transform="translate(0 ${i * 17})" d="M128 85 250 26 372 85 250 144Z" stroke="#0733ab" stroke-width="2" fill="${i === 0 ? '#2752f5' : 'none'}"/>`,
      )
    } else if (id === 'skin-lesion-uncertainty') {
      content = n(
        25,
        (i) =>
          '<g>' +
          n(
            16,
            (j) =>
              `<circle cx="${i * 21}" cy="${j * 21}" r="${(2 + 6 * Math.abs(Math.sin(0.18 * i + j * 0.23))).toFixed(1)}" fill="${j < 14 - i * 0.5 + 3 * Math.cos(i / 3) ? '#673944' : '#f79b7c'}"/>`,
          ) +
          '</g>',
      )
    } else {
      content = n(
        32,
        (i) =>
          `<ellipse cx="250" cy="155" rx="185" ry="66" transform="rotate(${i * 5.625} 250 155)" stroke="#c9ffec" stroke-width="1.6"/>`,
      )
    }
    content = `<svg viewBox="0 0 500 310" fill="none" preserveAspectRatio="xMidYMid slice">${content}</svg>`
  }
  return `<div aria-hidden="true" data-illustration="${id}" class="cover art-${id}">${content}</div>`
}
