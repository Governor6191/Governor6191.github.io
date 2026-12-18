import { researchArt } from './graphics.mjs'
// Decorative project covers. Scientific plots on the detail pages retain their original colors and axes.
export function art(id) {
  let content = ''
  if (id === 'sar-flood') {
    content = `<svg viewBox="0 0 500 310" preserveAspectRatio="xMidYMid slice"><image href="/assets/images/flood-cover.jpg" width="500" height="310"/></svg>`
  } else if (id === 'brain-tumor-uncertainty') {
    content = `<svg viewBox="60 151 340 211"><image href="/assets/images/brats_uncertainty.png" width="1920" height="480" style="filter:brightness(.88) contrast(2.05)"/><image href="/assets/images/brats_uncertainty.png" width="1920" height="480" x="-1392" style="mix-blend-mode:screen;filter:saturate(2)"/></svg>`
  } else {
    const n = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')
    if (['aco', 'sample-referrals', 'pca'].includes(id)) content = researchArt(id)
    else if (id === 'lwr') {
      content = n(42, (i) => {
        let x = i * 20 - 150
        const wave = 303 - i * 5
        return `<path d="M${x} 380 Q${x + 122} ${wave} ${x + 145} ${wave - 56} T${x + 170} ${wave - 178} L${x + 375} -200" stroke="${i % 4 === 1 ? '#aaf8ff' : '#76b8ff'}" opacity=".85" stroke-width="1.8"/>
      <circle cx="${x + 145}" cy="${wave - 56}" r="5" fill="#ffbe79"/><circle cx="${x + 159}" cy="${wave - 97}" r="3.4" fill="#fff"/>`
      })
    } else if (id === 'sar-flood-aws') {
      content = n(
        8,
        (i) =>
          `<path transform="translate(0 ${i * 17})" d="M128 85 250 26 372 85 250 144Z" stroke="#0733ab" stroke-width="2" fill="${i === 0 ? '#2752f5' : 'none'}"/>`,
      )
    } else if (id === 'skin-lesion-uncertainty') {
      content = n(25, (i) =>
        n(
          16,
          (j) =>
            `<circle cx="${i * 21}" cy="${j * 21}" r="${(2 + 6 * Math.abs(Math.sin(0.18 * i + j * 0.23))).toFixed(1)}" fill="${j < 14 - i * 0.5 + 3 * Math.cos(i / 3) ? '#673944' : '#f79b7c'}"/>`,
        ),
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
  return `<div aria-hidden="true" class="cover art-${id}">${content}</div>`
}
