import { models, tenors, worst, dateLabel, spread, bp } from './model.js'
import { notes, chart, spreadStats, focusLabel, tableRows } from './chart.js'

const root = document.querySelector('.yield-lab')
const find = (selector) => root.querySelector(selector)
const plot = find('.yield-chart')
const slider = find('#yield-day')
const time = find('time')
const buttons = root.querySelectorAll('[data-model]')
const steps = root.querySelectorAll('[data-step]')
const state = find('[role="status"]')
const readout = find('.yield-readout')
const source = new URL('../content/treasury.json', import.meta.url)

async function init() {
  const response = await fetch(source)
  if (!response.ok) throw Error('Missing daily data')
  const { days } = await response.json()
  const initial = worst(days, 'pca3')
  const params = new URLSearchParams(location.search)
  const requested = days.findIndex((d) => d.date === params.get('date'))
  let index = requested < 0 ? initial : requested
  let id = Object.hasOwn(models, params.get('model')) ? params.get('model') : 'pca3'
  let tenor = tenors.indexOf(Number(params.get('years')))
  if (tenor < 0) tenor = 3
  let compact = plot.clientWidth < 460
  let columns = []
  const copy = find('.copy-view')
  const fallback = find('.view-url')
  let confirmation
  copy.onclick = async () => {
    const url = new URL(location.pathname, location.origin)
    url.search = new URLSearchParams({ date: days[index].date, model: id, years: tenors[tenor] })
    url.hash = 'compare'
    try {
      await navigator.clipboard.writeText(url.href)
      copy.querySelector('span').textContent = 'Link copied'
      state.textContent = 'Link copied'
      clearTimeout(confirmation)
      confirmation = setTimeout(() => (copy.querySelector('span').textContent = 'Copy view link'), 2000)
    } catch {
      fallback.hidden = false
      fallback.value = url.href
      fallback.select()
      state.textContent = 'View link selected. Copy the selected text.'
    }
  }

  function inspect(i) {
    tenor = i
    fallback.hidden = true
    copy.querySelector('span').textContent = 'Copy view link'
    find('.inspect-band').setAttribute('x', columns[i] - 14)
    readout.innerHTML = focusLabel(days[index], id, i)
    plot.setAttribute('aria-valuenow', i + 1)
    plot.setAttribute('aria-valuetext', readout.innerText.replaceAll('\n', ' ') + ' basis points')
  }
  function draw() {
    plot.innerHTML = chart(days[index], id, compact)
    columns = Array.from(plot.querySelectorAll('.measured'), (dot) => Number(dot.getAttribute('cx')))
    inspect(tenor)
  }
  function show() {
    const day = days[index]
    time.dateTime = day.date
    time.textContent = dateLabel(day.date)
    slider.value = index
    slider.setAttribute('aria-valuetext', time.textContent)
    find('.date-count').textContent = time.textContent
    steps.forEach((b) => {
      b.disabled = index + Number(b.dataset.step) < 0 || index + Number(b.dataset.step) >= days.length
    })
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.model === id))
    find('.model-note').textContent =
      id === 'pca3' && spread(day.observed) * spread(day[id]) < 0
        ? 'Three factors prioritize the full curve. On this day they reverse the direction of the spread.'
        : notes[id]
    find('.yield-stat').innerHTML = spreadStats(day, id)
    find('.day-table tbody').innerHTML = tableRows(day, id)
    draw()
    state.textContent = `${time.textContent}. ${models[id]}. Observed spread change ${bp(spread(day.observed))} basis points. Rebuilt ${bp(spread(day[id]))} basis points.`
  }

  for (const el of root.querySelectorAll('[hidden]:not(.view-url)')) el.hidden = false
  plot.tabIndex = 0
  plot.setAttribute('role', 'slider')
  plot.setAttribute('aria-label', 'Inspect maturity in years. Use left and right arrow keys.')
  plot.setAttribute('aria-valuemin', '1')
  plot.setAttribute('aria-valuemax', tenors.length)
  show()
  for (const b of buttons)
    b.onclick = () => {
      id = b.dataset.model
      show()
    }
  for (const b of steps)
    b.onclick = () => {
      index += Number(b.dataset.step)
      show()
    }
  slider.oninput = () => {
    index = Number(slider.value)
    show()
  }
  find('.return-worst').onclick = () => {
    index = initial
    id = 'pca3'
    tenor = 3
    show()
  }
  function point(e) {
    const svg = find('.yield-chart svg')
    const bounds = svg.getBoundingClientRect()
    const x = ((e.clientX - bounds.x) * svg.viewBox.baseVal.width) / bounds.width
    const i = columns.reduce((a, v, i) => (Math.abs(x - v) < Math.abs(x - columns[a]) ? i : a), 0)
    if (i !== tenor) inspect(i)
  }
  plot.onpointermove = plot.onpointerdown = point
  plot.onkeydown = (e) => {
    const next = {
      ArrowLeft: tenor - 1,
      ArrowRight: tenor + 1,
      ArrowUp: tenor + 1,
      ArrowDown: tenor - 1,
      Home: 0,
      End: tenors.length - 1,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    inspect(Math.max(0, Math.min(tenors.length - 1, next)))
  }
  new ResizeObserver(() => {
    if (compact !== plot.clientWidth < 460) {
      compact = !compact
      draw()
    }
  }).observe(plot)
}
init().catch(() => {
  state.className = 'model-note'
  state.textContent =
    'The daily explorer could not load. The November 23 example and full-period results are still available.'
})
