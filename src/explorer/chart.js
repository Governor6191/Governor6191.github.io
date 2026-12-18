import { isic, brats } from './results.js'

const definitions = {
  ece: [
    'Expected calibration error',
    'The average gap between confidence and accuracy across 15 confidence groups, weighted by group size.',
  ],
  accuracy: ['Accuracy', 'The fraction of predictions that match the reference label.'],
  auroc: [
    'AUROC',
    'How well the model ranks malignant examples above benign ones across classification thresholds.',
  ],
  dice: [
    'Mean Dice',
    'Twice the shared area divided by the sum of the two mask areas, averaged over tumor classes. Background is excluded.',
  ],
  iou: [
    'Mean IoU',
    'The overlap between a prediction and a reference mask divided by their combined area, averaged over tumor classes.',
  ],
  nll: [
    'Negative log likelihood',
    'A penalty for assigning too little probability to the correct class. Confident mistakes cost more.',
  ],
  brier: [
    'Brier score',
    'Squared differences between probabilities and labels, summed across classes and averaged over predictions.',
  ],
}

function format(metric, value) {
  return metric === 'accuracy' ? (100 * value).toFixed(2) + '%' : value.toFixed(5)
}

export function mountChart(root, id) {
  const brain = id === 'brats'
  const scores = brain ? brats : isic
  const source = brain ? 'brats_unet' : 'isic_resnet50'
  const methods = {
    single_model: 'Single model',
    deep_ensemble: (brain ? '3' : '5') + '-model ensemble',
    mc_dropout: 'MC dropout',
  }
  const metrics = Object.keys(definitions).filter((key) => scores.test.single_model[key] != null)
  let split = 'test'

  root.innerHTML = `
    <div class="ex-window ex-chart">
      <div class="ex-toolbar">
        <div class="ex-modes" role="group" aria-label="Data split">
          <button type="button" data-split="test">Test</button>
          <button type="button" data-split="val">Validation</button>
        </div>
        <label><span class="ex-meta">Metric</span>
          <select>${metrics.map((key) => `<option value="${key}">${definitions[key][0]}</option>`).join('')}</select>
        </label>
      </div>
      <div class="ex-plot" aria-live="polite" aria-atomic="true">
        <div class="ex-bars">
          <div class="ex-side-head">
            <span class="ex-meta ex-split"></span><span class="ex-meta ex-direction"></span>
          </div>
          <dl>${Object.keys(scores.test)
            .map(
              (method) => `
            <div class="ex-bar-row" data-method="${method}">
              <dt>${methods[method]}</dt><dd></dd>
              <dd class="ex-track" aria-hidden="true"><span></span></dd>
            </div>`,
            )
            .join('')}</dl>
          <div class="ex-axis"><span>0</span><span></span></div>
        </div>
        <div class="ex-finding">
          <div class="ex-meta">Ensemble vs. single model</div>
          <div class="ex-delta"></div>
          <h3></h3>
          <p></p>
        </div>
      </div>
      <div class="ex-chart-foot">
        <p>${brain ? 'BraTS 2020 · Tumor-bearing slices only. Data split by patient.' : 'ISIC · Balanced subset of 3,000 images.'} For research use only.</p>
        <a class="ex-source" target="_blank" rel="noopener" href="https://github.com/Governor6191/medical-imaging-uncertainty/blob/main/outputs/${source}/comparison.json">Source data ↗</a>
      </div>
    </div>`
  const find = (selector) => root.querySelector(selector)
  const select = find('select')

  function update() {
    const metric = select.value
    const [name, definition] = definitions[metric]
    const results = scores[split]
    const baseline = results.single_model[metric]
    const change = results.deep_ensemble[metric] / baseline - 1
    const higher = ['dice', 'iou', 'accuracy', 'auroc'].includes(metric)
    // Fixed zero baseline and axis across both splits.
    const limit = higher
      ? 1
      : Math.max(...Object.values(scores).flatMap((group) => Object.values(group).map((m) => m[metric])))
    const units = Math.pow(10, Math.floor(Math.log10(limit)) - 1)
    const max = Math.ceil(limit / units) * units
    const n = results.single_model.n_samples.toLocaleString('en-US')
    const unit = brain ? 'voxels' : 'images'
    find('.ex-split').textContent = `${split === 'test' ? 'Test' : 'Validation'} · ${n} ${unit}`
    find('.ex-direction').textContent = higher ? 'Higher is better' : 'Lower is better'
    find('.ex-axis span:last-child').textContent =
      metric === 'accuracy' ? '100%' : String(+max.toPrecision(3))
    const relative = Math.abs(change * 100)
    find('.ex-delta').textContent =
      `${relative.toFixed(relative < 1 ? 2 : 1)}% ${change > 0 ? 'higher' : 'lower'}`
    find('.ex-finding h3').textContent = name
    find('.ex-finding p').textContent =
      brain && metric === 'accuracy'
        ? 'Voxel accuracy includes the background, which dominates the count. Mean Dice isolates overlap across the three tumor classes.'
        : definition
    for (const [method, values] of Object.entries(results)) {
      const row = find(`[data-method="${method}"]`)
      row.querySelector('dd').textContent = format(metric, values[metric])
      row.querySelector('.ex-track span').style.width = (100 * values[metric]) / max + '%'
    }
    for (const button of root.querySelectorAll('[data-split]')) {
      button.setAttribute('aria-pressed', button.dataset.split === split)
    }
  }

  select.addEventListener('change', update)
  find('.ex-modes').addEventListener('click', (event) => {
    if (!event.target.dataset.split) return
    split = event.target.dataset.split
    update()
  })
  update()
}
