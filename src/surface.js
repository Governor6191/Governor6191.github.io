// Orthographic projection. The field evolves until a drag or point inspection begins.
const peaks = (x, y, t) =>
  1.14 * Math.exp(-((x - 0.23 - 0.07 * Math.sin(t)) ** 2 * 5 + (y + 0.14) ** 2 * 3.75)) +
  0.63 * Math.exp(-((x + 0.66) ** 2 * 7 + (y - 0.17 - 0.09 * Math.sin(t)) ** 2 * 5.3)) +
  0.44 * Math.exp(-((x - 0.82) ** 2 * 9 + (y - 0.67) ** 2 * 8)) -
  0.27 * Math.exp(-((x + 0.21) ** 2 * 13 + (y - 0.4) ** 2 * 7))
const fields = [
  { name: 'Gaussian landscape', fn: peaks },
  {
    name: 'Wave interference',
    fn: (x, y, t) =>
      0.4 + 0.3 * Math.sin(5 * x + t) * Math.cos(4 * y - t / 2) + 0.2 * Math.cos(5 * y + 2 * x + t / 2),
  },
  { name: 'Saddle surface', fn: (x, y, t) => 0.48 + 0.56 * (x * x - y * y) + 0.14 * Math.sin(t) * x * y },
]
export function initSurface(parent) {
  const canvas = parent.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const label = parent.querySelector('[data-label]'),
    play = parent.querySelector('[data-play]')
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  let index = 0,
    a = 0.42,
    tilt = 0.31,
    phase = 0.22,
    paused = reduced.matches,
    visible = true
  let start,
    frame,
    last = 0,
    dirty = true
  const w = 760,
    h = 530
  const steps = 160
  let slices = 78
  const xs = new Float64Array(steps + 1),
    ys = new Float64Array(steps + 1)
  const nextX = new Float64Array(steps + 1),
    nextY = new Float64Array(steps + 1)
  const points = [
    [-0.67, 0.17],
    [0.23, -0.14],
    [0.84, 0.66],
  ]
  const readout = parent.querySelector('output')
  const screen = []
  let inspect = -1,
    pinned = false,
    fill
  function resize() {
    const d = Math.min(2.5, devicePixelRatio || 1)
    canvas.width = Math.ceil(canvas.clientWidth * d)
    canvas.height = Math.ceil(canvas.clientHeight * d)
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    slices = canvas.clientWidth < 460 ? 54 : 86
    fill = ctx.createLinearGradient(0, 50, 0, 470)
    fill.addColorStop(0, '#3d74ff')
    fill.addColorStop(0.43, '#3aa8f1')
    fill.addColorStop(0.66, '#bce8ff')
    fill.addColorStop(1, '#eef6ff')
    dirty = true
    tick()
  }
  function draw() {
    ctx.clearRect(0, 0, w, h)
    const c = Math.cos(a),
      s = Math.sin(a),
      fn = fields[index].fn
    const px = (x, y) => 380 + 248 * (c * x - s * y)
    const py = (x, y, z = 0) => 332 + 248 * tilt * (s * x + c * y) - z * (index === 2 ? 195 : 224)
    const line = (x, y, u, v) => {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(u, v)
      ctx.stroke()
    }
    // Reference plane
    ctx.lineWidth = 0.85
    ctx.strokeStyle = '#bfd5ed'
    for (let i = -5; i <= 5; i++) {
      let f = i / 5
      line(px(-1, f), py(-1, f), px(1, f), py(1, f))
      line(px(f, -1), py(f, -1), px(f, 1), py(f, 1))
    }
    ctx.setLineDash([3, 5])
    ctx.strokeStyle = '#678ebf'
    line(px(-1, -1), py(-1, -1), px(-1, -1), py(-1, -1) - 168)
    ctx.setLineDash([])
    ctx.fillStyle = '#1d4176'
    ctx.textAlign = 'center'
    ctx.font = 'italic 20px Georgia,serif'
    ctx.fillText('z', px(-1, -1), py(-1, -1) - 181)
    ctx.fillText('x', px(1, -1), py(1, -1) + 23)
    ctx.fillText('y', px(-1, 1), py(-1, 1) + 23)
    // Draw the farthest ribbon first. Flip axes for the back half-turn.
    const swap = Math.abs(s) > Math.abs(c)
    const flip = (swap ? s : c) >= 0 ? 1 : -1
    const shear = (swap ? c : s) >= 0 ? 1 : -1
    for (let j = 0; j <= slices; j++) {
      const across = flip * ((2 * j) / slices - 1)
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const along = shear * ((2 * i) / steps - 1)
        const x = swap ? across : along,
          y = swap ? along : across
        const z = fn(x, y, phase)
        const X = (nextX[i] = px(x, y)),
          Y = (nextY[i] = py(x, y, z))
        if (i === 0) ctx.moveTo(X, Y)
        else ctx.lineTo(X, Y)
      }
      if (j > 0) {
        for (let i = steps; i >= 0; i--) ctx.lineTo(xs[i], ys[i])
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
      }
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const X = nextX[i],
          Y = nextY[i]
        if (i % 4 === 0 && j > 0) {
          ctx.moveTo(xs[i], ys[i])
          ctx.lineTo(X, Y)
        }
        xs[i] = X
        ys[i] = Y
      }
      ctx.strokeStyle = 'rgba(16,54,132,.62)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) ctx.lineTo(xs[i], ys[i])
      ctx.strokeStyle = '#153989'
      ctx.lineWidth = 1.48
      ctx.stroke()
    }
    // Each marker is pinned to the evaluated surface.
    readout.hidden = inspect < 0
    for (const [i, [x, y]] of points.entries()) {
      const z = fn(x, y, phase),
        X = px(x, y),
        Y = py(x, y, z)
      screen[i] = [X, Y]
      if (inspect === i) {
        readout.style.left = Math.max(26, Math.min(74, (100 * X) / w)) + '%'
        readout.style.top = (100 * Y) / h + '%'
        readout.classList.toggle('low', Y < 69)
        readout.textContent = `f(${x.toFixed(2)}, ${y.toFixed(2)}) = ${z.toFixed(3)}`
        ctx.beginPath()
        ctx.arc(X, Y, 13, 0, Math.PI * 2)
        ctx.lineWidth = 2
        ctx.strokeStyle = 'white'
        ctx.stroke()
      }
      ctx.fillStyle = '#ac4710'
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 2.3
      ctx.beginPath()
      ctx.arc(X, Y, 5.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }
  function tick(now = performance.now()) {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden) return
    if (!paused && !start && inspect < 0 && now - last > 40) {
      phase += Math.min(now - last, 75) * 0.00065
      last = now
      dirty = true
    }
    if (dirty) {
      draw()
      dirty = false
    }
    if (!paused && !start && inspect < 0) frame = requestAnimationFrame(tick)
  }
  function refresh() {
    label.textContent = fields[index].name
    play.dataset.paused = String(paused)
    play.setAttribute('aria-label', paused ? 'Play surface motion' : 'Pause surface motion')
    dirty = true
    tick()
  }
  parent.querySelectorAll('[data-step]').forEach(
    (el) =>
      (el.onclick = () => {
        index = (index + Number(el.dataset.step) + fields.length) % fields.length
        a = 0.42
        tilt = 0.31
        phase = 0.22
        probe(-1)
        refresh()
      }),
  )
  play.onclick = () => {
    paused = !paused
    probe(-1)
    refresh()
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      paused = true
      refresh()
    }
  })
  function probe(i, lock = false) {
    pinned = lock && i >= 0
    if (inspect === i) return
    inspect = i
    dirty = true
    tick()
  }
  function nearest(e) {
    const box = canvas.getBoundingClientRect()
    return screen.findIndex(
      ([x, y]) =>
        Math.hypot((x * box.width) / w + box.left - e.clientX, (y * box.height) / h + box.top - e.clientY) <
        18,
    )
  }
  canvas.onpointerleave = () => {
    if (!pinned) probe(-1)
  }
  canvas.onblur = () => probe(-1)
  canvas.onpointerup = (e) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) {
      const i = nearest(e)
      probe(i === inspect && pinned ? -1 : i, true)
    }
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    start = { x: e.clientX, y: e.clientY, a, tilt }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return
    if (!start) {
      const i = nearest(e)
      canvas.style.cursor = i < 0 ? 'grab' : 'pointer'
      if (!pinned && e.pointerType === 'mouse') probe(i)
      return
    }
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) probe(-1)
    a = start.a + ((e.clientX - start.x) * 4) / canvas.clientWidth
    tilt = Math.max(0.2, Math.min(0.44, start.tilt + (e.clientY - start.y) * 0.001))
    dirty = true
    tick()
  }
  canvas.onlostpointercapture = () => {
    start = null
    tick()
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      probe((inspect + 1) % 3, true)
      return
    }
    if (e.key === 'Escape') {
      if (inspect >= 0) e.preventDefault()
      probe(-1)
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Home') {
      a = 0.42
      tilt = 0.31
      probe(-1)
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') a += e.key === 'ArrowLeft' ? -0.1 : 0.1
    else if (e.key !== 'Home')
      tilt = Math.max(0.2, Math.min(0.44, tilt + (e.key === 'ArrowDown' ? 0.03 : -0.03)))
    dirty = true
    tick()
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    tick()
  }).observe(canvas)
  document.addEventListener('visibilitychange', () => tick())
  refresh()
}
