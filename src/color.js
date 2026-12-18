/* Read the visitor's clock before first paint. No location or network lookup. */
;(() => {
  const root = document.documentElement
  const motion = matchMedia('(prefers-reduced-motion:reduce)')
  const key = 'sam:appearance-v1'
  // Local hours. The two halves need not be the same length.
  const dawn = 5
  const peak = 12
  const dusk = 20
  const duration = 5000
  const interval = 30000
  const studio = location.pathname.startsWith('/og/')
  // Center the ink fade on the change in contrast when colors are moving.
  const inkDuration = 2200
  root.style.setProperty('--ink-duration', inkDuration + 'ms')
  const toolbar = document.querySelector('meta[name="theme-color"]')
  const readMode = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))?.mode
      if (saved === 'blue' || saved === 'pearl') return saved
    } catch {}
    return 'auto'
  }
  let mode = readMode()
  let level, frame, destination
  const smooth = (t) => t * t * (3 - 2 * t)
  function daylight(now) {
    const hour = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600
    if (hour <= dawn || hour >= dusk) return 0
    // A sinusoidal curve on each side gives a level slope at dawn, noon and dusk.
    const progress = hour <= peak ? (hour - dawn) / (peak - dawn) : (dusk - hour) / (dusk - peak)
    return (1 + Math.sin(Math.PI * (progress - 0.5))) / 2
  }
  function shade(now) {
    if (studio || mode === 'blue') return 0
    return mode === 'pearl' ? 1 : daylight(now)
  }
  function mix(value, ahead = value) {
    level = value
    const palette = value >= 0.5 ? 'pearl' : 'blue'
    if (root.dataset.palette !== palette) root.dataset.palette = palette
    // A timed fade keeps midtones brief even on the real 24-hour clock.
    root.toggleAttribute('data-light-glass', value >= 0.4)
    root.toggleAttribute('data-dark-ink', ahead >= 0.5)
    root.toggleAttribute('data-glass-ink', ahead >= 0.4)
    root.style.setProperty('--day', value.toFixed(5))
    if (toolbar) {
      const rgb = [6 + 239 * value, 14 + 236 * value, 32 + 223 * value].map(Math.round)
      toolbar.content = 'rgb(' + rgb.join(', ') + ')'
    }
    document.dispatchEvent(new CustomEvent('palettechange', { detail: value }))
  }
  function paint(end, immediate = false) {
    const from = level
    if (end === destination && !immediate) return
    destination = end
    cancelAnimationFrame(frame)
    // A normal clock tick is less than half a percent. Avoid running an
    // animation loop all day. Ease only manual choices and large clock jumps.
    if (immediate || motion.matches || document.hidden || Math.abs(end - from) < 0.005) {
      if (from !== end) mix(end)
      return
    }
    const begin = performance.now()
    const length = duration * Math.abs(end - from)
    const at = (ms) => from + (end - from) * smooth(Math.min(1, Math.max(0, ms / length)))
    function tick(now) {
      const elapsed = now - begin
      mix(at(elapsed), at(elapsed + inkDuration / 2))
      if (elapsed < length) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  paint(shade(new Date()), true)
  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.querySelector('.palette')
    if (!picker) return
    const trigger = picker.querySelector('summary')
    const switches = picker.querySelectorAll('button')
    let timer
    function sync(immediate = false) {
      clearTimeout(timer)
      const now = new Date()
      const target = shade(now)
      const auto = mode === 'auto'
      paint(target, immediate)
      for (const btn of switches) btn.setAttribute('aria-pressed', String(mode === btn.dataset.mode))
      const label = auto ? 'automatic, follows local time' : mode === 'blue' ? 'deep blue' : 'pearl white'
      trigger.title = 'Color theme, ' + label
      trigger.setAttribute('aria-label', trigger.title)
      if (auto && !document.hidden) {
        // Resample wall time so sleep or a throttled timer cannot cause drift.
        timer = setTimeout(() => sync(), interval - (now.getTime() % interval))
      }
    }
    for (const btn of switches)
      btn.onclick = () => {
        mode = btn.dataset.mode
        try {
          localStorage.setItem(key, JSON.stringify({ mode }))
        } catch {}
        picker.open = false
        trigger.focus({ preventScroll: true })
        sync()
      }
    motion.addEventListener('change', () => sync(true))
    document.addEventListener('visibilitychange', () => sync(true))
    window.addEventListener('focus', () => sync())
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        mode = readMode()
        sync(true)
      }
    })
    window.addEventListener('storage', (e) => {
      if (e.key === key || e.key === null) {
        mode = readMode()
        sync()
      }
    })
    for (const event of ['focusin', 'click'])
      document.addEventListener(event, (e) => {
        if (!picker.contains(e.target)) picker.open = false
      })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && picker.open) {
        picker.open = false
        trigger.focus()
      }
    })
    sync()
  })
})()
