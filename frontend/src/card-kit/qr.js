/**
 * qr.js — optional QR support, with no hard dependency.
 *
 * Resolves a QR generator from whatever the host happens to provide:
 *   • a bundler  → the `qrcode` npm package
 *   • plain HTML → window.QRCode from a CDN <script>
 *   • neither    → null, and the card simply draws without a QR
 *
 * The card engine must never fail because a QR library is missing, so
 * every path here resolves rather than throws.
 */

let generator
async function resolveGenerator() {
  if (generator !== undefined) return generator
  if (globalThis.QRCode?.toDataURL) {
    generator = globalThis.QRCode
    return generator
  }
  try {
    const mod = await import('qrcode')
    generator = mod.default ?? mod
  } catch {
    generator = null
  }
  return generator
}

/** @returns {Promise<HTMLImageElement|null>} */
export async function makeQrImage(text, { dark = '#000000', light = '#FFFFFF', size = 360 } = {}) {
  const Q = await resolveGenerator()
  if (!Q || !text) return null
  try {
    const url = await Q.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: size,
      color: { dark: dark + 'FF', light: light + 'FF' },
    })
    return await new Promise((resolve) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => resolve(null)
      img.src = url
    })
  } catch {
    return null
  }
}
