const pages = [
  ['home', 'Home', '/'],
  ['projects', 'Projects', '/projects.html'],
  ['research', 'Research', '/research.html'],
  ['teaching', 'Teaching', '/teaching.html'],
  ['about', 'About', '/about.html'],
]

// Render the links at build time so they work without JavaScript.
export function navigation(active) {
  const current = (key) => (active === key ? ' aria-current="page"' : '')
  return `<a class="skip-nav" href="#main">Skip to content</a>
  <header class="masthead">
    <nav class="wrap masthead-row" aria-label="Main">
      <a class="masthead-brand" href="/" aria-label="Sylvester Arhin Mensah, home">
        <img src="/src/identity/mark.svg" width="44" height="44" alt="">
        <span>Sylvester A. Mensah</span>
      </a>

      <details class="palette">
       <summary aria-label="Color theme" title="Color theme"><i></i><svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg></summary>
       <div class="palette-list">
        <strong>Color theme</strong>
        <button type="button" data-mode="auto"><i></i>Auto</button>
        <button type="button" data-mode="blue"><i></i>Deep blue</button>
        <button type="button" data-mode="pearl"><i></i>Pearl white</button>
        <small>Auto follows local time. The page brightens until noon, then fades to deep blue by evening.</small>
       </div>
      </details>
      <a class="masthead-toggle" href="#primary-links" aria-label="Show navigation">
        <span></span><span></span>
      </a>
      <button class="masthead-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="primary-links">
        <span></span><span></span>
      </button>
      <div id="primary-links">
        <div class="masthead-links">
          ${pages.map(([key, text, url]) => `<a href="${url}"${current(key)}><span>${text}</span></a>`).join('\n          ')}
        </div>
        <a class="masthead-contact btn" href="/contact.html"${current('contact')}>
          <span>Get in touch</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18"><path d="M5 19 19 5M6 5h13v13"/></svg>
        </a>
      </div>
    </nav>
  </header>`
}

export function initNav() {
  const nav = document.querySelector('.masthead-row')
  if (!nav || nav.hasAttribute('data-ready')) return
  const button = nav.querySelector('button.masthead-toggle')
  const mobile = window.matchMedia('(max-width: 960px)')
  const isOpen = () => button.getAttribute('aria-expanded') === 'true'
  const toggle = (open) => {
    button.setAttribute('aria-expanded', String(open))
    button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
  }
  button.addEventListener('click', () => toggle(!isOpen()))
  document.addEventListener('click', (event) => {
    if (isOpen() && !button.contains(event.target)) toggle(false)
  })
  document.addEventListener('focusin', (event) => {
    if (isOpen() && !nav.contains(event.target)) toggle(false)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      toggle(false)
      button.focus()
    }
  })
  mobile.addEventListener('change', () => toggle(false))
  if (mobile.matches && location.hash === '#primary-links') toggle(true)
  nav.setAttribute('data-ready', '')
}
