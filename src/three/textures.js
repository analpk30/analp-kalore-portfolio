import * as THREE from 'three'

// Textures are drawn procedurally on canvases; the two screens composite the user's own images.

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function toTexture(c, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...repeat)
  }
  return t
}

// Simple seeded RNG so textures look identical on every load.
function rng(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

export function woodTexture() {
  const [c, g] = canvas(1024, 512)
  const r = rng(7)
  g.fillStyle = '#4a2a1a'
  g.fillRect(0, 0, 1024, 512)
  // long horizontal grain lines
  for (let i = 0; i < 220; i++) {
    const y = r() * 512
    const amp = 2 + r() * 6
    const freq = 0.004 + r() * 0.01
    const light = r() > 0.5
    g.strokeStyle = light ? `rgba(120,70,45,${0.15 + r() * 0.25})` : `rgba(30,14,8,${0.15 + r() * 0.3})`
    g.lineWidth = 0.5 + r() * 2.5
    g.beginPath()
    for (let x = 0; x <= 1024; x += 8) {
      const yy = y + Math.sin(x * freq + i) * amp
      x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy)
    }
    g.stroke()
  }
  // a few knots
  for (let k = 0; k < 3; k++) {
    const x = r() * 1024
    const y = r() * 512
    for (let j = 0; j < 8; j++) {
      g.strokeStyle = `rgba(35,16,8,${0.25 - j * 0.025})`
      g.beginPath()
      g.ellipse(x, y, 10 + j * 9, 3 + j * 3, 0, 0, Math.PI * 2)
      g.stroke()
    }
  }
  return toTexture(c)
}

export function keyboardTexture() {
  const [c, g] = canvas(1024, 720)
  g.fillStyle = '#8d9096'
  g.fillRect(0, 0, 1024, 720)
  // key well
  g.fillStyle = '#17181b'
  g.beginPath()
  g.roundRect(70, 50, 884, 380, 14)
  g.fill()
  const rows = [14, 14, 13, 12, 11]
  const kh = 58
  rows.forEach((n, row) => {
    const kw = (860 - (n - 1) * 8) / n
    for (let i = 0; i < n; i++) {
      g.fillStyle = '#26282d'
      g.beginPath()
      g.roundRect(82 + i * (kw + 8), 62 + row * (kh + 16), kw, kh, 6)
      g.fill()
    }
  })
  // trackpad
  g.fillStyle = '#80838a'
  g.strokeStyle = '#6c6f75'
  g.lineWidth = 3
  g.beginPath()
  g.roundRect(330, 465, 364, 220, 16)
  g.fill()
  g.stroke()
  return toTexture(c)
}

// Soft glowing rounded-rect outline, used for the cyan "landing markers".
export function glowOutlineTexture(color = '#38e1ff') {
  const [c, g] = canvas(512, 512)
  g.shadowColor = color
  g.strokeStyle = color
  for (const [blur, width, alpha] of [
    [40, 10, 0.5],
    [18, 6, 0.8],
    [4, 3, 1],
  ]) {
    g.shadowBlur = blur
    g.lineWidth = width
    g.globalAlpha = alpha
    g.beginPath()
    g.roundRect(50, 50, 412, 412, 18)
    g.stroke()
  }
  // faint inner fill + corner ticks for a hologram feel
  g.globalAlpha = 0.12
  g.shadowBlur = 0
  g.fillStyle = color
  g.fillRect(56, 56, 400, 400)
  g.globalAlpha = 0.9
  g.lineWidth = 4
  const t = 46
  for (const [x, y, dx, dy] of [
    [80, 80, 1, 1],
    [432, 80, -1, 1],
    [80, 432, 1, -1],
    [432, 432, -1, -1],
  ]) {
    g.beginPath()
    g.moveTo(x + dx * t, y)
    g.lineTo(x, y)
    g.lineTo(x, y + dy * t)
    g.stroke()
  }
  return toTexture(c)
}

export function speakerGrillTexture() {
  const [c, g] = canvas(512, 256)
  g.fillStyle = '#e9e9ec'
  g.fillRect(0, 0, 512, 256)
  // woven fabric look
  for (let y = 0; y < 256; y += 3) {
    g.fillStyle = `rgba(0,0,0,${y % 6 === 0 ? 0.05 : 0.025})`
    g.fillRect(0, y, 512, 1)
  }
  for (let x = 0; x < 512; x += 3) {
    g.fillStyle = 'rgba(0,0,0,0.03)'
    g.fillRect(x, 0, 1, 256)
  }
  return toTexture(c)
}

// Soft warm wash that hangs below the lamp bar once it is switched on.
// Radial falloff from the top-centre so the plane never shows a hard edge.
export function lampGlowTexture() {
  const [c, g] = canvas(256, 256)
  g.translate(128, 0)
  g.scale(1, 1.6)
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 128)
  grad.addColorStop(0, 'rgba(255,214,160,0.9)')
  grad.addColorStop(0.2, 'rgba(255,200,140,0.4)')
  grad.addColorStop(0.6, 'rgba(255,190,120,0.1)')
  grad.addColorStop(1, 'rgba(255,190,120,0)')
  g.fillStyle = grad
  g.fillRect(-128, 0, 256, 160)
  return toTexture(c)
}

/* ───────────── Normal maps (procedural) ─────────────
   Everything is drawn as a greyscale height field, then converted to a tangent-space
   normal map with a Sobel filter. Small, tileable, and generated once at startup. */

function heightToNormal(heightCanvas, strength = 2) {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data
  const [c, g] = canvas(w, h)
  const out = g.createImageData(w, h)
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255 // wraps, so the map tiles
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * strength
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const i = (y * w + x) * 4
      out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255
      out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255
      out.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255
      out.data[i + 3] = 255
    }
  }
  g.putImageData(out, 0, 0)
  return toTexture(c, { srgb: false })
}

const tiled = (t, rx, ry) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  return t
}

// fine horizontal streaks: brushed / anodised aluminium
export function brushedNormal() {
  const [c, g] = canvas(256, 256)
  const r = rng(11)
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) {
    const v = 100 + r() * 56
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(r() * 256 - 40, r() * 256, 40 + r() * 160, 1)
  }
  return tiled(heightToNormal(c, 0.6), 4, 4)
}

// woven knit for speaker fabric
export function fabricNormal() {
  const [c, g] = canvas(128, 128)
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      // alternating over/under threads
      const a = Math.sin((x / 128) * Math.PI * 32) * 0.5 + 0.5
      const b = Math.sin((y / 128) * Math.PI * 32) * 0.5 + 0.5
      const v = (((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? a : b) * 200 + 28) | 0
      g.fillStyle = `rgb(${v},${v},${v})`
      g.fillRect(x, y, 1, 1)
    }
  }
  return heightToNormal(c, 1.6)
}

// subtle grain relief for the walnut slab (from the same seeded grain as the colour map)
export function woodNormal() {
  const [c, g] = canvas(512, 256)
  const r = rng(7)
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 160; i++) {
    const y = r() * 256
    const amp = 1 + r() * 3
    const freq = 0.008 + r() * 0.02
    const v = r() > 0.5 ? 150 : 100
    g.strokeStyle = `rgb(${v},${v},${v})`
    g.lineWidth = 0.5 + r() * 1.5
    g.beginPath()
    for (let x = 0; x <= 512; x += 6) {
      const yy = y + Math.sin(x * freq + i) * amp
      x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy)
    }
    g.stroke()
  }
  return heightToNormal(c, 0.8)
}

// fine fibres for the felt desk mat
export function feltNormal() {
  const [c, g] = canvas(256, 256)
  const r = rng(5)
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const v = 90 + r() * 80
    g.strokeStyle = `rgba(${v},${v},${v},0.7)`
    g.lineWidth = 0.6
    const x = r() * 256
    const y = r() * 256
    const a = r() * Math.PI
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5)
    g.stroke()
  }
  return tiled(heightToNormal(c, 1.2), 3, 1.5)
}

// knurled grip for knobs and scroll wheels
export function knurlNormal() {
  const [c, g] = canvas(64, 64)
  for (let x = 0; x < 64; x++) {
    const v = (Math.sin((x / 64) * Math.PI * 24) * 0.5 + 0.5) * 255
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(x, 0, 1, 64)
  }
  return heightToNormal(c, 2)
}

/* ───────────── MacBook Air display ─────────────
   The user's Earth wallpaper (cropped clean: no icons or personal items) with a macOS-style
   menu bar, the camera notch, and a dock of generic app tiles drawn on top.
   Returns immediately with a dark frame; the wallpaper paints in once the image loads. */
export function macbookScreenTexture(src = '/textures/macbook-wallpaper.jpg') {
  const W = 1280
  const H = 832 // 2560 × 1664 aspect
  const [c, g] = canvas(W, H)
  const tex = toTexture(c)

  const drawChrome = () => {
    // menu bar (transparent over the dark sky, like the reference)
    g.fillStyle = 'rgba(0,0,0,0.18)'
    g.fillRect(0, 0, W, 26)
    g.fillStyle = '#f2f2f2'
    g.font = '600 15px -apple-system, "SF Pro Text", Inter, Helvetica, Arial, sans-serif'
    g.textBaseline = 'middle'
    let x = 18
    for (const [label, bold] of [['Finder', true], ['File'], ['Edit'], ['View'], ['Go'], ['Window'], ['Help']]) {
      g.font = `${bold ? 700 : 500} 15px -apple-system, "SF Pro Text", Inter, Helvetica, Arial, sans-serif`
      g.fillText(label, x, 14)
      x += g.measureText(label).width + 20
    }
    // status items on the right: wifi, battery, clock
    g.font = '500 15px -apple-system, "SF Pro Text", Inter, Helvetica, Arial, sans-serif'
    g.textAlign = 'right'
    g.fillText('Fri 9:41', W - 16, 14)
    g.textAlign = 'left'
    g.strokeStyle = '#f2f2f2'
    g.lineWidth = 1.5
    g.strokeRect(W - 128, 8, 24, 12) // battery
    g.fillStyle = '#f2f2f2'
    g.fillRect(W - 126, 10, 18, 8)
    g.fillRect(W - 103, 12, 2, 4)
    for (let i = 0; i < 3; i++) {
      // wifi arcs
      g.beginPath()
      g.arc(W - 150, 20, 4 + i * 4, Math.PI * 1.25, Math.PI * 1.75)
      g.stroke()
    }

    // camera notch with rounded lower corners
    g.fillStyle = '#000'
    g.beginPath()
    g.roundRect(W / 2 - 95, -12, 190, 40, 10)
    g.fill()

    // dock: frosted panel with generic, unbranded app tiles
    const n = 13
    const tile = 46
    const gap = 9
    const dw = n * (tile + gap) + gap + 18
    const dx = (W - dw) / 2
    const dy = H - tile - 26
    g.fillStyle = 'rgba(40,44,52,0.55)'
    g.strokeStyle = 'rgba(255,255,255,0.18)'
    g.lineWidth = 1
    g.beginPath()
    g.roundRect(dx, dy, dw, tile + 18, 18)
    g.fill()
    g.stroke()
    const hues = [205, 8, 140, 45, 265, 190, 330, 25, 160, 220, 0, 285, 210]
    for (let i = 0; i < n; i++) {
      const tx = dx + 9 + gap + i * (tile + gap) + (i > 9 ? 12 : 0) // separator gap before the last group
      const grad = g.createLinearGradient(0, dy + 9, 0, dy + 9 + tile)
      grad.addColorStop(0, `hsl(${hues[i]} 75% 62%)`)
      grad.addColorStop(1, `hsl(${hues[i]} 70% 42%)`)
      g.fillStyle = grad
      g.beginPath()
      g.roundRect(tx, dy + 9, tile, tile, 11)
      g.fill()
      g.fillStyle = 'rgba(255,255,255,0.85)' // simple glyph
      g.beginPath()
      if (i % 3 === 0) g.arc(tx + tile / 2, dy + 9 + tile / 2, 9, 0, Math.PI * 2)
      else if (i % 3 === 1) g.roundRect(tx + 14, dy + 23, tile - 28, tile - 28, 4)
      else g.roundRect(tx + 12, dy + 27, tile - 24, 6, 3)
      g.fill()
    }
    // separator
    g.fillStyle = 'rgba(255,255,255,0.25)'
    g.fillRect(dx + 9 + gap + 10 * (tile + gap) + 1, dy + 14, 1, tile + 4)
    tex.needsUpdate = true
  }

  g.fillStyle = '#02040a'
  g.fillRect(0, 0, W, H)
  drawChrome()
  const img = new Image()
  img.onload = () => {
    g.drawImage(img, 0, 0, W, H)
    drawChrome()
  }
  img.src = src
  return tex
}

// "BenQ" wordmark for the back of the monitor (transparent background)
export function benqLogoTexture(color = '#2b2e36') {
  const [c, g] = canvas(512, 160)
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '800 118px "Helvetica Neue", Helvetica, Arial, sans-serif'
  g.fillText('BenQ', 256, 86)
  return toTexture(c)
}

/* ───────────── Monitor display: code typing in ─────────────
   The user's editor screenshot. When the monitor wakes, the code in the editor pane types
   itself in line by line; when typing finishes the screen is exactly the screenshot.
   Layout numbers are for that 1920×1080 screenshot (VS Code, 18 px line height):
   if the image is swapped for one with a different layout, update CODE_LAYOUT. */
export const CODE_LAYOUT = {
  src: '/textures/monitor-code.jpg',
  w: 1920, // source image size the numbers below refer to
  top: 90, // top of line 1
  lineH: 18,
  lines: 33,
  x0: 365, // left of the code column (line numbers stay visible)
  x1: 1482, // right edge of the editor pane (minimap starts after this)
  bgX: 1478, // a column of pure editor background (keeps the current-line highlight)
  charW: 7.2, // monospace advance: text appears whole characters at a time
}

export function codeScreenTexture(layout = CODE_LAYOUT) {
  const W = 1280
  const H = 720
  const [c, g] = canvas(W, H)
  const tex = toTexture(c)
  let img = null
  let k = 1 // canvas px per source px
  let lines = [] // per line: { y, w } with w = typed width in source px
  let total = 0
  let drawnStep = -1
  let progress = 1

  // measure where each code line's text ends (pixels that differ from the row background)
  function measure() {
    const { top, lineH, x0, x1, bgX } = layout
    const [mc, mg] = canvas(x1 - x0 + 1, layout.lines * lineH)
    mg.drawImage(img, x0, top, mc.width, mc.height, 0, 0, mc.width, mc.height)
    const d = mg.getImageData(0, 0, mc.width, mc.height).data
    const bgCol = bgX - x0
    lines = []
    for (let i = 0; i < layout.lines; i++) {
      let right = 0
      for (let y = i * lineH + 2; y < (i + 1) * lineH - 2; y++) {
        const row = y * mc.width
        const b = (row + bgCol) * 4
        for (let x = bgCol - 4; x > right; x--) {
          const p = (row + x) * 4
          if (Math.abs(d[p] - d[b]) + Math.abs(d[p + 1] - d[b + 1]) + Math.abs(d[p + 2] - d[b + 2]) > 60) {
            right = x
            break
          }
        }
      }
      // blank lines still cost a beat (the "Enter" key), so the rhythm stays natural
      const w = right ? right + 3 : 0
      lines.push({ y: top + i * lineH, w, cost: Math.max(w, layout.charW * 3) })
    }
    total = lines.reduce((s, l) => s + l.cost, 0)
  }

  function draw() {
    if (!img) return
    const { lineH, x0, x1, bgX, charW } = layout
    g.drawImage(img, 0, 0, W, H)
    if (progress >= 1) return
    // blank the editor pane, then re-reveal what's been "typed"
    let budget = progress * total
    let caret = null
    for (const l of lines) {
      const y = l.y * k
      const h = lineH * k
      g.drawImage(img, bgX, l.y, 1, lineH, x0 * k, y, (x1 - x0) * k, h) // stretched background column
      if (budget <= 0) continue
      // partial line: whole characters only (text starts 6 px into the code column)
      const shown = budget >= l.cost ? l.w : Math.max(0, 6 + Math.floor(((budget / l.cost) * l.w - 6) / charW) * charW)
      if (shown > 0) g.drawImage(img, x0, l.y, shown, lineH, x0 * k, y, shown * k, h)
      if (budget < l.cost) caret = { x: (x0 + Math.max(6, shown)) * k, y: y + 2 * k, h: h - 4 * k }
      budget -= l.cost
    }
    if (caret) {
      g.fillStyle = '#d4d4d4'
      g.fillRect(caret.x, caret.y, Math.max(1.5, 2 * k), caret.h)
    }
  }

  // 0 → 1; redraws (and re-uploads) only when the visible text actually changes
  function setProgress(p) {
    progress = Math.min(1, Math.max(0, p))
    const step = progress >= 1 ? 1e9 : Math.floor(progress * 120)
    if (step === drawnStep || !img) return
    drawnStep = step
    draw()
    tex.needsUpdate = true
  }

  g.fillStyle = '#16191d'
  g.fillRect(0, 0, W, H)
  const im = new Image()
  im.onload = () => {
    img = im
    k = W / layout.w
    measure()
    drawnStep = -1
    setProgress(progress)
  }
  im.src = layout.src
  return { texture: tex, setProgress }
}

// fine vertical ribs moulded into the monitor's rear shell and stand (BenQ GW2490T)
export function ribbedNormal() {
  const [c, g] = canvas(64, 8)
  for (let x = 0; x < 64; x++) {
    const v = (Math.sin((x / 64) * Math.PI * 2 * 8) * 0.5 + 0.5) * 255
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(x, 0, 1, 8)
  }
  return heightToNormal(c, 0.35)
}

// embossed (tone-on-tone) wordmark: a soft height field turned into a normal map
export function benqEmbossNormal() {
  const [c, g] = canvas(512, 160)
  g.fillStyle = '#000'
  g.fillRect(0, 0, 512, 160)
  g.filter = 'blur(2.5px)'
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '800 118px "Helvetica Neue", Helvetica, Arial, sans-serif'
  g.fillText('BenQ', 256, 86)
  return heightToNormal(c, 1.4)
}

// rear I/O: HDMI, DisplayPort, USB-C, USB-A ×2, audio, power, on a black recessed panel
export function monitorPortsTexture() {
  const [c, g] = canvas(400, 160)
  g.fillStyle = '#0c0d0f'
  g.fillRect(0, 0, 400, 160)
  const port = (x, y, w, h, r, shell = '#3a3d42', hole = '#020203') => {
    g.fillStyle = shell
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
    g.fillStyle = hole
    g.beginPath()
    g.roundRect(x + 3, y + 3, w - 6, h - 6, Math.max(1, r - 2))
    g.fill()
  }
  port(22, 62, 36, 36, 18) // power
  port(78, 66, 62, 26, 4) // HDMI
  port(156, 66, 62, 26, 4) // DisplayPort
  port(234, 68, 40, 20, 10) // USB-C
  port(290, 50, 36, 22, 3) // USB-A
  port(290, 86, 36, 22, 3) // USB-A
  port(344, 66, 26, 26, 13) // audio
  return toTexture(c)
}
