import { logos, mark } from './graphics.mjs'
import { navigation } from './navigation.js'
import { readFileSync } from 'node:fs'
export const data = JSON.parse(readFileSync(new URL('./content/site.json', import.meta.url), 'utf8'))
export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const glyphs = {
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  diagonal: 'M5 19 19 5M6 5h13v13',
  down: 'M12 4v16m-7-7 7 7 7-7',
  left: 'M19 12H5m6-6-6 6 6 6',
  prev: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  chevron: 'm6 9 6 6 6-6',
  play: 'M7 5v14l11-7Z',
  pause: 'M8.5 5.5v13m7-13v13',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  file: 'M14 3H5v18h14V8zm0 0v5h5M9 12h6m-6 4h4',
  rotate: 'M9 5 6 8l3 3M6 8h7c11 0 12 9-1 9C3 17 0 13 4 10',
  copy: 'M9 9h11v12H9zM15 6V3H4v12h2',
  close: 'M5 5l14 14M5 19 19 5',
  reset: 'M4 4v6h6M4.5 10a8 8 0 1 1 1.6 7',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
}
export const icon = (id) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${id === 'pause' ? 3 : 1.7}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyphs[id]}"/></svg>`
export const link = (url, label, symbol = 'arrow', cls = 'text-link') =>
  `<a class="${cls}" href="${esc(url)}">${esc(label)}${icon(symbol)}</a>`
export const available = () => `<span class="status"><i></i>${esc(data.availability)}</span>`
export const cvs = () =>
  ['Professional', 'Academic']
    .map(
      (kind) =>
        `<a href="/assets/cv/${kind.toLowerCase()}.pdf" download="Sylvester-Arhin-Mensah-${kind}-CV.pdf">${icon('file')}<span>${kind} CV <small>PDF</small></span>${icon('download')}</a>`,
    )
    .join('')
export const cvMenu = () =>
  `<details class="cv-menu"><summary class="btn">${icon('download')} <span>CV</span> ${icon('chevron')}</summary><div class="cv-list">${cvs()}</div></details>`
export function surface() {
  return `<figure class="plot" aria-label="Interactive mathematical surfaces">
  <div class="graph">
   <canvas width="760" height="530" tabindex="0" role="img" aria-label="Three-dimensional function. Drag or use arrow keys to rotate. Home resets the view. Press Enter to examine each marker and Escape to clear."></canvas><output hidden></output>
   <span aria-hidden="true" class="drag-hint">${icon('rotate')} Drag to rotate</span>
  </div>
  <figcaption>
   <button type="button" data-step="-1" aria-label="Previous surface">${icon('prev')}</button>
   <span data-label aria-live="polite">Gaussian landscape</span>
   <button type="button" data-step="1" aria-label="Next surface">${icon('next')}</button>
   <button type="button" data-play aria-label="Pause surface motion">${icon('pause')}${icon('play')}</button>
  </figcaption>
 </figure>`
}

export function portrait() {
  return `<button type="button" class="portrait glass" aria-label="View full portrait of ${data.name}" aria-haspopup="dialog"><img src="/assets/images/sylvester-arhin-mensah.jpg" alt="${data.name}" width="1024" height="1280"></button>`
}
export function portraitViewer() {
  return `<dialog id="photo" aria-label="Portrait of ${data.name}"><img width="1024" height="1280" src="/assets/images/sylvester-arhin-mensah.jpg" alt="${data.name}"><button type="button" class="circle" aria-label="Close portrait">${icon('close')}</button></dialog>`
}
export function hero(poster = false) {
  const [first, ...last] = data.name.split(' ')
  return `<section class="scene">
 <canvas class="field" aria-hidden="true"></canvas>
 <div class="wrap hero">
  <div class="intro">
   ${poster ? '<img width="60" height="60" src="/src/identity/mark.svg" alt="">' : available()}
   <h1 aria-label="${esc(data.name)}">${esc(first)}<br><span>${esc(last.join(' '))}</span></h1>
   <p>${poster ? 'Applied mathematics · Data science · Machine learning' : esc(data.headline)}</p>
   ${
     poster
       ? ''
       : `<div class="actions">${link('/projects.html', 'Explore my work', 'arrow', 'btn primary')}${cvMenu()}</div>
   <div class="profile-links">${socials()}<span></span><button type="button" class="open-lab text-link" aria-haspopup="dialog">${mark} Graph lab ${icon('diagonal')}</button></div>`
   }
  </div>
  <div class="visual">
   ${portrait()}
   ${
     poster
       ? ''
       : `<div class="motion glass"><button class="wave-play circle" type="button" aria-label="Play waves">${icon('play')}${icon('pause')}</button>
   <label for="wave">Harmonic waves</label><input id="wave" aria-label="Wave frequency" type="range" min="0" max="100" value="40"></div>`
   }
  </div>
 </div></section>
 ${
   poster
     ? ''
     : `${portraitViewer()}
 <dialog id="lab" aria-labelledby="lab-title">
    <div class="lab-head"><div><div class="eyebrow">Interactive mathematics</div><h2 id="lab-title">Graph lab</h2></div>
    <button class="close-lab circle" aria-label="Close graph lab" autofocus>${icon('close')}</button></div>
    ${surface()}
    <div class="lab-notes"><p data-explain></p><small>Rotate with the arrow keys. Press Enter to inspect a marker and Home to reset.</small></div>
 </dialog>`
 }`
}
export const socials = () =>
  ['GitHub', 'LinkedIn']
    .map((label) => {
      const id = label.toLowerCase()
      return `<a class="social-icon" title="${label}" aria-label="${label}" href="${data[id]}">${logos[id]}</a>`
    })
    .join('')
export const contactLine = () =>
  `<div class="email-row"><a href="mailto:${data.email}">${data.email}</a><button type="button" data-copy="${data.email}" aria-label="Copy email address">${icon('copy')}</button><span role="status"></span></div>`
export function shell({ page, title, description, path, body, demo = false }) {
  const url = 'https://governor6191.github.io' + path
  const full = esc(
    page === 'home' ? data.name + ' — Data Science & Applied Mathematics' : title + ' · ' + data.name,
  )
  const desc = esc(description || data.description)
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${full}</title>
<meta name="description" content="${desc}">
<meta name="author" content="${data.name}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${full}">
<meta property="og:description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:image:alt" content="Sylvester Arhin Mensah, data science, machine learning and applied mathematics">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://governor6191.github.io/og/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${full}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="https://governor6191.github.io/og/og-image.png">
<meta name="theme-color" content="#060e20">
<script src="/src/color.js"></script>
<link rel="icon" href="/src/identity/mark.svg">
<link rel="preload" as="font" href="/src/identity/manrope.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/src/design.css">
<link rel="stylesheet" href="/src/pages.css">
<link rel="stylesheet" href="/src/site.css">
${path.includes('tmc-math-hub') ? '<link rel="stylesheet" href="/src/catalog.css">' : ''}
${demo ? '<link rel="stylesheet" href="/src/explorer/style.css">' : ''}
<link rel="stylesheet" href="/src/studio.css">${page === 'home' || page === 'about' ? '\n<link rel="stylesheet" href="/src/globe.css">\n<script type="module" src="/src/globe.js"></script>' : ''}
${page === 'home' || path === '/projects.html' ? '<link rel="stylesheet" href="/src/treasury/spotlight.css">\n' : ''}${path === '/projects/treasury-pca/' ? '<link rel="stylesheet" href="/src/treasury/experiment.css">\n<script type="module" src="/src/treasury/explorer.js"></script>\n' : ''}<script type="module" src="/src/site.js"></script>
</head>
<body data-page="${page}">
${navigation(page)}
<main id="main">${body}</main>
<footer class="wrap end">
${page === 'contact' ? '' : `<div class="reach"><div>${available()}<h2>Get in touch</h2>${contactLine()}</div><div class="footer-links">${socials()}${link('/contact.html', 'Contact')}</div></div>`}
<div class="copyright"><span>© ${new Date().getFullYear()} ${data.name}</span><a href="#">Back to top ↑</a></div>
</footer>
</body>
</html>`
}
