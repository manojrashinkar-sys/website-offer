/**
 * card.js — draws a branded greeting card onto a <canvas>.
 *
 * NO API. NO BACKEND. NO NETWORK CALL beyond the brand's webfont.
 *
 * This composites: the uploaded photo is drawn as-is and everything
 * else is drawn AROUND it. That is a deliberate choice over generative
 * editing, and the reasons hold for every client:
 *
 *   • A generative edit re-renders the subject's face. On a photo of a
 *     real person, "it doesn't quite look like her" is the one failure
 *     you cannot ship. Here not one pixel of the face is touched.
 *   • Text is typeset by the browser, so it is spelled correctly every
 *     time — including Devanagari. An image model cannot promise that.
 *   • Output is identical for identical input, so the brand looks the
 *     same on every card instead of varying per generation.
 *   • The photo never leaves the device. You process nothing, store
 *     nothing, and carry no liability for what people upload.
 *   • Free, instant, unlimited, and works with no signal.
 *
 * Nothing about any client lives in this file. Pass a brand (see
 * presets.js) and it draws that brand's card.
 */

import { makeQrImage } from './qr.js'

/** WhatsApp Status / Instagram Story. Override via `size`. */
export const STORY = { w: 1080, h: 1920 }
export const SQUARE = { w: 1080, h: 1080 }
export const PORTRAIT_4_5 = { w: 1080, h: 1350 }

/** `light: true` inverts the type and gives the logo a dark pill. */
export const DESIGNS = [
  { id: 'foil', label: 'Gold foil' },
  { id: 'spotlight', label: 'Spotlight' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'glow', label: 'Glow' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'ribbon', label: 'Ribbon' },
  { id: 'ivory', label: 'Ivory', light: true },
  { id: 'band', label: 'Classic' },
]

const DESIGN_BY_ID = Object.fromEntries(DESIGNS.map((d) => [d.id, d]))

/* ── Font loading ───────────────────────────────────────────────────
   Canvas does NOT wait for webfonts. Drawing before they arrive falls
   back to a system face silently, so the first card a visitor makes
   would look wrong while every later one looked right.              */

const fontJobs = new Map()

function loadBrandFonts(brand) {
  const key = brand.id || brand.name
  if (fontJobs.has(key)) return fontJobs.get(key)

  const job = (async () => {
    const { href, display = {}, micro = {}, displayWeight = {} } = brand.fonts || {}
    if (href && !document.querySelector(`link[data-cardkit="${key}"]`)) {
      await new Promise((resolve) => {
        const link = document.createElement('link')
        link.rel = 'stylesheet'
        link.href = href
        link.dataset.cardkit = key
        // Resolve either way: a blocked font must not block the card.
        link.onload = () => resolve()
        link.onerror = () => resolve()
        document.head.appendChild(link)
      })
    }
    const faces = []
    for (const lang of Object.keys({ ...display, ...micro })) {
      if (display[lang]) faces.push(`${displayWeight[lang] ?? 700} 100px ${display[lang]}`)
      if (micro[lang]) faces.push(`500 100px ${micro[lang]}`, `700 100px ${micro[lang]}`)
    }
    try {
      /* Site copy only (not in the original kit): the sample text matters.
         Google splits a font by script, and load() fetches only the parts
         the text needs. Without Devanagari here it arrived too late. */
      await Promise.all(faces.map((f) => document.fonts.load(f, 'Aa अआक्षर्')))
      await document.fonts.ready
    } catch {
      /* Font Loading API missing — draw anyway. */
    }
  })()

  fontJobs.set(key, job)
  return job
}

/* ── Image helpers ─────────────────────────────────────────────────── */

/**
 * Decode an uploaded File.
 *
 * `imageOrientation: 'from-image'` matters: phone photos carry EXIF
 * rotation, and without it a portrait snap arrives on its side.
 */
export async function decodeImageFile(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* older Safari ignores the option — fall through */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((res, rej) => {
      img.onload = res
      img.onerror = () => rej(new Error('decode-failed'))
      img.src = url
    })
    return img
  } finally {
    requestAnimationFrame(() => URL.revokeObjectURL(url))
  }
}

const logoCache = new Map()
function loadLogo(src) {
  if (!src) return Promise.resolve(null)
  if (logoCache.has(src)) return logoCache.get(src)
  const job = new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null) // a missing logo must not break the card
    img.src = src
  })
  logoCache.set(src, job)
  return job
}

const qrCache = new Map()
function loadQr(url, ink) {
  if (!url) return Promise.resolve(null)
  if (!qrCache.has(url)) qrCache.set(url, makeQrImage(url, { dark: ink }))
  return qrCache.get(url)
}

/**
 * object-fit: cover, plus the user's crop.
 *
 * `t` is { zoom, x, y } where x/y are pixel offsets at card scale. The
 * result is clamped so the photo always covers the window — panning can
 * never drag a blank edge into frame, so there is no way for a user to
 * produce a broken-looking card.
 */
function drawCover(ctx, img, x, y, w, h, t) {
  const base = Math.max(w / img.width, h / img.height)
  const scale = base * (t?.zoom ?? 1)
  const dw = img.width * scale
  const dh = img.height * scale
  let dx = x + (w - dw) / 2 + (t?.x ?? 0)
  let dy = y + (h - dh) / 2 + (t?.y ?? 0)
  dx = Math.min(x, Math.max(x + w - dw, dx))
  dy = Math.min(y, Math.max(y + h - dh, dy))
  ctx.drawImage(img, dx, dy, dw, dh)
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function archRect(ctx, x, y, w, h, r) {
  const a = w / 2
  ctx.beginPath()
  ctx.moveTo(x, y + a)
  ctx.arc(x + a, y + a, a, Math.PI, 0)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x, y + h, x, y + h - r, r)
  ctx.closePath()
}

function withShadow(ctx, color, blur, dy, fn) {
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = blur
  ctx.shadowOffsetY = dy
  fn()
  ctx.restore()
}

function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    return s / 0x7fffffff
  }
}

function fitText(ctx, text, maxWidth, startSize, font) {
  let size = startSize
  for (;;) {
    ctx.font = font(size)
    if (ctx.measureText(text).width <= maxWidth || size <= 22) return size
    size -= 3
  }
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = w
      if (lines.length === maxLines - 1) break
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, maxLines)
}
/* ── Decoration ────────────────────────────────────────────────────── */

/** Metallic gradient — what makes the accent read as foil, not flat colour. */
function foil(ctx, C, top, bottom, light) {
  const g = ctx.createLinearGradient(0, top, 0, bottom)
  if (light) {
    /* On a pale ground a bright accent can fall to ~2:1 contrast, so the
       metallic runs dark there or the greeting stops being readable. */
    g.addColorStop(0, C.accentDark)
    g.addColorStop(0.3, C.accentDark)
    g.addColorStop(0.55, C.accentDeep)
    g.addColorStop(1, C.accentDark)
  } else {
    g.addColorStop(0, C.accentDark)
    g.addColorStop(0.22, C.accent)
    g.addColorStop(0.48, C.accentLight)
    g.addColorStop(0.72, C.accent)
    g.addColorStop(1, C.accentDeep)
  }
  return g
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/** Soft out-of-focus lights — does most of the "premium" work. */
function bokeh(ctx, C, w, h, seed = 7, count = 26) {
  const rnd = seeded(seed)
  ctx.save()
  for (let i = 0; i < count; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const r = 18 + rnd() * 70
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    const warm = rnd() > 0.35
    const base = warm ? C.accent : C.accentLight
    g.addColorStop(0, rgba(base, warm ? 0.5 : 0.4))
    g.addColorStop(0.55, rgba(base, warm ? 0.14 : 0.1))
    g.addColorStop(1, rgba(base, 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Crisp foil flecks, over the soft lights. */
function confetti(ctx, C, w, h, seed = 11, count = 40) {
  const rnd = seeded(seed)
  const colors = [C.accent, C.accentLight, C.paper]
  ctx.save()
  for (let i = 0; i < count; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const size = 7 + rnd() * 13
    ctx.globalAlpha = 0.3 + rnd() * 0.55
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)]
    ctx.translate(x, y)
    ctx.rotate(rnd() * Math.PI)
    ctx.fillRect(-size / 2, -size / 5, size, size / 2.5)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
  ctx.restore()
}

/** Darkens the edges so the eye lands on the face. */
function vignette(ctx, C, w, h, strength = 0.72) {
  const g = ctx.createRadialGradient(w / 2, h * 0.42, h * 0.18, w / 2, h * 0.45, h * 0.78)
  g.addColorStop(0, rgba(C.ink, 0))
  g.addColorStop(0.65, rgba(C.ink, strength * 0.35))
  g.addColorStop(1, rgba(C.ink, strength))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/** Hairline rule with a centre diamond — replaces a plain bar. */
function ornament(ctx, cx, y, width, color) {
  const half = width / 2
  const gap = 26
  ctx.save()
  ctx.strokeStyle = color
  ctx.globalAlpha = 0.75
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(cx - half, y)
  ctx.lineTo(cx - gap, y)
  ctx.moveTo(cx + gap, y)
  ctx.lineTo(cx + half, y)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = color
  ctx.translate(cx, y)
  ctx.rotate(Math.PI / 4)
  ctx.fillRect(-7, -7, 14, 14)
  ctx.restore()
}

/* ── The card ──────────────────────────────────────────────────────── */

/**
 * Draw a card. See docs/API.md for every option.
 *
 * @param {object} o
 * @param {CanvasImageSource}  o.photo    decoded upload (see decodeImageFile)
 * @param {HTMLCanvasElement}  o.canvas   target
 * @param {object}             o.brand    a preset from presets.js
 * @param {string} [o.occasion='birthday'] key into brand.occasions
 * @param {string} [o.lang='en']          key into the occasion's copy
 * @param {string} [o.name='']            whose day it is
 * @param {string} [o.from='']            sender's shop; blank = the brand itself
 * @param {string} [o.design='foil']      one of DESIGNS
 * @param {boolean}[o.showQr=true]
 * @param {{zoom:number,x:number,y:number}} [o.transform]
 * @param {{w:number,h:number}} [o.size=STORY]
 */
export async function renderCard({
  photo,
  canvas,
  brand,
  occasion = 'birthday',
  lang = 'en',
  name = '',
  from = '',
  design = 'foil',
  showQr = true,
  transform = null,
  size = STORY,
}) {
  if (!brand) throw new Error('renderCard: a brand is required — see presets.js')
  if (!photo || !canvas) throw new Error('renderCard: photo and canvas are required')

  await loadBrandFonts(brand)
  const C = brand.colors
  const [logo, qr] = await Promise.all([
    loadLogo(brand.logo?.src),
    showQr ? loadQr(brand.url, C.ink) : null,
  ])

  const { w, h } = size
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  const d = DESIGN_BY_ID[design] || DESIGNS[0]
  const light = Boolean(d.light)

  const pack = brand.occasions?.[occasion] || {}
  const c = pack[lang] || pack.en || {}

  const F = brand.fonts || {}
  const dispFace = F.display?.[lang] || F.display?.en || 'serif'
  const microFace = F.micro?.[lang] || F.micro?.en || 'sans-serif'
  const dispWeight = F.displayWeight?.[lang] ?? 700
  const disp = (s) => `${dispWeight} ${s}px ${dispFace}, serif`
  const micro = (s) => `500 ${s}px ${microFace}, sans-serif`
  const microBold = (s) => `700 ${s}px ${microFace}, sans-serif`

  const TEXT = light ? C.ink : C.paper
  const MUTED = light ? rgba(C.ink, 0.42) : rgba(C.paper, 0.42)
  const metal = (top, bottom) => foil(ctx, C, top, bottom, light)

  /* Scale the padding with the canvas so square and 4:5 are not cramped. */
  const PAD = Math.round(w * 0.0667)
  ctx.fillStyle = light ? C.lightGround : C.ink
  ctx.fillRect(0, 0, w, h)
  ctx.textAlign = 'center'

  /* ---- Background + photo, per design ---- */
  if (design === 'spotlight') {
    drawCover(ctx, photo, 0, 0, w, h, transform)
    vignette(ctx, C, w, h, 0.8)
    const g = ctx.createLinearGradient(0, h * 0.34, 0, h)
    g.addColorStop(0, rgba(C.ink, 0))
    g.addColorStop(0.32, rgba(C.ink, 0.76))
    g.addColorStop(0.62, rgba(C.ink, 0.95))
    g.addColorStop(1, rgba(C.ink, 0.99))
    ctx.fillStyle = g
    ctx.fillRect(0, h * 0.34, w, h * 0.66)
    ctx.strokeStyle = rgba(C.accent, 0.55)
    ctx.lineWidth = 2
    roundRect(ctx, 34, 34, w - 68, h - 68, 26)
    ctx.stroke()
  } else if (design === 'portrait') {
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, rgba(C.accentDark, 0.28))
    bg.addColorStop(0.45, C.inkSoft)
    bg.addColorStop(1, C.ink)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    bokeh(ctx, C, w, h * 0.72, 5, 30)
    confetti(ctx, C, w, h * 0.6, 21, 34)

    const r = Math.round(w * 0.38)
    const cx = w / 2
    const cy = Math.round(h * 0.28)
    withShadow(ctx, rgba(C.accent, 0.55), 60, 0, () => {
      ctx.fillStyle = C.ink
      ctx.beginPath()
      ctx.arc(cx, cy, r + 10, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.clip()
    drawCover(ctx, photo, cx - r, cy - r, r * 2, r * 2, transform)
    ctx.restore()
    ctx.strokeStyle = metal(cy - r, cy + r)
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2)
    ctx.stroke()
  } else if (design === 'glow') {
    const bg = ctx.createRadialGradient(w / 2, h * 0.3, 60, w / 2, h * 0.4, h * 0.8)
    bg.addColorStop(0, rgba(C.accentDark, 0.35))
    bg.addColorStop(0.6, C.inkSoft)
    bg.addColorStop(1, C.ink)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    bokeh(ctx, C, w, h, 17, 40)

    const bw = w - PAD * 2
    const bh = Math.round(h * 0.44)
    const by = PAD + 60
    withShadow(ctx, rgba(C.accent, 0.85), 90, 0, () => {
      ctx.fillStyle = C.ink
      roundRect(ctx, PAD, by, bw, bh, 36)
      ctx.fill()
    })
    ctx.save()
    roundRect(ctx, PAD, by, bw, bh, 36)
    ctx.clip()
    drawCover(ctx, photo, PAD, by, bw, bh, transform)
    ctx.restore()
    ctx.strokeStyle = metal(by, by + bh)
    ctx.lineWidth = 6
    roundRect(ctx, PAD, by, bw, bh, 36)
    ctx.stroke()
  } else if (design === 'polaroid') {
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, C.inkSoft)
    bg.addColorStop(1, C.ink)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    bokeh(ctx, C, w, h * 0.8, 29, 26)
    confetti(ctx, C, w, h * 0.5, 33, 30)

    // A print laid on the table, very slightly askew.
    const cw = w - PAD * 2 - 30
    const ch = Math.round(h * 0.44)
    const cxp = (w - cw) / 2
    const cyp = PAD + 40
    ctx.save()
    ctx.translate(w / 2, cyp + ch / 2)
    ctx.rotate(-0.028)
    ctx.translate(-w / 2, -(cyp + ch / 2))
    withShadow(ctx, 'rgba(0,0,0,0.7)', 46, 16, () => {
      ctx.fillStyle = '#FBFAF6'
      roundRect(ctx, cxp, cyp, cw, ch, 10)
      ctx.fill()
    })
    const inset = 26
    const pw = cw - inset * 2
    const ph = ch - inset - 104 // deep lower margin, as a real print has
    ctx.save()
    roundRect(ctx, cxp + inset, cyp + inset, pw, ph, 4)
    ctx.clip()
    drawCover(ctx, photo, cxp + inset, cyp + inset, pw, ph, transform)
    ctx.restore()
    ctx.restore()
  } else if (design === 'ribbon') {
    const photoH = Math.round(h * 0.5)
    drawCover(ctx, photo, 0, 0, w, photoH, transform)
    const bg = ctx.createLinearGradient(0, photoH, 0, h)
    bg.addColorStop(0, C.inkSoft)
    bg.addColorStop(1, C.ink)
    ctx.fillStyle = bg
    ctx.fillRect(0, photoH, w, h - photoH)
    const fade = ctx.createLinearGradient(0, photoH - 220, 0, photoH)
    fade.addColorStop(0, rgba(C.ink, 0))
    fade.addColorStop(1, rgba(C.ink, 0.9))
    ctx.fillStyle = fade
    ctx.fillRect(0, photoH - 220, w, 220)

    ctx.save()
    ctx.translate(w / 2, photoH)
    ctx.rotate(-0.055)
    ctx.fillStyle = metal(-46, 46)
    ctx.fillRect(-w, -40, w * 2, 80)
    ctx.fillStyle = rgba(C.ink, 0.22)
    ctx.fillRect(-w, 22, w * 2, 18)
    ctx.restore()
  } else if (design === 'ivory') {
    ctx.fillStyle = C.lightGround
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = C.accentDeep
    ctx.lineWidth = 3
    roundRect(ctx, 40, 40, w - 80, h - 80, 18)
    ctx.stroke()
    ctx.strokeStyle = rgba(C.accentDeep, 0.45)
    ctx.lineWidth = 1.5
    roundRect(ctx, 56, 56, w - 112, h - 112, 12)
    ctx.stroke()

    const bw = w - PAD * 2 - 24
    const bh = Math.round(h * 0.43)
    const bx = (w - bw) / 2
    const by = PAD + 52
    ctx.save()
    roundRect(ctx, bx, by, bw, bh, 20)
    ctx.clip()
    drawCover(ctx, photo, bx, by, bw, bh, transform)
    ctx.restore()
    ctx.strokeStyle = C.accentDeep
    ctx.lineWidth = 5
    roundRect(ctx, bx, by, bw, bh, 20)
    ctx.stroke()
  } else if (design === 'band') {
    const photoH = Math.round(h * 0.49)
    drawCover(ctx, photo, 0, 0, w, photoH, transform)
    const fade = ctx.createLinearGradient(0, photoH - 180, 0, photoH)
    fade.addColorStop(0, rgba(C.ink, 0))
    fade.addColorStop(1, rgba(C.ink, 0.85))
    ctx.fillStyle = fade
    ctx.fillRect(0, photoH - 180, w, 180)
    const bg = ctx.createLinearGradient(0, photoH, 0, h)
    bg.addColorStop(0, C.inkSoft)
    bg.addColorStop(1, C.ink)
    ctx.fillStyle = bg
    ctx.fillRect(0, photoH, w, h - photoH)
    ctx.fillStyle = metal(photoH, photoH + 12)
    ctx.fillRect(0, photoH - 6, w, 12)
    bokeh(ctx, C, w, photoH, 9, 18)
  } else {
    /* 'foil' — arched window on a lit ground. The default. */
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, rgba(C.accentDark, 0.22))
    bg.addColorStop(0.5, C.inkSoft)
    bg.addColorStop(1, C.ink)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    bokeh(ctx, C, w, h, 3, 30)
    confetti(ctx, C, w, h * 0.55, 13, 36)

    const bw = w - PAD * 2
    const bh = Math.round(h * 0.45)
    const by = PAD + 26
    withShadow(ctx, 'rgba(0,0,0,0.75)', 50, 18, () => {
      ctx.fillStyle = C.ink
      archRect(ctx, PAD, by, bw, bh, 40)
      ctx.fill()
    })
    ctx.save()
    archRect(ctx, PAD, by, bw, bh, 40)
    ctx.clip()
    drawCover(ctx, photo, PAD, by, bw, bh, transform)
    ctx.restore()
    ctx.strokeStyle = metal(by, by + bh)
    ctx.lineWidth = 10
    archRect(ctx, PAD, by, bw, bh, 40)
    ctx.stroke()
    ctx.strokeStyle = rgba(C.accentLight, 0.5)
    ctx.lineWidth = 2
    archRect(ctx, PAD + 16, by + 16, bw - 32, bh - 32, 28)
    ctx.stroke()
  }

  /* ---- Type stack, drawn bottom-up ----
     Worst case (QR + scan + site + credit + sender + logo + ornament +
     name + two greeting lines) is about 890px at story height. Every
     photo window above is sized so the greeting clears it. If you add
     a design, keep its photo ending above ~54% of the height. */
  let y = h - PAD

  if (qr) {
    /*
      The QR is the link. The printed URL beneath it is for people who
      would rather type it. Neither is tappable — an image has no link
      layer — so if you need a live link, put the URL in the share
      caption too, where WhatsApp does linkify it.
    */
    const qs = 130
    const box = qs + 20
    const bx = (w - box) / 2
    ctx.fillStyle = '#FFFFFF'
    roundRect(ctx, bx, y - box, box, box, 14)
    ctx.fill()
    if (light) {
      ctx.strokeStyle = rgba(C.accentDeep, 0.5)
      ctx.lineWidth = 2
      roundRect(ctx, bx, y - box, box, box, 14)
      ctx.stroke()
    }
    ctx.drawImage(qr, bx + 10, y - box + 10, qs, qs)
    y -= box + 14

    if (c.scan) {
      ctx.fillStyle = MUTED
      ctx.font = micro(24)
      ctx.fillText(c.scan, w / 2, y)
      y -= 44
    }
  }

  if (brand.social) {
    ctx.fillStyle = MUTED
    ctx.font = micro(26)
    ctx.fillText(brand.social, w / 2, y)
    y -= 46
  }

  /* Site copy only (not in the original kit): no gap when there is no line. */
  if (brand.site) {
    ctx.fillStyle = TEXT
    ctx.font = microBold(44)
    ctx.fillText(brand.site, w / 2, y)
    y -= 58
  } else {
    y -= 14
  }

  if (from.trim()) {
    /* A shop is sending it: the shop is the sender and the brand takes
       a credit. Kept small on purpose — it is a credit line, not a
       second brand competing with the shop's own name. */
    if (c.credit) {
      ctx.fillStyle = MUTED
      ctx.font = micro(24)
      ctx.fillText(c.credit, w / 2, y)
      y -= 54
    }
    const fromSize = fitText(ctx, from.trim(), w - PAD * 2, 60, disp)
    ctx.font = disp(fromSize)
    ctx.fillStyle = metal(y - fromSize, y + 8)
    ctx.fillText(from.trim(), w / 2, y)
    y -= fromSize + 30
  } else if (c.from) {
    /* Site copy only (not in the original kit): an optional word before the
       name, "From", in plain ink so it stands apart from the foil. */
    const label = c.fromLabel ? `${c.fromLabel} ` : ''
    const size = fitText(ctx, label + c.from, w - PAD * 2, 48, disp)
    ctx.font = disp(size)
    const labelW = ctx.measureText(label).width
    const left = (w - labelW - ctx.measureText(c.from).width) / 2
    ctx.textAlign = 'left'
    ctx.fillStyle = TEXT
    ctx.fillText(label, left, y)
    ctx.fillStyle = metal(y - size, y + 8)
    ctx.fillText(c.from, left + labelW, y)
    ctx.textAlign = 'center'
    y -= size + 24
  }

  if (logo) {
    /*
      If the logo artwork is opaque on a dark ground (onDarkOnly), it has
      no transparency to composite and would otherwise leave a visible
      rectangle. 'lighten' takes the per-channel maximum, so the dark
      ground keeps whatever is behind it while the bright marks paint
      over — making it vanish against any dark background.

      On a light design there is nothing dark to vanish into, so the mark
      gets its own dark pill: 'lighten' against cream is a no-op and the
      logo would disappear completely.

      A logo with real transparency should set onDarkOnly: false and is
      drawn normally.
    */
    const onDarkOnly = brand.logo.onDarkOnly !== false
    const logoH = 84
    const logoW = Math.round(logoH * (brand.logo.width / brand.logo.height))
    const lx = (w - logoW) / 2
    if (light && onDarkOnly) {
      ctx.fillStyle = C.ink
      roundRect(ctx, lx - 26, y - logoH - 16, logoW + 52, logoH + 32, 18)
      ctx.fill()
    }
    ctx.save()
    if (onDarkOnly) ctx.globalCompositeOperation = 'lighten'
    ctx.drawImage(logo, lx, y - logoH, logoW, logoH)
    ctx.restore()
    y -= logoH + (light && onDarkOnly ? 46 : 28)
  }

  ornament(ctx, w / 2, y, 300, light ? C.accentDeep : C.accent)
  y -= 52

  if (name.trim()) {
    const s = fitText(ctx, name.trim(), w - PAD * 2, 116, disp)
    ctx.font = disp(s)
    if (light) {
      ctx.fillStyle = C.ink
      ctx.fillText(name.trim(), w / 2, y)
    } else {
      withShadow(ctx, rgba(C.accent, 0.45), 34, 0, () => {
        ctx.fillStyle = C.paper
        ctx.fillText(name.trim(), w / 2, y)
      })
    }
    y -= s + 24
  }

  /*
    The greeting.

    Latin may be uppercased in the copy. Devanagari NEVER is — it has no
    case — and it must never be letter-spaced either, because that
    splits conjuncts (जोडाक्षरे) and detaches matras. Hence the taller
    line height for non-Latin scripts and no tracking anywhere here.
  */
  if (c.greet) {
    const greetMax = w - PAD * 2
    const nonLatin = lang !== 'en'
    const gs = fitText(ctx, c.greet, greetMax, nonLatin ? 76 : 90, disp)
    ctx.font = disp(gs)
    const lines = wrapLines(ctx, c.greet, greetMax, 2)
    const lineH = Math.round(gs * (nonLatin ? 1.38 : 1.14))
    for (let i = lines.length - 1; i >= 0; i--) {
      const ly = y
      withShadow(ctx, light ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.6)', 18, 3, () => {
        ctx.fillStyle = metal(ly - gs * 0.8, ly + gs * 0.18)
        ctx.fillText(lines[i], w / 2, ly)
      })
      y -= lineH
    }
  }

  return canvas
}

/** Canvas → Blob, for download and for the share sheet. */
export function cardToBlob(canvas, quality = 0.92) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

export function cardFileName(brandId, name) {
  const slug = (name || 'card').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${brandId || 'card'}-${slug || 'card'}.jpg`
}

/**
 * Download helper.
 * @returns {Promise<boolean>} false if the canvas produced nothing.
 */
export async function downloadCard(canvas, filename) {
  const blob = await cardToBlob(canvas)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  return true
}

/** True when this browser can share image files at all. */
export function canShareFiles() {
  try {
    const probe = new File([new Blob(['x'])], 'x.jpg', { type: 'image/jpeg' })
    return Boolean(navigator.canShare?.({ files: [probe] }))
  } catch {
    return false
  }
}

/**
 * Open the share sheet.
 *
 * `text` is where a LIVE link belongs: WhatsApp linkifies a URL in the
 * message body, which is the only tappable link this can produce. The
 * QR drawn on the card covers everyone it is forwarded to afterwards.
 */
export async function shareCard(canvas, filename, text) {
  const blob = await cardToBlob(canvas)
  if (!blob) return false
  const file = new File([blob], filename, { type: 'image/jpeg' })
  try {
    await navigator.share({ files: [file], ...(text ? { text } : {}) })
    return true
  } catch {
    return false // dismissed, or unsupported
  }
}
