export function initField() {
  const q = (s) => document.querySelector(s)
  const canvas = q('.field'),
    main = canvas.getContext('2d'),
    scene = canvas.parentElement
  let ctx = main
  // Fade from luminous to darker lines as the blue sky becomes very pale.
  // Only the range between these points requires rendering two versions.
  const lineWeight = (value) => {
    const t = Math.min(1, Math.max(0, (value - 0.42) / 0.38))
    return t * t * (3 - 2 * t)
  }
  let weight = lineWeight(Number(document.documentElement.style.getPropertyValue('--day')))
  let buffer
  const { sin, cos, PI } = Math,
    tau = 2 * PI
  const slider = scene.querySelector('input') || { value: 40 },
    play = scene.querySelector('.wave-play')
  const attractor = scene.classList.contains('attractor')
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  let w,
    h,
    x,
    y,
    s,
    mobile,
    time = 0,
    visible = true,
    last = 0,
    raf,
    paused = reduced.matches || !play
  function resize() {
    const box = scene.getBoundingClientRect(),
      target = attractor ? box : q('.portrait').getBoundingClientRect()
    w = box.width
    h = box.height
    mobile = w <= 760
    x = target.left - box.left + target.width / 2
    y = target.top - box.top + target.height / 2
    s = target.width
    const ratio = Math.min(1.8, devicePixelRatio)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    draw()
  }
  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function stroke(c, l = 1) {
    ctx.strokeStyle = c
    ctx.lineWidth = l
    ctx.stroke()
  }
  function cobalt(light) {
    const t = time * 0.6
    ctx.globalCompositeOperation = light ? 'source-over' : 'lighter'
    const start = mobile ? 0 : w * 0.22,
      span = w - start
    glow(x + s * 0.49, y + s * 0.06, s * 0.63, light ? '#538aff4a' : '#1069ee99')
    glow(x - s * 0.55, y + s * 0.29, s * 0.45, light ? '#4073e642' : '#0049f6a0')
    const grad = ctx.createLinearGradient(start, 0, w, 0)
    grad.addColorStop(0, mobile ? '#136effaa' : '#2345ff00')
    grad.addColorStop(0.2, '#223bff77')
    grad.addColorStop(0.43, light ? '#2372d7ad' : '#44cbffdd')
    grad.addColorStop(0.75, '#4049ff99')
    grad.addColorStop(1, light ? '#1573cfd4' : '#2bdafecc')
    for (let k = 0; k < 2; k++) {
      const count = mobile ? 72 : 114
      const calc = (u, v) => {
        let d = u - 0.48
        return (
          y +
          s *
            (0.29 -
              0.86 * d +
              0.235 * sin(d * (7 + slider.value * 0.07) + t * 0.62 + k * 2.4 + v * 2.25) +
              0.32 * v * cos(d * 5 - t * 0.45 + 1.6 * k) +
              0.11 * cos(d * 7 + v * 3 + 0.55 * t) +
              0.14 * k)
        )
      }
      for (let j = 0; j <= count; j++) {
        const v = j / count - 0.5
        ctx.beginPath()
        for (let i = 0; i <= 155; i++) {
          const u = i / 155
          ctx.lineTo(start + span * u, calc(u, v))
        }
        ctx.globalAlpha = (k ? 0.28 : 0.47) * (0.38 + 0.62 * cos(5 * v + t * 0.42) ** 2)
        stroke(grad, j % 12 === 0 ? 1.35 : 0.7)
        if (j % 7 === 0) {
          const u = (0.1 + ((j * 23) % 37) / 37 + t * 0.022) % 1
          const a = start + span * u,
            b = calc(u, v)
          ctx.globalAlpha = mobile || u > 0.2 ? 0.9 : 0.2
          glow(a, b, 9, '#52c7ff9a')
          ctx.beginPath()
          ctx.arc(a, b, 1.6, 0, tau)
          ctx.fillStyle = '#fbffff'
          ctx.fill()
        }
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  // Deterministic fourth-order integration of the Lorenz system.
  function orbit() {
    const f = ([x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - (8 * z) / 3]
    const add = (a, v, k) => a.map((e, i) => e + v[i] * k)
    let p = [0.1, 0, 0],
      out = []
    const dt = 0.006
    for (let i = 0; i < 12400; i++) {
      const a = f(p),
        b = f(add(p, a, 0.5 * dt)),
        c = f(add(p, b, 0.5 * dt)),
        d = f(add(p, c, dt))
      p = p.map((v, i) => v + (dt * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) / 6)
      if (i > 350) out.push(p)
    }
    return out
  }
  const path = attractor ? orbit() : []
  function lorenz(light) {
    const t = time * 0.32
    const angle = 0.36 + 0.27 * sin(t) + (+slider.value - 50) * 0.054
    const ca = cos(angle),
      sa = sin(angle)
    const u = Math.min(s * 0.019, (h - 56) * 0.019)
    const cx = x,
      cy = y - (mobile ? 36 : 27)
    const point = ([a, b, c]) => [
      cx + u * (a * ca + b * sa + 0.21 * (c - 25)),
      cy - u * ((c - 25) * 0.91 + 0.18 * (b * ca - a * sa) - 0.15 * a),
    ]
    ctx.globalCompositeOperation = light ? 'source-over' : 'lighter'
    glow(cx - u * 10, cy + u * 2, u * 18, '#186eab4a')
    glow(cx + u * 13, cy - u * 2, u * 16, '#007dff2b')
    const g = ctx.createLinearGradient(cx - u * 24, cy + u * 4, cx + u * 21, cy - u * 7)
    ;(light
      ? ['#093694', '#244abc', '#3387cd', '#1768c8', '#052dac']
      : ['#365efa', '#487ffa', '#48b8fe', '#6cdedd', '#c8fcff']
    ).forEach((v, i) => g.addColorStop(i / 4, v))
    ctx.beginPath()
    for (const p of path) ctx.lineTo(...point(p))
    ctx.globalAlpha = 0.085
    stroke(g, Math.max(1.5, u * 0.25))
    ctx.globalAlpha = 0.47
    stroke(g, 0.75)
    ctx.globalAlpha = 1
    for (let i = 0; i < 50; i++) {
      const j = Math.floor((i * 443 + t * 298) % (path.length - 1))
      const [a, b] = point(path[j])
      glow(a, b, i % 3 ? 5 : 14, '#66d8ff55')
      ctx.fillStyle = light ? '#124cea' : '#c8ffff'
      ctx.beginPath()
      ctx.arc(a, b, i % 3 ? 1 : 1.8, 0, tau)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  // Mix two renderings at the same simulation time. Both use the same
  // geometry, so there is no duplicate trail or frozen page during a blend.
  function draw() {
    const render = attractor ? lorenz : cobalt
    main.clearRect(0, 0, w, h)
    if (weight === 0 || weight === 1) {
      buffer = null
      render(weight === 1)
      return
    }
    if (!buffer || buffer.width !== canvas.width || buffer.height !== canvas.height) {
      buffer = document.createElement('canvas')
      buffer.width = canvas.width
      buffer.height = canvas.height
    }
    ctx = buffer.getContext('2d')
    ctx.setTransform(main.getTransform())
    main.save()
    main.globalCompositeOperation = 'lighter'
    for (const light of [false, true]) {
      ctx.clearRect(0, 0, w, h)
      render(light)
      main.globalAlpha = light ? weight : 1 - weight
      main.drawImage(buffer, 0, 0, w, h)
    }
    main.restore()
    ctx = main
  }
  function frame(now) {
    if (paused || !visible || document.hidden || q('dialog[open]')) return
    if (now - last > 42) {
      time += Math.min(65, now - last) * 0.001
      last = now
      draw()
    }
    raf = requestAnimationFrame(frame)
  }
  function sync() {
    cancelAnimationFrame(raf)
    play?.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + (attractor ? 'attractor' : 'waves'))
    if (play) raf = requestAnimationFrame(frame)
  }
  if (play) {
    const slide = () => {
      slider.style.setProperty('--v', slider.value + '%')
      draw()
    }
    slider.oninput = slide
    slider.style.setProperty('--v', slider.value + '%')
    play.onclick = () => {
      paused = !paused
      sync()
    }
    reduced.addEventListener('change', () => {
      paused = reduced.matches
      sync()
    })
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('palettechange', (e) => {
      const previous = weight
      weight = lineWeight(e.detail)
      if (visible && paused && previous !== weight) draw()
    })
    document.querySelectorAll('dialog').forEach((dialog) => dialog.addEventListener('close', sync))
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && paused) draw()
      sync()
    }).observe(scene)
  }
  new ResizeObserver(resize).observe(scene)
  document.fonts.ready.then(resize)
  resize()
  sync()
  const lab = document.querySelector('#lab')
  if (!lab) return
  const plot = lab.querySelector('.plot')
  const open = document.querySelector('.open-lab')
  const note = lab.querySelector('[data-explain]')
  const notes = {
    'Gaussian landscape':
      'Each peak is a Gaussian function. Watch how their heights combine where they overlap.',
    'Wave interference':
      'Two waves meet. Where their signs agree, they reinforce each other. Where their signs differ, they cancel in part.',
    'Saddle surface':
      'Follow one axis through the center and the surface rises. Follow the other and it falls. The center stays a saddle point.',
  }
  const update = () => {
    note.textContent = notes[plot.querySelector('[data-label]').textContent]
  }
  new MutationObserver(update).observe(plot.querySelector('[data-label]'), { childList: true })
  let initialized = false
  open.onclick = async () => {
    lab.showModal()
    if (!initialized) {
      initialized = true
      const { initSurface } = await import('./surface.js')
      initSurface(plot)
      update()
    }
  }
  lab.querySelector('.close-lab').onclick = () => lab.close()
  lab.onclick = (e) => {
    if (e.target === lab) {
      const rect = lab.getBoundingClientRect()
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
        lab.close()
    }
  }
  lab.onclose = () => open.focus({ preventScroll: true })
}
