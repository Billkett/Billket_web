/**
 * Keeps big money figures inside their card. A number such as ₹11,89,700.60 on a narrow tile shrinks until
 * it fits (never below 55% of its normal size); only if it still does not fit is it cut with "…" and the full
 * amount shown on hover. It watches the page, so every figure, including ones added later, is covered.
 */
export const FIT_SELECTOR = [
  '.dash-snapshot-value > b', '.dash-overview-card > b', '.dash-flow > strong', '.dash-chart-readout b',
  '.sales-metric b', '.inventory-metric b', '.finance-summary-card > b', '.banking-summary-card > b',
  '.reports-kpi b', '.reports-lines .total b', '.ni-total b', '.invoice-grand-total b', '.sub-price b', '.sub-quote .total b',
  '.party-balance-box .party-opening b', '.fit-number',
].join(', ')

export const MIN_SCALE = 0.55

/** The largest size between min and max (px) for which `fits(size)` is true, or null if even the smallest does not fit. */
export function largestFittingSize(max: number, fits: (size: number) => boolean, minScale = MIN_SCALE): number | null {
  if (fits(max)) return max
  let low = max * minScale
  if (!fits(low)) return null
  let high = max
  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2
    if (fits(mid)) low = mid; else high = mid
  }
  return Math.floor(low * 10) / 10
}

function fit(el: HTMLElement) {
  el.classList.add('fit-num')
  el.style.fontSize = ''
  if (!el.clientWidth) return
  const natural = parseFloat(getComputedStyle(el).fontSize)
  const size = largestFittingSize(natural, px => { el.style.fontSize = `${px}px`; return el.scrollWidth <= el.clientWidth })
  if (size === null) { el.style.fontSize = `${natural * MIN_SCALE}px`; el.title = el.textContent ?? '' }
  else { el.style.fontSize = size === natural ? '' : `${size}px`; el.removeAttribute('title') }
}

export function startFittingNumbers(root: Document = document) {
  if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return () => {}
  let frame = 0
  const run = () => {
    frame = 0
    const figures = [...root.querySelectorAll<HTMLElement>(FIT_SELECTOR)]
    figures.forEach(fit)
    // Figures side by side share one size (the smallest any of them needed), so a row looks even.
    const rows = new Map<Element, HTMLElement[]>()
    for (const el of figures) { const row = el.parentElement?.parentElement; if (row) rows.set(row, [...(rows.get(row) ?? []), el]) }
    for (const members of rows.values()) {
      if (members.length < 2) continue
      const sized = members.filter(el => el.style.fontSize)
      if (!sized.length) continue
      const smallest = Math.min(...sized.map(el => parseFloat(el.style.fontSize)))
      for (const el of members) el.style.fontSize = `${smallest}px`
    }
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(run) }
  const mutations = new MutationObserver(schedule)
  mutations.observe(root.body, { childList: true, subtree: true, characterData: true })
  const sizes = new ResizeObserver(schedule)
  sizes.observe(root.documentElement)
  window.addEventListener('resize', schedule)
  schedule()
  return () => { mutations.disconnect(); sizes.disconnect(); window.removeEventListener('resize', schedule); if (frame) cancelAnimationFrame(frame) }
}
