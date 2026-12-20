import { land } from './land.js'

const { sin, cos, PI, sqrt } = Math
const rad = PI / 180,
  tau = 2 * PI
const radius = 146
export const width = 480,
  height = width * 0.72
const xyz = (lat, lon) => [cos(rad * lat) * sin(rad * lon), sin(rad * lat), cos(rad * lat) * cos(rad * lon)]

const dots = []
for (const [lat, n, ...runs] of land) {
  for (let i = 0; i < runs.length; i += 2)
    for (let j = runs[i]; j <= runs[i + 1]; j++) dots.push(xyz(lat, (360 * (j + 0.5)) / n - 180))
}
const grid = []
for (let lon = -180; lon < 180; lon += 15)
  grid.push(Array.from({ length: 61 }, (_, i) => xyz(-90 + i * 3, lon)))
for (let lat = -75; lat <= 75; lat += 15) grid.push(Array.from({ length: 121 }, (_, i) => xyz(lat, i * 3)))

// Orthographic projection. Positive depth faces the observer. Keep a
// small axial tilt in screen space so the graticule follows the sphere.
function camera(lat, lon) {
  const a = cos(rad * lon),
    b = sin(rad * lon),
    c = cos(rad * lat),
    d = sin(rad * lat)
  const m = cos(8 * rad),
    n = sin(8 * rad)
  return ([x, y, z]) => {
    const east = a * x - b * z,
      forward = b * x + a * z
    const north = c * y - d * forward
    return {
      x: radius * (m * east + n * north),
      y: radius * (n * east - m * north),
      depth: d * y + c * forward,
    }
  }
}

// A schematic link between the two city coordinates, not a flight record.
function route(start, end) {
  const angle = Math.acos(
    Math.min(
      1,
      start.reduce((sum, v, i) => sum + v * end[i], 0),
    ),
  )
  return Array.from({ length: 101 }, (_, i) => {
    const t = i / 100
    const point = start.map((v, k) => (v * sin(angle * (1 - t)) + end[k] * sin(angle * t)) / sin(angle))
    point[1] += 0.24 * sin(PI * t)
    return point
  })
}

export function earth(ctx, cities) {
  const points = cities.map((city) => xyz(city.lat, city.lon))
  const arc = route(points[0], points[1])
  const plane = new Path2D(
    'M13 0Q11 -2 5 -2H2L-5 -11H-8L-5 -2L-10 -1.5L-13 -5H-14L-13 0L-14 5H-13L-10 1.5L-5 2L-8 11H-5L2 2H5Q11 2 13 0Z',
  )
  const disc = (x, y, r, fill) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
  }
  function shade(x, y, r, stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    stops.forEach(([t, color]) => g.addColorStop(t, color))
    return g
  }
  function stroke(color, weight = 1, dash = []) {
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.setLineDash(dash)
    ctx.stroke()
  }
  function line(coords) {
    let down = false
    ctx.beginPath()
    for (const p of coords) {
      if (p.depth < 0) {
        down = false
        continue
      }
      if (down) ctx.lineTo(p.x, p.y)
      else ctx.moveTo(p.x, p.y)
      down = true
    }
  }
  function ring(front, time) {
    ctx.save()
    ctx.rotate(-22 * rad)
    ctx.scale(1, 0.28)
    ctx.beginPath()
    ctx.arc(0, 0, 222, front ? 0 : PI, front ? PI : tau)
    stroke(front ? '#89dbffad' : '#469ef39c', 2.6)
    ctx.beginPath()
    ctx.arc(0, 0, 232, front ? 0 : PI, front ? PI : tau)
    stroke('#58baff95', 2, [2.5, 7])
    ctx.scale(1, 1 / 0.28)
    const a = (time * tau) / 17 + 0.3
    for (const angle of [a, a + PI]) {
      if (sin(angle) > 0 !== front) continue
      const x = 222 * cos(angle),
        y = 0.28 * 222 * sin(angle)
      disc(x, y, 7, '#6fdcff48')
      disc(x, y, 3.2, '#baefff')
    }
    ctx.restore()
  }
  function surface(project) {
    disc(
      0,
      0,
      radius,
      shade(-68, -96, 298, [
        [0, '#398cef'],
        [0.26, '#115dc0'],
        [0.58, '#07347d'],
        [0.85, '#011743'],
        [1, '#082c64'],
      ]),
    )
    ctx.save()
    ctx.clip()
    for (const path of grid) {
      line(path.map(project))
      stroke('#8cdfff48', 0.85)
    }
    ctx.beginPath()
    for (const dot of dots) {
      const { x, y, depth } = project(dot)
      if (depth <= 0) continue
      const r = 0.45 + 0.94 * sqrt(depth)
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, tau)
    }
    ctx.fillStyle = shade(-63, -82, 263, [
      [0, '#f1fcff'],
      [0.47, '#92ecff'],
      [1, '#37a4ed'],
    ])
    ctx.fill()
    disc(
      0,
      0,
      radius,
      shade(0, 0, radius, [
        [0, '#00000000'],
        [0.76, '#03134a00'],
        [0.94, '#258aff38'],
        [1, '#72defec7'],
      ]),
    )
    disc(
      -62,
      -117,
      116,
      shade(-62, -117, 116, [
        [0, '#ffffff47'],
        [1, '#ffffff00'],
      ]),
    )
    ctx.restore()
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, tau)
    stroke('#a4ecffba', 1.5)
  }
  function flight(project, time) {
    const path = arc.map(project)
    line(path)
    stroke('#001738aa', 3.8)
    stroke('#c7f6ff', 1.6, [4, 4])
    const t = ((time + 3.8) % 10) / 10
    const i = Math.floor(t * 100),
      part = t * 100 - i
    if (path[i].depth < 0 || i < 3 || i > 97) return
    const pos = {
      x: path[i].x + (path[i + 1].x - path[i].x) * part,
      y: path[i].y + (path[i + 1].y - path[i].y) * part,
    }
    ctx.save()
    ctx.globalAlpha = Math.min(1, (i - 3) / 9, (97 - i) / 9)
    line(path.slice(Math.max(0, i - 18), i + 1))
    stroke('#fff3c0', 2.4)
    ctx.translate(pos.x, pos.y)
    ctx.rotate(Math.atan2(path[i + 1].y - path[i - 1].y, path[i + 1].x - path[i - 1].x))
    ctx.setLineDash([])
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#082c5f'
    ctx.fillStyle = '#ffffff'
    ctx.stroke(plane)
    ctx.fill(plane)
    ctx.restore()
  }
  return ({ lat, lon, time, selected }) => {
    const project = camera(lat, lon)
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.clearRect(-width / 2, -height / 2, width, height)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    disc(
      0,
      0,
      172,
      shade(0, 0, 172, [
        [0, '#2160be38'],
        [0.8, '#308afa40'],
        [1, '#358bff00'],
      ]),
    )
    ring(false, time)
    surface(project)
    ring(true, time)
    flight(project, time)
    cities.forEach((city, i) => {
      const p = project(points[i])
      city.pin = p.depth >= 0 ? p : null
      if (!city.pin) return
      const sign = Math.sign(city.labelY)
      const color = city.color
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(sign * 138, city.labelY)
      ctx.lineTo(sign * 197, city.labelY)
      stroke('#092655a6', 3)
      stroke(color, 1.5)
      const pulse = (time / 2.3 + 0.5 * i) % 1
      ctx.globalAlpha = (1 - pulse) * 0.85
      ctx.beginPath()
      ctx.arc(p.x, p.y, 9 + 13 * pulse, 0, tau)
      stroke(color, 1.8)
      ctx.globalAlpha = 1
      disc(p.x, p.y, selected === i ? 11 : 9, '#021d48')
      disc(p.x, p.y, selected === i ? 8.5 : 6.5, color)
      disc(p.x, p.y, 3, 'white')
    })
    ctx.restore()
  }
}
