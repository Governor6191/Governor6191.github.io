const journey = document.querySelector('.journey')
if (journey && 'IntersectionObserver' in window) {
  const nearby = new IntersectionObserver(
    (entries) => {
      if (!entries[entries.length - 1].isIntersecting) return
      nearby.disconnect()
      import('./earth.js').then((renderer) => initGlobe(journey, renderer))
    },
    { rootMargin: '450px' },
  )
  nearby.observe(journey)
}

const wrap = (angle) => (((angle % 360) + 540) % 360) - 180
const clampLat = (angle) => Math.max(-75, Math.min(75, angle))

function initGlobe(root, { earth, width, height }) {
  const one = (selector) => root.querySelector(selector)
  const canvas = one('canvas'),
    ctx = canvas.getContext('2d')
  if (!ctx) return
  const toggle = one('.globe-toggle')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const cities = Array.from(root.querySelectorAll('.globe-city'), (button, i) => ({
    button,
    lat: +button.dataset.lat,
    lon: +button.dataset.lon,
    link: root.querySelectorAll('#globe-caption a')[i],
    color: getComputedStyle(button).getPropertyValue('--pin').trim(),
  }))
  const paint = earth(ctx, cities)
  const home = { lat: 18, lon: -45 }
  const view = { ...home, time: 0, selected: -1 }
  let playing = !reduced.matches,
    visible = false,
    drag,
    frame,
    last,
    transition
  let phase = 0,
    automaticView = true

  function render() {
    paint(view)
    const lon = Math.round(view.lon)
    if (canvas.getAttribute('aria-valuenow') !== String(lon) || !canvas.hasAttribute('aria-valuetext')) {
      canvas.setAttribute('aria-valuenow', lon)
      canvas.setAttribute('aria-valuetext', Math.abs(lon) + ' degrees ' + (lon < 0 ? 'west' : 'east'))
    }
  }
  function sync() {
    toggle.dataset.playing = String(playing)
    toggle.title = playing ? 'Pause globe' : 'Play globe'
    toggle.setAttribute('aria-label', toggle.title)
    one('#globe-caption span').hidden = view.selected >= 0
    cities.forEach(({ button, link }, i) => {
      button.setAttribute('aria-pressed', String(view.selected === i))
      link.hidden = view.selected !== i
    })
    schedule()
  }
  function schedule() {
    if (frame || !visible || document.hidden || drag || !(playing || transition)) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    frame = null
    if (!visible || document.hidden || drag || !(playing || transition)) return
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.08))
    if (dt < 1 / 36) {
      frame = requestAnimationFrame(tick)
      return
    }
    last = now
    if (transition) {
      const move = transition
      const t = Math.min(1, (move.elapsed += dt / 0.85))
      const ease = t * t * (3 - 2 * t)
      view.lon = wrap(move.lon + move.dx * ease)
      view.lat = move.lat + move.dy * ease
      if (t === 1) transition = null
    } else {
      // Slowly travel either side of the Atlantic so neither pin disappears.
      phase += (dt * Math.PI) / 15
      view.lon = home.lon + 18 * Math.sin(phase)
      view.lat = home.lat + 3 * Math.sin(phase * 2)
      view.time += dt
    }
    render()
    if (playing || transition) frame = requestAnimationFrame(tick)
  }
  function move(target, selected, animate) {
    playing = animate
    automaticView = selected < 0
    view.selected = selected
    phase = 0
    transition = null
    if (reduced.matches) {
      view.lat = target.lat
      view.lon = target.lon
      render()
    } else {
      transition = {
        lon: view.lon,
        lat: view.lat,
        dx: wrap(target.lon - view.lon),
        dy: target.lat - view.lat,
        elapsed: 0,
      }
    }
    sync()
  }
  function select(i) {
    if (i === view.selected) move(home, -1, false)
    else move(cities[i], i, false)
  }
  function reset() {
    view.time = 0
    move(home, -1, !reduced.matches)
  }
  function pause() {
    transition = null
    playing = false
    sync()
  }
  toggle.onclick = () => {
    if (playing) pause()
    else if (automaticView && !transition) {
      playing = true
      sync()
    } else move(home, -1, true)
  }
  one('.globe-reset').onclick = reset
  cities.forEach(({ button }, i) => {
    button.onclick = () => select(i)
  })
  canvas.onkeydown = (e) => {
    const delta = { ArrowLeft: -10, ArrowRight: 10, ArrowUp: 10, ArrowDown: -10 }
    if (e.key === 'Home' || e.key === 'Escape') {
      e.preventDefault()
      reset()
    } else if (delta[e.key]) {
      e.preventDefault()
      view.selected = -1
      automaticView = false
      pause()
      view.lon = wrap(view.lon + delta[e.key])
      render()
    }
  }
  function hit(e) {
    const box = canvas.getBoundingClientRect()
    return cities.findIndex(
      ({ pin }) =>
        pin &&
        Math.hypot(
          e.clientX - box.left - ((pin.x + width / 2) * box.width) / width,
          e.clientY - box.top - ((pin.y + height / 2) * box.height) / height,
        ) < 22,
    )
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lon: view.lon,
      lat: view.lat,
      city: hit(e),
      moved: false,
    }
  }
  canvas.onpointermove = (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse') canvas.style.cursor = hit(e) >= 0 ? 'pointer' : ''
      return
    }
    if (drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5 || (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx))) return
      drag.moved = true
      view.selected = -1
      automaticView = false
      pause()
      canvas.style.cursor = 'grabbing'
    }
    view.lon = wrap(drag.lon - (dx * 215) / canvas.clientWidth)
    view.lat = clampLat(drag.lat + (dy * 175) / canvas.clientWidth)
    render()
  }
  function release(e) {
    if (drag?.id !== e.pointerId) return
    const tap = !drag.moved && e.type === 'pointerup' && drag.city >= 0
    const city = drag.city
    drag = null
    canvas.style.cursor = ''
    if (tap) select(city)
    else schedule()
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release
  reduced.addEventListener('change', () => {
    if (reduced.matches) pause()
  })
  document.addEventListener('visibilitychange', schedule)
  new IntersectionObserver((entries) => {
    // A jump to a section can queue both an exit and an entrance in one batch.
    visible = entries[entries.length - 1].isIntersecting
    schedule()
  }).observe(canvas)
  function resize() {
    const ratio = Math.min(2.5, window.devicePixelRatio || 1)
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    for (const city of cities) {
      city.labelY = (city.button.offsetTop / h - 0.5) * height
    }
    render()
  }
  one('.globe').hidden = false
  one('.journey-static').setAttribute('hidden', '')
  sync()
  new ResizeObserver(resize).observe(canvas)
  resize()
}
