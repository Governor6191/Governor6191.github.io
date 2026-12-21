export const tenors = [1, 2, 3, 5, 7, 10, 20, 30]
export const models = {
  pca3: 'Ordinary PCA',
  protected3: 'Constrained PCA',
  pca4: 'Four-factor PCA',
  anchors3: 'Direct storage',
}
export const spread = (v) => v[3] - (v[1] + v[5]) / 2
export const error = (d, m) => Math.abs(spread(d.observed) - spread(d[m]))
export const worst = (days, m) =>
  days.reduce((best, d, i) => (error(d, m) > error(days[best], m) ? i : best), 0)
export const dateLabel = (iso) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
export const bp = (n) => (Math.abs(n) < 0.005 ? '' : n < 0 ? '−' : '+') + Math.abs(n).toFixed(2)
export const pct = (n) => (n === 100 ? '100' : n.toFixed(2)) + '%'

// Pool errors around each maturity's own evaluation mean. The spread uses its own variance.
export function evaluate(days) {
  const sum = (fn) => days.reduce((acc, d) => acc + fn(d), 0)
  const mean = tenors.map((_, i) => sum((d) => d.observed[i]) / days.length)
  const full = sum((d) => d.observed.reduce((acc, x, i) => acc + (x - mean[i]) ** 2, 0))
  const target = sum((d) => (spread(d.observed) - spread(mean)) ** 2)
  return Object.fromEntries(
    Object.keys(models).map((id) => {
      const loss = sum((d) => d[id].reduce((acc, x, i) => acc + (x - d.observed[i]) ** 2, 0))
      const miss = sum((d) => error(d, id) ** 2)
      return [
        id,
        {
          curve_r2_pct: 100 * (1 - loss / full),
          target_r2_pct: 100 * (1 - miss / target),
          target_rmse_bp: Math.sqrt(miss / days.length),
        },
      ]
    }),
  )
}
