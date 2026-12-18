import { scenes } from './scenes.js'
import { mountChart } from './chart.js'

const arrow =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>'
const layers = ['compare', 'radar', 'reference', 'prediction', 'agreement']
const title = (key) => key[0].toUpperCase() + key.slice(1)
const slug = (scene) => scene.name.toLowerCase().replaceAll(' ', '-')

function panel(scene, layer) {
  const [width, height] = scene.size
  return `<svg aria-hidden="true" viewBox="${scene.layers[layer].join(' ')}" preserveAspectRatio="xMidYMid meet">
    <image href="${scene.image}" width="${width}" height="${height}"/>
  </svg>`
}

function mountFlood(root) {
  root.innerHTML = `
    <div class="ex-window ex-flood">
      <div class="ex-stage">
        <div class="ex-heading">
          <div class="ex-place">
            <span class="ex-meta ex-counter"></span>
            <h3></h3>
          </div>
          <div class="ex-arrows">
            <button type="button" aria-label="Previous scene">${arrow}</button>
            <button type="button" aria-label="Next scene">${arrow}</button>
          </div>
        </div>
        <div class="ex-plane">
          <div class="ex-map" role="img">
            <div class="ex-back"></div>
            <div class="ex-front"></div>
          </div>
          <div class="ex-control">
            <div class="ex-handle" aria-hidden="true"><span>${arrow}${arrow}</span></div>
            <input type="range" min="0" max="100" step="1" value="50" aria-label="Reveal the reference layer">
          </div>
        </div>
        <div class="ex-key ex-compact-key" aria-hidden="true"></div>
        <div class="ex-modes" role="group" aria-label="View layers">
          ${layers.map((layer) => `<button type="button" data-layer="${layer}">${title(layer)}</button>`).join('')}
        </div>
      </div>
      <div class="ex-side">
        <div class="ex-side-head">
          <span class="ex-meta">Scenes</span>
          <a class="ex-source" target="_blank" rel="noopener" href="https://github.com/Governor6191/sar-flood-extent#results">Study data ↗</a>
        </div>
        <div class="ex-thumbs" role="group" aria-label="Choose a scene">
          ${scenes
            .map(
              (scene, i) => `<button type="button" data-scene="${i}" aria-label="Show ${scene.name}">
            <span>${panel(scene, 'radar')}</span>${scene.name}
          </button>`,
            )
            .join('')}
          <button type="button" class="ex-copy" aria-label="Copy link to this scene and layer">
            <span><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7">
              <path d="M9 15l6-6M8 11l-2 2a4 4 0 0 0 5 6l3-3M16 13l2-2a4 4 0 1 0-5-6l-3 3"/>
            </svg></span><b aria-live="polite">Copy link</b>
          </button>
        </div>
        <input class="ex-fallback" type="text" readonly hidden aria-label="Scene link to copy">
        <div class="ex-readout" aria-live="polite" aria-atomic="true">
          <div class="ex-meta ex-context"></div>
          <div class="ex-key"></div>
          <p class="ex-note"></p>
          <div class="ex-scope ex-meta"></div>
          <dl class="ex-values">
            <div><dt>IoU</dt><dd></dd></div>
            <div><dt>F1</dt><dd></dd></div>
          </dl>
        </div>
        <p class="ex-guidance">IoU measures how much the two water masks overlap. F1 balances precision and recall. Both scores range from 0 to 1.</p>
      </div>
    </div>
    <details class="ex-local" id="sample">
      <summary>Analyze a radar crop<span class="ex-meta">Local GeoTIFF tool</span></summary>
      <div class="ex-tool"><p role="status">Loading the analysis tool…</p></div>
    </details>`

  const query = new URLSearchParams(location.search)
  let index = Math.max(
    0,
    scenes.findIndex((s) => slug(s) === query.get('scene')),
  )
  let layer = Object.hasOwn(scenes[index].layers, query.get('layer')) ? query.get('layer') : 'compare'
  const one = (selector) => root.querySelector(selector)
  const control = one('.ex-control')
  const slider = one('input[type="range"]')
  if (/^(\d{1,2}|100)$/.test(query.get('split'))) slider.value = query.get('split')
  const map = one('.ex-map')
  const plane = one('.ex-plane')
  const keys = {
    radar: '<span>Sentinel-1 · VV radar</span>',
    reference: '<span class="ex-ref">Reference</span>',
    prediction: '<span class="ex-pred">Prediction</span>',
    agreement:
      '<span class="ex-both">Both</span><span class="ex-ref">Reference only</span><span class="ex-pred">Model only</span>',
  }

  function split() {
    const val = slider.valueAsNumber
    plane.style.setProperty('--split', val + '%')
    slider.setAttribute('aria-valuetext', `${val}% reference, ${100 - val}% prediction`)
    if (!one('.ex-fallback').hidden) one('.ex-fallback').hidden = true
    if (one('.ex-copy b').textContent !== 'Copy link') one('.ex-copy b').textContent = 'Copy link'
  }

  function render() {
    const s = scenes[index]
    const houston = !!s.layers.agreement
    const compare = layer === 'compare'
    const [, , w, h] = s.layers.radar
    one('.ex-counter').textContent = `0${index + 1} / 0${scenes.length}`
    one('.ex-place h3').textContent = s.name
    plane.style.aspectRatio = `${w} / ${h}`
    one('.ex-back').innerHTML = panel(s, compare ? 'prediction' : layer)
    one('.ex-front').innerHTML = compare ? panel(s, 'reference') : ''
    control.hidden = !compare
    const note =
      layer === 'agreement'
        ? 'The large water body on the right drops out. Green marks flood pixels shared by both maps. In the west, much of the Copernicus flood area remains blue because the model missed it.'
        : s.note
    map.setAttribute(
      'aria-label',
      `${s.name}, ${compare ? 'reference on the left and model prediction on the right' : layer}. ${note}`,
    )
    one('.ex-context').textContent = houston ? 'Hurricane Harvey · August 2017' : 'Sen1Floods11 · ' + s.name
    for (const key of root.querySelectorAll('.ex-key')) {
      key.innerHTML = compare ? keys.reference + keys.prediction : keys[layer]
    }
    one('.ex-note').textContent = (compare ? 'Drag the divider or use the arrow keys. ' : '') + note
    one('.ex-scope').textContent = houston
      ? 'Houston · flood only'
      : s.name.replace(/ 0\d$/, '') + ' · regional test scores'
    one('.ex-source').hash = houston ? 'real-disaster-validation' : 'results'
    const [iou, f1] = root.querySelectorAll('.ex-values dd')
    iou.textContent = s.iou.toFixed(2)
    f1.textContent = s.f1.toFixed(2)

    for (const button of root.querySelectorAll('[data-layer]')) {
      button.hidden = !houston && button.dataset.layer === 'agreement'
      button.setAttribute('aria-pressed', button.dataset.layer === layer)
    }
    for (const button of root.querySelectorAll('[data-scene]')) {
      button.setAttribute('aria-pressed', Number(button.dataset.scene) === index)
    }
    split()
  }

  function showScene(next) {
    index = (next + scenes.length) % scenes.length
    if (layer === 'agreement' && !scenes[index].layers.agreement) layer = 'compare'
    if (slider.valueAsNumber === 0 || slider.valueAsNumber === 100) slider.value = 50
    render()
  }

  const [prev, next] = root.querySelectorAll('.ex-arrows button')
  prev.addEventListener('click', () => showScene(index - 1))
  next.addEventListener('click', () => showScene(index + 1))
  one('.ex-thumbs').addEventListener('click', (event) => {
    const target = event.target.closest('[data-scene]')
    if (target) showScene(Number(target.dataset.scene))
  })
  one('.ex-modes').addEventListener('click', (event) => {
    const target = event.target.closest('[data-layer]')
    if (!target) return
    layer = target.dataset.layer
    if (layer === 'compare') slider.value = 50
    render()
  })
  slider.addEventListener('input', split)
  let resetLabel
  one('.ex-copy').addEventListener('click', async () => {
    const link = new URL(location.pathname, location.origin)
    link.searchParams.set('scene', slug(scenes[index]))
    link.searchParams.set('layer', layer)
    if (layer === 'compare') link.searchParams.set('split', slider.value)
    link.hash = 'map'
    try {
      await navigator.clipboard.writeText(link.href)
      one('.ex-copy b').textContent = 'Copied'
      clearTimeout(resetLabel)
      resetLabel = setTimeout(() => {
        one('.ex-copy b').textContent = 'Copy link'
      }, 2200)
    } catch {
      const fallback = one('.ex-fallback')
      fallback.value = link.href
      fallback.hidden = false
      fallback.focus()
      fallback.select()
    }
  })
  const local = one('.ex-local')
  local.addEventListener('toggle', async () => {
    if (!local.open || local.dataset.loaded) return
    local.dataset.loaded = 'true'
    try {
      const { mountCrop } = await import('./crop.js')
      mountCrop(one('.ex-tool'))
    } catch {
      one('.ex-tool').textContent = 'Could not load the analysis tool. Refresh this page to retry.'
    }
  })
  render()
  function openCropLink() {
    if (['#sample', '#file', '#run', '#status'].includes(location.hash)) {
      local.open = true
      local.scrollIntoView({ block: 'start' })
    } else if (location.hash === '#map') {
      root.scrollIntoView({ block: 'start' })
    }
  }
  window.addEventListener('hashchange', openCropLink)
  openCropLink()
}

export function mountDemo(root, id) {
  if (!root || root.classList.contains('ex-root')) return
  root.classList.add('ex-root')
  if (id === 'flood') mountFlood(root)
  if (id === 'calibration' || id === 'brats') mountChart(root, id)
}
