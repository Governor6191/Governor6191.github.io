import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  data,
  esc as e,
  icon,
  link,
  cvs,
  available,
  hero,
  portrait,
  portraitViewer,
  shell,
  socials,
  contactLine,
} from './src/layout.mjs'
import { catalogActivity } from './src/catalog.mjs'
import { journeyFallback } from './src/graphics.mjs'
import { art } from './src/art.mjs'
import { treasuryLab } from './src/treasury/view.mjs'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const { featured, spotlight, featuredResearch, pages, projectFilters, figures, researchNotes, traffic } = JSON.parse(
  readFileSync('src/content/pages.json', 'utf8'),
)
const { projects, research } = data
const entries = [...projects, ...research]
const url = (p) => `/${research.includes(p) ? 'research' : 'projects'}/${p.id}/`
const html = (list, fn) => list.map(fn).join('')
const tags = (p) => `<div class="tags">${html(p.tags, (t) => `<span>${e(t)}</span>`)}</div>`
const heading = (title, href, label) =>
  `<div class="section-head"><h2>${e(title)}</h2>${href ? link(href, label) : ''}</div>`
const anchor = (id) => `<span id="${id}" class="anchor"></span>`
const legacy = { 'skin-lesion-uncertainty': 'skin-lesion', 'brain-tumor-uncertainty': 'brain-tumor' }
const item = (p) => `<article id="${p.id}" class="work-item" data-entry="${p.id}">
  ${legacy[p.id] ? anchor(legacy[p.id]) : ''}
  <a href="${url(p)}">${art(p.id)}
  <div class="eyebrow">${p.id === spotlight ? 'Featured · ' : ''}${e(p.category)}</div>
  <h3>${e(p.title)}${icon('diagonal')}</h3></a>
  <p>${e(p.summary)}</p>
  ${p.id === 'treasury-pca' ? link(url(p) + '#compare', 'Compare yield curves') : p.id === 'sar-flood' ? link('/projects/flood-demo.html', 'Explore flood maps') : p.id === 'lwr' ? link('/research/lwr/#simulation', 'Simulate traffic') : p.id.includes('uncertainty') ? link(url(p) + '#compare', 'Compare models') : p.id === 'tmc-math-hub' ? link(url(p) + '#catalog', 'Explore the catalog data') : tags(p)}
 </article>`
const cards = (list) => `<div class="works">${html(list, item)}</div>`
const spotlightCard = (p) => `<article id="${p.id}" class="work-item spotlight" data-entry="${p.id}">
  <a href="${url(p)}">
    ${art(p.id)}
    <div class="spotlight-copy">
      <div class="eyebrow">Featured project · ${e(p.category)}</div>
      <h3>${e(p.title)}${icon('diagonal')}</h3>
      <p>${e(p.summary)}</p>
      <span class="text-link">Explore the project ${icon('arrow')}</span>
    </div>
  </a>
</article>`
const selected = () => `<div class="works">${html(featured, id => {
  const project = projects.find(p=>p.id===id)
  return id === spotlight ? spotlightCard(project) : item(project)
})}</div>`

const researchList = (list = research) =>
  `<div class="works research-list">${html(
    list,
    (p) => `<article class="work-item research-card" id="${p.id}">
 <a href="${url(p)}">${art(p.id)}<div class="eyebrow">${e(p.category)}</div>
 <h3>${e(p.title)}${icon('diagonal')}</h3></a>
 <p>${e(p.summary)}</p><div class="meta">${e(p.status)}</div>
 </article>`,
  )}</div>`
const stops = data.education.filter(row => row.place).reverse()
const journey = () => `<div class="journey" role="group" aria-label="My academic journey">
  ${journeyFallback()}
  <div class="globe" hidden>
    <div class="globe-map">
      <canvas role="slider" tabindex="0" aria-label="Rotate globe" aria-valuemin="-180" aria-valuemax="180" aria-valuenow="-45" aria-describedby="globe-help"></canvas>
      ${html(stops, ({ place, org }) => `<button type="button" class="globe-city" data-city="${e(place.id)}" data-lat="${place.lat}" data-lon="${place.lon}" aria-label="Explore ${e(place.city)}, ${e(org)}" aria-pressed="false" aria-controls="globe-caption"><i></i>${e(place.city)}</button>`)}
    </div>
    <span class="visually-hidden" id="globe-help">Drag or use the arrow keys to rotate. Home resets the view. Select a city to explore its degree.</span>
    <div class="globe-bar">
      <button type="button" class="circle globe-toggle" aria-label="Pause globe">${icon('pause')}${icon('play')}</button>
      <div id="globe-caption" aria-live="polite" aria-atomic="true">
        <span>${icon('rotate')} Drag to rotate</span>
        ${html(stops, ({ place, title }) => `<a hidden href="/about.html#education-${e(place.id)}"><strong>${e(place.label)} ${icon('diagonal')}</strong>${e(title)}</a>`)}
      </div>
      <button type="button" class="circle globe-reset" aria-label="Reset globe" title="Reset globe">${icon('reset')}</button>
    </div>
  </div>
</div>`
const home = () =>
  hero() +
  `<section id="work" class="wrap block">${heading('Selected work', '/projects.html', 'All projects')}${selected()}</section>
 <section id="research" class="wrap block">${heading('Research', '/research.html', 'All research')}${researchList(featuredResearch.map((id) => research.find((p) => p.id === id)))}</section>
 <section id="about" class="wrap block home-about"><div class="orbit">${journey()}</div>
 <div><h2>About me</h2><p>${e(data.bio[0])}</p><div class="actions">${link('/about.html', 'Experience and education')}${link('/teaching.html', 'Teaching')}</div></div></section>`
function lead(page, extra = '') {
  const { title, summary } = pages[page]
  return `<section class="wrap lead${page === 'research' ? ' research-lead' : ''}"><div><h1>${e(title)}<span>.</span></h1><p>${e(summary)}</p>${extra}</div>
 ${page === 'research' ? `<div class="attractor"><canvas class="field" aria-hidden="true"></canvas><div class="motion glass"><button class="wave-play circle" type="button" aria-label="Play attractor">${icon('play')}${icon('pause')}</button><label for="spin">Lorenz attractor</label><input type="range" id="spin" min="0" max="100" value="50" aria-label="Rotate Lorenz attractor"></div></div>` : ''}</section>`
}
const allProjects = () =>
  lead('projects') +
  `<section aria-label="Project catalog" class="wrap catalog">
 <h2 class="visually-hidden">Project catalog</h2><div class="filters" hidden role="group" aria-label="Filter projects">
 ${html([['All', []], ...Object.entries(projectFilters)], ([name, ids], i) => `<button data-filter="${ids.join(' ')}" aria-pressed="${!i}">${name}</button>`)}
 <span role="status"></span></div>
 ${cards(projects)}</section>`
function simulator() {
  const control = (id, label, min, max, val) =>
    `<label>${label}<span><input id="${id}" type="range" min="${min}" max="${max}" value="${val}"><output for="${id}">${val}</output></span></label>`
  return `<div class="traffic" data-free="${traffic.freeSpeed}" data-jam="${traffic.jamDensity}">
 <div class="road-label"><span>Traffic direction →</span><span>One mile</span></div>
 <svg role="img" viewBox="0 0 920 148" aria-label="Traffic simulation"></svg>
 <div class="road-label"><span>Wave speed</span><strong data-wave></strong></div>
 <div class="road-sliders">${control('upstream', 'Upstream density', 24, 75, traffic.upstream)}${control('downstream', 'Downstream density', 80, 148, traffic.downstream)}${control('seconds', 'Elapsed time', 0, 60, 0)}</div>
 <div class="actions"><button class="btn primary" data-run>Play</button><button class="btn" data-reset>Reset</button></div>
 <p>The orange line marks the change in density, measured in vehicles per mile per lane. Try raising the downstream density until the wave moves against traffic.</p>
 </div>`
}
const allResearch = () =>
  lead('research') +
  `<section class="wrap research-index" aria-label="Research index"><h2 class="visually-hidden">Research index</h2>${researchList()}</section><section id="lwr-anim" class="wrap block">${heading('Traffic flow lab', '/research/lwr/', 'Read the study')}${trafficIntro()}${simulator()}</section>`
const trafficIntro = () =>
  `<p class="deck">Change the traffic density on either side of a queue. This illustration uses the fitted free-flow speed of ${traffic.freeSpeed} mph and jam density of ${traffic.jamDensity} vehicles per mile per lane from my course paper. The slider settings are hypothetical.</p>`
const timeline = (title, list) =>
  `<section class="block wrap two-col timeline"><div><h2>${title}</h2>${title === 'Education' ? journey() : ''}</div><div class="history">${html(list, (row) => `<article class="event"${row.place ? ` id="education-${e(row.place.id)}"` : ''}><div class="meta">${e(row.dates)}</div><h3>${e(row.title)}</h3><strong>${e(row.org)}</strong><p>${e(row.text)}</p></article>`)}</div></section>`
const cvPanel = () =>
  `<section class="wrap block two-col" id="cv"><h2>Download CVs</h2><div class="cv-list">${cvs()}</div></section>`

const about = () =>
  `<section class="wrap biography">
 <div class="bio-art">${portrait()}<div class="location glass"><svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0"/></svg>${e(data.location)}</div></div>
 <div class="bio-text">${available()}<h1>About me<span>.</span></h1>
 ${html(data.bio, (para) => `<p>${e(para)}</p>`)}
 <div class="actions">${link('#cv', 'Download CVs', 'down', 'btn primary')}${socials()}</div></div></section>${portraitViewer()}` +
  timeline('Education', data.education) +
  timeline('Experience', data.experience) +
  `<section class="wrap block two-col"><h2>Tools &amp; methods</h2><div class="methods">${html(data.skills, (s) => `<div class="skill"><h3>${e(s.label)}</h3><p>${e(s.items.join(' · '))}</p></div>`)}</div></section>` +
  cvPanel()
const teaching = () =>
  lead('teaching') +
  timeline('Teaching record', data.teaching) +
  `<section class="wrap block two-col"><h2>Student resources</h2>
 <div class="resource glass"><h3>TMC Math Hub</h3><p>${e(projects.find((p) => p.id === 'tmc-math-hub').summary)}</p><div class="actions">${link('/projects/tmc-math-hub/', 'About the library')}${link(projects.find((p) => p.id === 'tmc-math-hub').links[0].href, 'Open Math Hub', 'diagonal')}</div></div></section>`
const contact = () =>
  `<section class="wrap contact-page"><div>${available()}<h1>Get in touch<span>.</span></h1><p>${e(pages.contact.summary)}</p>${contactLine()}<div class="actions">${socials()}</div><p class="meta">${e(data.location)}</p></div>
 <form action="mailto:${data.email}" method="post" enctype="text/plain" id="contact-form"><h2>Write an email</h2>
 <label>Your name<input id="contact-name" name="name" autocomplete="name" required maxlength="100"></label>
 <label>Email address<input type="email" id="contact-email" name="email" autocomplete="email" required maxlength="160"></label>
 <label>Subject<input id="contact-topic" name="subject" required maxlength="120"></label>
 <label>Message<textarea id="contact-message" name="message" rows="4" required maxlength="1000"></textarea></label>
 <button class="btn primary">Open email app ${icon('diagonal')}</button><p id="contact-status" role="status">Review and send the draft in your email app. This site stores no form data.</p></form></section>` +
  cvPanel()
const metricRow = (p) =>
  p.metrics.length
    ? `<dl class="stats">${html(p.metrics, (m) => `<div><dt>${e(m.label)}</dt><dd>${e(m.value)}</dd></div>`)}</dl>`
    : ''
const demoIds = { 'brain-tumor-uncertainty': 'brats', 'skin-lesion-uncertainty': 'calibration' }
function showFigures(id) {
  if (!figures[id]) return ''
  return `<div class="figures ${id === 'skin-lesion-uncertainty' ? 'paired' : ''}">${html(figures[id], ([src, alt]) => `<figure><a href="${src}" aria-label="Enlarge figure. ${e(alt)}"><img loading="lazy" src="${src}" alt="${e(alt)}"></a><figcaption>${e(alt)}</figcaption></figure>`)}</div>`
}
function citation(id) {
  const entry = researchNotes[id]
  if (!entry) return ''
  return `<section id="refs" class="references"><h2>Source</h2><p>${e(entry.references)}</p>
 <div id="cite"><h3>Citation</h3><p id="cite-bibtex">${e(entry.citation)}</p>
 <button id="cite-copy" class="text-link" data-copy="${e(entry.citation)}">Copy citation ${icon('copy')}</button><span role="status"></span></div></section>`
}
const sectionMap = { aco: [[1, 2, 3, 7], [4], [5, 6, 8]] }
const chapters = JSON.parse(readFileSync('src/content/paper.json', 'utf8'))
function paperGuide(p) {
  return `<section class="paper-guide"><h2>Inside the course paper</h2>
 ${html(
   chapters,
   ([name, page, text], i) => `<details id="${i === 11 ? 'code' : 's' + (i + 1)}">
 <summary><span class="meta">${String(i + 1).padStart(2, '0')}</span>${e(name)}${icon('chevron')}</summary>
 <p>${e(text)}</p>${link(p.links[0].href + '#page=' + page, 'PDF · page ' + page, 'diagonal')}
 </details>`,
 )}</section>`
}
function detail(p) {
  const id = p.id,
    category = research.includes(p) ? 'research' : 'projects'
  const list = data[category],
    next = list[(list.indexOf(p) + 1) % list.length]
  const demo = demoIds[id]
  const links = html(p.links, ({ label, href }, i) =>
    link(
      href,
      label,
      href.startsWith('http') || href.endsWith('.pdf') ? 'diagonal' : 'arrow',
      i ? 'text-link' : 'btn primary',
    ),
  )
  return `<article class="wrap story${id === 'treasury-pca' ? ' treasury-story' : ''}">
  <header><a class="back text-link" href="/${category}.html">${icon('left')} All ${category}</a>
  <div class="eyebrow">${e(p.category)}${p.status ? ' · ' + e(p.status) : ''}</div>
  <h1>${e(p.title)}<span>.</span></h1>
  <p>${e(p.summary)}</p>
  ${links ? `<div class="actions" id="links">${id === 'lwr' ? '' : anchor('code')}${anchor('reproduce')}${links}</div>` : ''}
  </header>
  ${id === 'treasury-pca' ? treasuryLab() : metricRow(p)}
  ${id === 'tmc-math-hub' ? catalogActivity() : ''}
  ${demo ? `<section id="compare" class="experiment"><h2>Compare models</h2><div data-demo="${demo}"></div></section>` : ''}
  ${id === 'lwr' ? `<section id="simulation" class="experiment"><h2>Simulate a traffic wave</h2>${trafficIntro()}${simulator()}</section>` : ''}
  <div class="study-body"><div class="story-tools">${tags(p)}${id === 'sar-flood' ? link('/projects/flood-demo.html', 'Open flood explorer') : ''}</div>
  <div>${html(p.sections, (s, i) => `<section>${html(sectionMap[id]?.[i] || [], (n) => anchor('s' + n))}<h2>${e(s.title)}</h2><p>${e(s.text)}</p></section>`)}
  ${id === 'lwr' ? paperGuide(p) : ''}
  ${citation(id)}</div></div>
  ${showFigures(id)}
  <a class="next-story" href="${url(next)}"><span class="meta">Next ${category === 'projects' ? 'project' : 'study'}</span><strong>${e(next.title)} ${icon('arrow')}</strong></a>
 </article>`
}
function flood() {
  return `<div class="wrap story flood"><header>${link('/projects/sar-flood/', 'Radar flood mapping', 'left', 'text-link back')}
 <h1>${pages.flood.title}<span>.</span></h1><p>${e(pages.flood.summary)}</p></header>
 <section aria-label="Flood comparison" id="map"><h2 class="visually-hidden">Prediction and reference layers</h2>
 <div data-demo="flood"><p>Interactive comparisons require JavaScript. <a href="/assets/images/test_predictions.png">See the original figure</a></p></div>
 </section><section class="context"><h2>What the maps measure</h2>
 <p>The first six examples show water in the Sen1Floods11 benchmark. Their scores cover each region. In Houston the question changes to flooding during Hurricane Harvey. The agreement map and scores exclude permanent water.</p>
 <p>These are saved U-Net predictions. The separate radar crop tool uses an intensity threshold in your browser. Files stay on your device.</p>
 <div class="actions">${link('/projects/sar-flood/', 'Model evaluation')}${link('/projects/sar-flood-aws/', 'AWS deployment')}${link('/projects/sample/harvey_houston_crop.tif', 'Houston sample', 'download')}</div>
 </section></div>`
}
const paths = []
function generate(path, page, title, description, body, demo = false) {
  const file = path.slice(1) + (path.endsWith('/') ? 'index.html' : '')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, shell({ page, title, description, path, body, demo }).replace(/^[ \t]+$/gm, '') + '\n')
  if (path !== '/404.html') paths.push(path)
}
generate('/', 'home', data.name, data.description, home())
for (const [key, fn] of Object.entries({
  projects: allProjects,
  research: allResearch,
  teaching,
  about,
  contact,
})) {
  generate('/' + key + '.html', key, pages[key].title, pages[key].summary, fn())
}
for (const p of entries)
  generate(
    url(p),
    research.includes(p) ? 'research' : 'projects',
    p.title,
    p.summary,
    detail(p),
    !!demoIds[p.id],
  )
generate('/projects/flood-demo.html', 'projects', pages.flood.title, pages.flood.summary, flood(), true)
generate(
  '/404.html',
  '',
  'Page not found',
  'Return to the portfolio.',
  `<section class="wrap lead"><h1>Page not found<span>.</span></h1><p>${link('/', 'Back home', 'left')} &nbsp; ${link('/projects.html', 'Browse projects')}</p></section>`,
)
copyFileSync('assets/cv/professional.pdf', 'cv/sylvester-arhin-mensah-cv.pdf')
writeFileSync(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${html(paths, (p) => '<url><loc>https://governor6191.github.io' + p + '</loc></url>\n')}</urlset>\n`,
)
writeFileSync(
  'og/og-card.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="/src/identity/mark.svg"><title>${data.name}</title><link rel="stylesheet" href="/src/design.css"><link rel="stylesheet" href="/src/pages.css">
<link rel="stylesheet" href="/src/site.css"><link rel="stylesheet" href="/src/studio.css"><script type="module" src="/src/site.js"></script></head>
<body class="og">${hero(true).replace(/^[ \t]+$/gm, '')}</body></html>`,
)
console.log('Built ' + paths.length + ' pages and 404.html')
