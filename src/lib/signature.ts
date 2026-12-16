/** Signature picture helpers: where it is kept, the crop box maths and the final small PNG. */

export type Box = { x: number; y: number; w: number; h: number }
const MIN = 0.08

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** The crop box after dragging by (dx, dy) as fractions of the picture; it always stays inside the picture. */
export function cropRect(start: Box, kind: 'move' | 'nw' | 'ne' | 'sw' | 'se', dx: number, dy: number): Box {
  if (kind === 'move') return { ...start, x: clamp(start.x + dx, 0, 1 - start.w), y: clamp(start.y + dy, 0, 1 - start.h) }
  let left = start.x, top = start.y, right = start.x + start.w, bottom = start.y + start.h
  if (kind === 'nw' || kind === 'sw') left = clamp(left + dx, 0, right - MIN)
  if (kind === 'ne' || kind === 'se') right = clamp(right + dx, left + MIN, 1)
  if (kind === 'nw' || kind === 'ne') top = clamp(top + dy, 0, bottom - MIN)
  if (kind === 'sw' || kind === 'se') bottom = clamp(bottom + dy, top + MIN, 1)
  return { x: left, y: top, w: right - left, h: bottom - top }
}

/** Paper-coloured pixels become see-through and the ink is darkened, so the signature prints cleanly on any bill. */
export function lightToTransparent(data: Uint8ClampedArray) {
  for (let i = 0; i < data.length; i += 4) {
    const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    if (luma > 200) data[i + 3] = 0
    else if (luma > 140) data[i + 3] = Math.round(255 * (200 - luma) / 60)
  }
}

export const SIGNATURE_MAX = { width: 480, height: 160 }

/** The cropped part of a picture as a small PNG data URL. */
export function toSignaturePng(source: string, box: Box, removeBackground: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onerror = () => reject(new Error('unreadable picture'))
    image.onload = () => {
      const sx = Math.round(box.x * image.naturalWidth), sy = Math.round(box.y * image.naturalHeight)
      const sw = Math.max(1, Math.round(box.w * image.naturalWidth)), sh = Math.max(1, Math.round(box.h * image.naturalHeight))
      const scale = Math.min(1, SIGNATURE_MAX.width / sw, SIGNATURE_MAX.height / sh)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(sw * scale)); canvas.height = Math.max(1, Math.round(sh * scale))
      const context = canvas.getContext('2d')
      if (!context) { reject(new Error('no canvas')); return }
      context.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
      if (removeBackground) {
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
        lightToTransparent(pixels.data); context.putImageData(pixels, 0, 0)
      }
      resolve(canvas.toDataURL('image/png'))
    }
    image.src = source
  })
}

const SIGNATURE_KEY = (businessId: string) => `billket.signature.${businessId}`
/** Like the logo, the picture stays on the device that added it (the app keeps its signature file on the phone too). */
export const readSignature = (businessId: string) => { try { return localStorage.getItem(SIGNATURE_KEY(businessId)) } catch { return null } }
export const writeSignature = (businessId: string, dataUrl: string | null) => { try { if (dataUrl) localStorage.setItem(SIGNATURE_KEY(businessId), dataUrl); else localStorage.removeItem(SIGNATURE_KEY(businessId)) } catch { /* storage full or blocked */ } }
