// Each renderer takes a fraction of a cycle, so users can play or scrub the
// same illustration. The static SVG remains useful without JavaScript.
const tau = 2 * Math.PI
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const attr = (el, key, value) => el.setAttribute(key, value)
const transform = (el, value) => attr(el, 'transform', value)

function drive(svg) {
  const route = svg.querySelector('.trail')
  const van = svg.querySelector('.ambulance')
  const lights = van.querySelectorAll('.beacon')
  const arrival = svg.querySelector('.arrival')
  const length = route.getTotalLength()
  // Leave room for the front of the cab beside the hospital.
  const stop = length - 62
  const point = (d) => route.getPointAtLength(Math.max(0, d))
  return (t) => {
    const u = t > 0.96 ? 0 : clamp((t - 0.025) / 0.79)
    const distance = stop * (0.64 * u + 0.36 * smooth(u))
    const pos = point(distance),
      before = point(distance - 6),
      after = point(distance + 6)
    const heading = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI
    transform(van, `translate(${pos.x} ${pos.y}) rotate(${heading})`)
    const fade = 1 - smooth((t - 0.91) / 0.05) + smooth((t - 0.96) / 0.04)
    attr(van, 'opacity', fade)
    attr(route, 'stroke-dashoffset', 1 - distance / length)
    attr(route, 'opacity', fade)
    const pulse = Math.sin(tau * 9 * t)
    attr(lights[0], 'opacity', 0.58 + 0.42 * pulse)
    attr(lights[1], 'opacity', 0.58 - 0.42 * pulse)
    const ring = clamp((t - 0.8) / 0.16)
    attr(arrival, 'r', 29 + 20 * ring)
    attr(arrival, 'opacity', Math.sin(ring * Math.PI))
  }
}

function traffic(svg) {
  const rows = svg.querySelectorAll('.vehicles')
  return (t) =>
    rows.forEach((row, i) => {
      // The amber queue moves left. Cars keep moving right but get closer
      // together after crossing the boundary. Spacing matches the SVG paths.
      const y = (90 + 155 * i + 310 * (1 - t)) % 310
      transform(row, `translate(${95 + y} ${y})`)
      attr(row.children[0], 'stroke-dashoffset', -1.8 * (y % 16))
      attr(row.children[1], 'stroke-dashoffset', 1.15 * (y % 16))
    })
}

function project(svg) {
  const basis = svg.querySelector('.basis'),
    guides = svg.querySelector('.guides')
  const pairs = Array.from(svg.querySelectorAll('.point-cloud g'), (el) => [
    el,
    el.transform.baseVal.getItem(0).matrix.f,
  ])
  return (t) => {
    const turn = smooth(t / 0.15) - smooth((t - 0.2) / 0.24)
    const projection = smooth((t - 0.47) / 0.19) - smooth((t - 0.74) / 0.22)
    transform(basis, `rotate(${25 * turn})`)
    attr(guides, 'opacity', 0.85 * projection)
    attr(basis, 'opacity', 1 - 0.79 * projection)
    for (const [pair, y] of pairs) transform(pair, `translate(0 ${y * (1 - projection)})`)
  }
}

function samples(svg) {
  const paths = Array.from(svg.querySelectorAll('.spoke'), (path) => ({
    path,
    length: path.getTotalLength(),
    marker: path.nextElementSibling,
  }))
  return (t) =>
    paths.forEach(({ path, length, marker }, i) => {
      const stage = clamp(((t + (i * 5) / paths.length) % 1) * 3)
      const p = path.getPointAtLength((1 - stage) * length)
      transform(marker, `translate(${p.x} ${p.y})`)
      attr(marker, 'opacity', clamp(Math.sin(stage * Math.PI) * 3))
    })
}

function scan(svg) {
  const mask = svg.querySelector('clipPath rect'),
    line = svg.querySelector('.scan')
  const { x, width } = svg.viewBox.baseVal
  return (t) => {
    const edge = 0.5 + 0.55 * Math.cos(t * tau)
    attr(mask, 'width', width * clamp(edge))
    transform(line, `translate(${x + width * edge} 0)`)
  }
}

function curves(svg) {
  const rings = svg.querySelectorAll('ellipse')
  return (t) =>
    rings.forEach((ring, i) => {
      const angle = (i * 180) / rings.length
      transform(ring, `rotate(${angle + 11 * Math.sin(t * tau + (angle * Math.PI) / 45)} 250 155)`)
    })
}

function layers(svg) {
  const rows = Array.from(svg.children)
  return (t) =>
    rows.forEach((row, i) => {
      const wave = Math.cos(tau * (t - i / rows.length))
      attr(row, 'opacity', 0.72 + 0.28 * wave)
    })
}

function treasury(svg) {
  const path = svg.querySelector('#tb-observed')
  const cursor = svg.querySelector('.tb-cursor')
  const point = svg.querySelector('.tb-focus')
  const fits = [svg.querySelector('.fit-0'),svg.querySelector('.fit-1')]
  const length = path.getTotalLength()
  return time => {
    const position = path.getPointAtLength(length * (0.5 - 0.5 * Math.cos(tau * time)))
    transform(cursor, 'translate(' + position.x + ')')
    transform(point, 'translate(0 ' + position.y + ')')
    const alternate = smooth((time-.43)/.07) - smooth((time-.93)/.07)
    attr(fits[0], 'opacity', Math.max(0, 1 - alternate * 2))
    attr(fits[1], 'opacity', Math.max(0, alternate * 2 - 1))
  }
}

const scenes = {
  'treasury-pca': [9, treasury],
  aco: [9.5, drive],
  lwr: [6, traffic],
  pca: [9, project],
  'sample-referrals': [6, samples],
  'sar-flood': [8, scan],
  'tmc-math-hub': [10, curves],
  'brain-tumor-uncertainty': [7, scan],
  'skin-lesion-uncertainty': [5, layers],
  'sar-flood-aws': [4, layers],
}

export function initCovers() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const active = new Set()
  let frame, previous
  function tick(now) {
    frame = null
    if (document.hidden || !active.size) return
    const dt = Math.min((now - previous) / 1000, 0.06)
    previous = now
    for (const advance of active) advance(dt)
    frame = requestAnimationFrame(tick)
  }
  function wake() {
    if (frame || !active.size || document.hidden) return
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', wake)
  const visibility = new Map()
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) visibility.get(entry.target)(entry.isIntersecting)
  })

  for (const cover of document.querySelectorAll('[data-illustration]')) {
    const scene = scenes[cover.dataset.illustration]
    if (!scene) continue
    const [seconds, setup] = scene
    const render = setup(cover.querySelector('svg'))
    const link = cover.closest('a')
    const title = link.querySelector('h3').textContent
    const toggle = document.createElement('button')
    toggle.className = 'cover-motion'
    toggle.type = 'button'
    link.after(toggle)
    let visible = false,
      paused = reduced.matches,
      time = 0,
      drag,
      skipClick = false
    function advance(dt) {
      time = (time + dt / seconds) % 1
      render(time)
    }
    function sync() {
      if (visible && !paused && !drag) active.add(advance)
      else active.delete(advance)
      wake()
      toggle.dataset.still = String(paused)
      toggle.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' animation for ' + title)
      toggle.title = (paused ? 'Play' : 'Pause') + ' animation · Drag the image or use ← and → to seek'
    }
    visibility.set(cover, (shown) => {
      visible = shown
      sync()
    })
    observer.observe(cover)
    reduced.addEventListener('change', () => {
      paused = reduced.matches
      sync()
    })
    toggle.onclick = () => {
      paused = !paused
      sync()
    }
    toggle.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return
      e.preventDefault()
      paused = true
      time = e.key === 'Home' ? 0 : clamp(time + (e.key === 'ArrowRight' ? 0.05 : -0.05))
      render(time)
      sync()
    }
    // A tap opens the original link. Only a horizontal drag across the
    // illustration takes over, leaving vertical page scrolling native.
    link.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return
      skipClick = false
      const bounds = cover.getBoundingClientRect()
      if (
        e.clientY < bounds.top ||
        e.clientY > bounds.bottom ||
        e.clientX < bounds.left ||
        e.clientX > bounds.right
      )
        return
      drag = { x: e.clientX, y: e.clientY, width: bounds.width, time, id: e.pointerId }
      link.setPointerCapture(e.pointerId)
      sync()
    })
    link.addEventListener('dragstart', (e) => {
      if (drag) e.preventDefault()
    })
    link.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId) return
      const dx = e.clientX - drag.x
      if (!skipClick) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return
        skipClick = true
      }
      time = clamp(drag.time + dx / drag.width)
      render(time)
    })
    function release(e) {
      if (drag?.id !== e.pointerId) return
      drag = null
      sync()
    }
    link.addEventListener('pointerup', release)
    link.addEventListener('pointercancel', release)
    link.addEventListener('lostpointercapture', release)
    link.addEventListener(
      'touchend',
      (e) => {
        // A completed seek should not turn into a fling or a link activation.
        if (skipClick && e.cancelable) e.preventDefault()
      },
      { passive: false },
    )
    link.addEventListener('click', (e) => {
      if (skipClick && e.detail) e.preventDefault()
      skipClick = false
    })
    sync()
  }
}
