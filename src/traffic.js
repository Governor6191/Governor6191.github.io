// A Riemann problem for the concave Greenshields flux with left density < right density.
// Along a trajectory, time of crossing and vehicle spacing conserve flux in the wave frame.
export function traffic(el) {
  const one = (s) => el.querySelector(s)
  const upstream = one('#upstream'),
    downstream = one('#downstream'),
    clock = one('#seconds')
  const speed = +el.dataset.free,
    capacity = +el.dataset.jam
  const button = one('[data-run]'),
    result = one('[data-wave]'),
    road = one('svg')
  let playing = false,
    raf,
    t0,
    seconds = 0
  function render() {
    const l = +upstream.value,
      r = +downstream.value,
      t = (playing ? seconds : +clock.value) / 3600
    const vl = speed * (1 - l / capacity),
      vr = speed * (1 - r / capacity)
    const w = speed * (1 - (r + l) / capacity)
    const x = 0.5 + w * t
    for (const input of [upstream, downstream, clock])
      input.nextElementSibling.value = input.value + (input === clock ? ' s' : '')
    result.textContent =
      Math.abs(w) < 0.05
        ? 'Stationary'
        : Math.abs(w).toFixed(1) + ' mph ' + (w < 0 ? 'upstream' : 'downstream')
    let cars = ''
    for (let i = -170; i < 170; i++) {
      const d = i + (vl - w) * l * t
      const pos = x + d / (d < 0 ? l : r)
      if (pos >= 0 && pos <= 1)
        cars += `<rect x="${(pos * 920 - 1.85).toFixed(2)}" y="68" rx="1" width="3.7" height="11" fill="${d < 0 ? '#b3d1ff' : '#ffb58a'}"/>`
    }
    road.innerHTML = `<rect x="0" y="37" width="920" height="70" rx="8" fill="#172749"/>
    <path stroke="#59749b" stroke-width="2" stroke-dasharray="9 8" d="M0 50H920 M0 94H920"/>
    ${cars}<path stroke="#ee7232" stroke-width="3" d="M${x * 920} 16v115"/>
    <circle cx="${x * 920}" cy="16" r="6" fill="#ee7232"/>`
    road.setAttribute(
      'aria-label',
      `At ${clock.value} seconds the boundary is ${(x * 100).toFixed(1)} percent along the one-mile road.`,
    )
  }
  function pause() {
    cancelAnimationFrame(raf)
    playing = false
    button.textContent = 'Play'
  }
  function tick(now) {
    if (!playing) return
    seconds = Math.min(60, Math.max(0, (now - t0) / 160))
    clock.value = Math.floor(seconds)
    render()
    if (+clock.value >= 60) pause()
    else raf = requestAnimationFrame(tick)
  }
  button.onclick = () => {
    if (playing) return pause()
    playing = true
    button.textContent = 'Pause'
    t0 = performance.now() - (+clock.value === 60 ? 0 : +clock.value * 160)
    raf = requestAnimationFrame(tick)
  }
  for (const input of [upstream, downstream, clock])
    input.oninput = () => {
      pause()
      render()
    }
  one('[data-reset]').onclick = () => {
    pause()
    for (const v of [upstream, downstream, clock]) v.value = v.defaultValue
    render()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  render()
}
