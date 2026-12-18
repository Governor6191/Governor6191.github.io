// This viewer intentionally supports the narrow format used by the project’s
// Sentinel-1 example. Decode only band 1 (VV). Nothing is uploaded or retained.
const SAMPLE = '/projects/sample/harvey_houston_crop.tif'
const MAX_FILE = 5 * 1024 * 1024
const MAX_PIXELS = 1024 * 1024

function check(ok) {
  if (!ok) throw new Error('Unsupported crop')
}

async function unpack(bytes, compression, expected) {
  if (compression === 1) {
    check(bytes.length === expected)
    return new DataView(bytes.buffer, bytes.byteOffset, expected)
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader = stream.getReader()
  const data = new Uint8Array(expected)
  let cursor = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      check(cursor + value.length <= expected)
      data.set(value, cursor)
      cursor += value.length
    }
  } finally {
    await reader.cancel()
  }
  check(cursor === expected)
  return new DataView(data.buffer)
}

async function readVV(buffer) {
  const view = new DataView(buffer)
  const le = view.getUint16(0) === 0x4949
  check(le || view.getUint16(0) === 0x4d4d)
  const u16 = (i) => view.getUint16(i, le)
  const u32 = (i) => view.getUint32(i, le)
  check(u16(2) === 42)
  const directory = u32(4)
  const entries = u16(directory)
  check(entries <= 256)
  const tags = new Map()
  for (let i = 0; i < entries; i++) {
    const pos = directory + 2 + 12 * i
    tags.set(u16(pos), pos)
  }
  function data(tag, count = 1) {
    const pos = tags.get(tag)
    check(pos && u32(pos + 4) === count)
    const type = u16(pos + 2)
    check(type === 3 || type === 4)
    const step = type === 3 ? 2 : 4
    const offset = count * step <= 4 ? pos + 8 : u32(pos + 8)
    return Array.from({ length: count }, (_, i) => (type === 3 ? u16 : u32)(offset + step * i))
  }
  const tag = (n, fallback) => (tags.has(n) ? data(n)[0] : fallback)
  const width = tag(256)
  const height = tag(257)
  check(width > 0 && height > 0 && width <= 2048 && height <= 2048 && width * height <= MAX_PIXELS)
  check(tag(277) === 2 && tag(284, 1) === 1 && tag(317, 1) === 1 && tag(274, 1) === 1)
  check(data(258, 2).every((bits) => bits === 32) && data(339, 2).every((format) => format === 3))
  const compression = tag(259, 1)
  check([1, 8, 32946].includes(compression))
  const tiled = tags.has(324)
  const tw = tiled ? tag(322) : width
  const th = tiled ? tag(323) : Math.min(height, tag(278, height))
  check(tw > 0 && th > 0)
  const across = Math.ceil(width / tw)
  const blocks = across * Math.ceil(height / th)
  check(blocks <= 4096 && blocks * tw * th <= MAX_PIXELS * 2)
  const offsets = data(tiled ? 324 : 273, blocks)
  const lengths = data(tiled ? 325 : 279, blocks)
  check(lengths.reduce((sum, n) => sum + n, 0) <= buffer.byteLength)
  let nodata
  if (tags.has(42113)) {
    const pos = tags.get(42113)
    const count = u32(pos + 4)
    check(count <= 64 && u16(pos + 2) === 2)
    const bytes = new Uint8Array(buffer, count <= 4 ? pos + 8 : u32(pos + 8), count)
    nodata = Number(new TextDecoder().decode(bytes).replace(/\0/g, ''))
  }

  const vv = new Float32Array(width * height)
  let valid = 0
  for (let block = 0; block < blocks; block++) {
    const left = (block % across) * tw
    const top = Math.floor(block / across) * th
    const rows = tiled ? th : Math.min(th, height - top)
    // Each pixel is two 32-bit floats, VV first, VH second.
    const bytes = new Uint8Array(buffer, offsets[block], lengths[block])
    const input = await unpack(bytes, compression, rows * tw * 8)
    for (let y = 0; y < Math.min(rows, height - top); y++) {
      for (let x = 0; x < Math.min(tw, width - left); x++) {
        const value = input.getFloat32(8 * (y * tw + x), le)
        const usable = Number.isFinite(value) && value !== nodata
        vv[(y + top) * width + x + left] = usable ? value : NaN
        if (usable) valid++
      }
    }
  }
  check(valid)
  return { width, height, vv, valid }
}

export function mountCrop(root) {
  root.innerHTML = `
    <div>
      <p>How much of a radar scene is dark enough to look like water? Move the threshold to highlight weak radar returns in blue.</p>
      <p class="ex-file-note">This is a simple intensity test, separate from the trained model above. Smooth surfaces can also appear dark. All processing stays in your browser.</p>
      <button type="button" class="btn primary">Load Houston sample</button>
      <button type="button" class="btn">Choose crop</button>
      <input type="file" accept=".tif,.tiff" hidden>
      <p class="ex-file-note">Two-band Sentinel-1 GeoTIFF (VV, VH in dB). Interleaved float32, uncompressed or Deflate without a predictor. Up to 5 MB and 1,048,576 pixels, maximum side 2,048.</p>
      <p class="ex-file-note" role="status"></p>
      <div class="ex-meter" hidden>
        <label>
          <span class="ex-threshold">VV threshold <output></output></span>
          <input type="range" min="-30" max="-5" step="0.5" value="-16" aria-label="VV threshold in decibels">
        </label>
        <p class="ex-count" aria-live="polite"></p>
      </div>
      <a class="ex-source" download href="${SAMPLE}">Download the sample GeoTIFF ↓</a>
    </div>
    <div><canvas hidden role="img" aria-label="Radar intensity with weak returns highlighted in blue"></canvas></div>`
  const [sample, choose] = root.querySelectorAll('button')
  const file = root.querySelector('input[type=file]')
  const slider = root.querySelector('input[type=range]')
  const status = root.querySelector('[role=status]')
  const meter = root.querySelector('.ex-meter')
  const canvas = root.querySelector('canvas')
  const context = canvas.getContext('2d')
  let raster, frame

  function draw() {
    const { vv, valid } = raster
    const threshold = slider.valueAsNumber
    const pixels = frame.data
    let count = 0
    for (let i = 0; i < vv.length; i++) {
      const v = vv[i]
      if (Number.isNaN(v)) continue
      const intensity = Math.max(0, Math.min(255, (v + 25) * 10.2))
      const low = v < threshold
      if (low) count++
      pixels[4 * i] = low ? 32 : intensity
      pixels[4 * i + 1] = low ? 79 : intensity
      pixels[4 * i + 2] = low ? 245 : intensity
      pixels[4 * i + 3] = 255
    }
    context.putImageData(frame, 0, 0)
    const label = `${threshold} dB`
    root.querySelector('output').textContent = label
    slider.setAttribute('aria-valuetext', label)
    const description = `${((100 * count) / valid).toFixed(2)}% below threshold · ${count.toLocaleString('en-US')} of ${valid.toLocaleString('en-US')} valid pixels`
    root.querySelector('.ex-count').textContent = description
    canvas.setAttribute('aria-label', description)
  }

  async function load(local) {
    sample.disabled = choose.disabled = true
    meter.hidden = canvas.hidden = true
    status.setAttribute('role', 'status')
    status.textContent = 'Reading VV intensities…'
    let issue = 'Could not load the sample. Retry or choose a local crop.'
    try {
      if (local) {
        issue = 'Choose a .tif or .tiff crop up to 5 MB.'
        check(/\.tiff?$/i.test(local.name) && local.size <= MAX_FILE)
      }
      const source = local || (await fetch(SAMPLE))
      check(local || source.ok)
      const data = await source.arrayBuffer()
      check(data.byteLength <= MAX_FILE)
      issue = 'Unable to read this image. Check the format and dimensions above or try the sample.'
      raster = await readVV(data)
      canvas.width = raster.width
      canvas.height = raster.height
      frame = context.createImageData(raster.width, raster.height)
      slider.value = -16
      draw()
      status.textContent = `${local ? local.name : 'Houston · Hurricane Harvey, 2017'} · ${raster.width} × ${raster.height} px`
      meter.hidden = canvas.hidden = false
    } catch {
      status.setAttribute('role', 'alert')
      status.textContent = issue
    } finally {
      sample.disabled = choose.disabled = false
      file.value = ''
    }
  }
  slider.addEventListener('input', draw)
  choose.addEventListener('click', () => file.click())
  file.addEventListener('change', () => file.files.length && load(file.files[0]))
  sample.addEventListener('click', () => load())
  load()
}
