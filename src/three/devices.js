import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ParametricGeometry } from 'three/examples/jsm/geometries/ParametricGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mat, screenMaterial } from './materials'
import { lampGlowTexture, macbookScreenTexture, benqLogoTexture, benqEmbossNormal, codeScreenTexture, monitorPortsTexture } from './textures'

/*
 * Detailed procedural devices.
 * Conventions: metres; each model's origin at its bottom-centre; front faces +Z.
 * Every builder exposes the same `userData` hooks the animation drives, so a Blender/GLB
 * model with matching named parts can replace any of them (see scene/modelConfig.js).
 */

/* ───────── helpers ───────── */
function place(mesh, x = 0, y = 0, z = 0) {
  mesh.position.set(x, y, z)
  return mesh
}
const rbox = (w, h, d, r, material, x, y, z, seg = 3) =>
  place(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999), material), x, y, z)
const cyl = (rt, rb, h, material, seg = 32) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material)

function roundedRect(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}
const panel = (w, h, r, material) => new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(w, h, r), 6), material)

// Flat slab with large rounded corners in plan view and a small edge bevel (RoundedBoxGeometry
// can't do this: its corner radius is capped by the thickness). Bottom at y = 0, centred in x/z.
function slab(w, d, h, cornerR, bevel, material) {
  const geo = new THREE.ExtrudeGeometry(roundedRect(w - 2 * bevel, d - 2 * bevel, cornerR - bevel), {
    depth: h - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 12,
  })
  geo.rotateX(-Math.PI / 2) // extrude along +Y
  geo.translate(0, bevel, 0)
  return new THREE.Mesh(geo, material)
}

/* ───────── Monitor: BenQ GW2490T-series (white) ───────── */
// Reference: the user's rear photo. White matte housing with fine vertical ribs and a thin
// charcoal front frame; tone-on-tone embossed BenQ wordmark up top; a smooth VESA plate with
// the round hinge mount; black recessed I/O below it; a ribbed rectangular column with an oval
// cable hole, standing on a flat, chamfered (hexagonal) white foot.
// Sizes are the real monitor scaled ×1.22 to keep the desk's established proportions.
export const MONITOR = {
  base: { w: 0.25, d: 0.19, h: 0.012 },
  column: { w: 0.075, d: 0.032, h: 0.43, z: -0.07 }, // at the foot's rear
  panel: { w: 0.66, h: 0.39, y: 0.33, z: -0.02 },
}

// Polygon with rounded corners (quadratic fillets of radius r), as a Shape.
function roundedPolygon(pts, r) {
  const s = new THREE.Shape()
  const n = pts.length
  const at = (i) => pts[(i + n) % n]
  const toward = (a, b, d) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const t = Math.min(d, len / 2) / len
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }
  for (let i = 0; i < n; i++) {
    const p = at(i)
    const a = toward(p, at(i - 1), r)
    const b = toward(p, at(i + 1), r)
    if (i === 0) s.moveTo(...a)
    else s.lineTo(...a)
    s.quadraticCurveTo(p[0], p[1], ...b)
  }
  s.closePath()
  return s
}

// The stand's foot lands first; the monitor then docks onto it.
export function createMonitorBase() {
  const { w, d, h } = MONITOR.base
  const cf = 0.05 // front chamfers
  const cr = 0.03 // rear chamfers
  // shape y → world −z after the rotation below, so −d/2 is the front edge
  const pts = [
    [-w / 2 + cf, -d / 2],
    [w / 2 - cf, -d / 2],
    [w / 2, -d / 2 + cf],
    [w / 2, d / 2 - cr],
    [w / 2 - cr, d / 2],
    [-w / 2 + cr, d / 2],
    [-w / 2, d / 2 - cr],
    [-w / 2, -d / 2 + cf],
  ]
  const bevel = 0.002
  const geo = new THREE.ExtrudeGeometry(roundedPolygon(pts, 0.012), {
    depth: h - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 3,
    curveSegments: 8,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, bevel, 0)
  const g = new THREE.Group()
  g.add(new THREE.Mesh(geo, mat.whitePlastic()))
  return g
}

export function createMonitor() {
  const g = new THREE.Group()
  const { base, column: C, panel: PN } = MONITOR
  const white = mat.whitePlastic()
  const dark = new THREE.MeshBasicMaterial({ color: 0x060607 })

  /* stand: swivel collar on the foot, ribbed column, oval cable hole on its back */
  const collar = cyl(0.03, 0.031, 0.005, white, 40)
  collar.position.set(0, base.h + 0.0025, C.z)
  g.add(collar)
  g.add(rbox(C.w, C.h, C.d, 0.006, mat.whitePlastic(C.w), 0, base.h + C.h / 2, C.z, 4))
  const holeRim = panel(0.019, 0.036, 0.0095, mat.charcoal())
  holeRim.rotation.y = Math.PI // faces the back
  holeRim.position.set(0, 0.085, C.z - C.d / 2 - 0.0003)
  g.add(holeRim)
  const hole = panel(0.014, 0.031, 0.007, dark)
  hole.rotation.y = Math.PI
  hole.position.set(0, 0.085, C.z - C.d / 2 - 0.0005)
  g.add(hole)

  /* panel (P-local: origin at the front frame's centre, front = +Z) */
  const P = new THREE.Group()
  P.position.set(0, PN.y, PN.z)
  // thin charcoal front frame, white ribbed rear shell, and a deeper electronics bulge
  P.add(rbox(PN.w, PN.h, 0.008, 0.0035, mat.charcoal(), 0, 0, 0, 3))
  P.add(rbox(PN.w - 0.004, PN.h - 0.004, 0.01, 0.0045, mat.whitePlastic(PN.w), 0, 0, -0.008, 3))
  P.add(rbox(0.44, 0.27, 0.014, 0.007, mat.whitePlastic(0.44), 0, -0.035, -0.016, 4))

  // embossed BenQ wordmark: barely lighter than the shell, relief from a normal map
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.031),
    new THREE.MeshPhysicalMaterial({
      color: 0xc4c4c2, // a shade darker than the shell, like a moulded wordmark catching shadow
      alphaMap: benqLogoTexture('#ffffff'),
      normalMap: benqEmbossNormal(),
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.5,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  )
  logo.rotation.y = Math.PI // readable from behind
  logo.position.set(0, 0.142, -0.0132)
  P.add(logo)

  // VESA plate with a fine seam, the round hinge mount and the stand's clip arm
  const seam = panel(0.137, 0.137, 0.006, mat.charcoal())
  seam.rotation.y = Math.PI
  seam.position.set(0, -0.012, -0.0232)
  P.add(seam)
  P.add(rbox(0.133, 0.133, 0.003, 0.004, white, 0, -0.012, -0.0235, 3))
  const disk = cyl(0.03, 0.03, 0.004, white, 40)
  disk.rotation.x = Math.PI / 2
  disk.position.set(0, 0.002, -0.027)
  P.add(disk)
  const columnFront = C.z - PN.z + C.d / 2 // P-local z of the column's front face
  const armLen = -0.029 - columnFront
  P.add(rbox(0.048, 0.05, armLen + 0.002, 0.004, white, 0, 0.002, (columnFront - 0.029) / 2, 3))
  // release latch under the mount
  const latch = rbox(0.016, 0.007, 0.002, 0.0015, white, 0, -0.064, -0.0255, 2)
  P.add(latch)
  const latchSlot = panel(0.01, 0.0022, 0.001, dark)
  latchSlot.rotation.y = Math.PI
  latchSlot.position.set(0, -0.0695, -0.0251)
  P.add(latchSlot)

  // black recessed I/O panel at the bottom of the bulge, left of the column
  P.add(rbox(0.1, 0.04, 0.006, 0.002, mat.powderBlack(), -0.035, -0.145, -0.021, 2))
  const ports = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.034), new THREE.MeshStandardMaterial({ map: monitorPortsTexture(), roughness: 0.6 }))
  ports.rotation.y = Math.PI
  ports.position.set(-0.035, -0.145, -0.0242)
  P.add(ports)

  // front: edge-to-edge glass with a thin black border; the code screen; reflection layer
  const glass = panel(PN.w - 0.002, PN.h - 0.002, 0.005, mat.glossBlack())
  glass.position.z = 0.0042
  P.add(glass)
  const code = codeScreenTexture()
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.642, 0.361), screenMaterial(code.texture))
  screen.position.set(0, 0.003, 0.0044)
  P.add(screen)
  const reflect = panel(PN.w - 0.002, PN.h - 0.002, 0.005, mat.screenGlass())
  reflect.position.z = 0.0046
  P.add(reflect)
  g.add(P)

  g.userData.screen = screen
  g.userData.setTyping = code.setProgress // 0 → 1: code types in (timeline-driven)
  return g
}

/* ───────── Laptop: Apple MacBook Air (13.6", M-series design) ───────── */
// Real proportions: 30.4 × 21.5 cm, ~11.3 mm closed, flat (no wedge), large plan-view corners.
export const LAPTOP = { W: 0.304, D: 0.215, base: 0.0077, lid: 0.0036 }
// MacBook Air finishes; pick one
const AIR_FINISHES = { silver: 0xd6d8db, spaceGray: 0x7b7e84, starlight: 0xe4d9c6, midnight: 0x2d3541 }
export const AIR_FINISH = 'silver'

function airAluminium() {
  return new THREE.MeshPhysicalMaterial({
    color: AIR_FINISHES[AIR_FINISH],
    metalness: 1,
    roughness: 0.36, // bead-blasted
    normalMap: mat.aluminium().normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
  })
}

export function createLaptop() {
  const g = new THREE.Group()
  const { W, D, base: T, lid: LT } = LAPTOP
  const alu = airAluminium()
  const corner = 0.0105

  g.add(slab(W, D, T, corner, 0.0012, alu))

  // keyboard: black well + 78 low-profile keys (one instanced draw call)
  const u = 0.01835 // key pitch
  const gap = 0.0028
  const kbBack = -D / 2 + 0.0125 // keyboard starts just in front of the hinge
  const well = new THREE.Mesh(new THREE.PlaneGeometry(15 * u + 0.002, 6 * u + 0.002), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.85 }))
  well.rotation.x = -Math.PI / 2
  well.position.set(0, T + 0.0001, kbBack + 3 * u)
  g.add(well)

  const rows = [
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], // esc, F1–F12, Touch ID (full-height function row)
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1, 1, 1, 1.25, 5.5, 1.25, 1, 'arrows'],
  ]
  const caps = []
  rows.forEach((row, r) => {
    const z = kbBack + r * u + u / 2
    let x = -7.5 * u
    for (const w of row) {
      if (w === 'arrows') {
        // inverted-T: ← (half height), ↑ over ↓, → (half height)
        const half = u / 2
        caps.push({ x: x + u / 2, z: z + half / 2, w: u - gap, d: half - gap / 2 })
        caps.push({ x: x + 1.5 * u, z: z - half / 2, w: u - gap, d: half - gap / 2 })
        caps.push({ x: x + 1.5 * u, z: z + half / 2, w: u - gap, d: half - gap / 2 })
        caps.push({ x: x + 2.5 * u, z: z + half / 2, w: u - gap, d: half - gap / 2 })
        x += 3 * u
        continue
      }
      caps.push({ x: x + (w * u) / 2, z, w: w * u - gap, d: u - gap })
      x += w * u
    }
  })
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.18), mat.keycap(), caps.length)
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  caps.forEach((c, i) => {
    m4.compose(new THREE.Vector3(c.x, T + 0.0006, c.z), q, new THREE.Vector3(c.w, 0.001, c.d))
    keys.setMatrixAt(i, m4)
  })
  g.add(keys)
  // Touch ID: the top-right key gets a subtle metal ring
  const touchId = new THREE.Mesh(new THREE.RingGeometry(0.0072, 0.0079, 40), mat.chrome())
  touchId.rotation.x = -Math.PI / 2
  touchId.position.set(-7.5 * u + 14.25 * u, T + 0.00115, kbBack + u / 2)
  g.add(touchId)

  // large Force Touch trackpad
  const pad = panel(0.134, 0.083, 0.006, new THREE.MeshPhysicalMaterial({ color: AIR_FINISHES[AIR_FINISH], metalness: 0.7, roughness: 0.26, clearcoat: 0.5 }))
  pad.rotation.x = -Math.PI / 2
  pad.position.set(0, T + 0.0002, D / 2 - 0.0075 - 0.0415)
  g.add(pad)
  // front thumb notch for opening the lid
  const notch = cyl(0.011, 0.011, 0.003, new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.6 }), 32)
  notch.rotation.x = Math.PI / 2
  notch.scale.set(1, 1, 0.3)
  notch.position.set(0, T - 0.0006, D / 2 - 0.0002)
  g.add(notch)
  // hinge: dark like the real Air's (a bright metal bar would catch the lamp and bloom)
  const barrel = cyl(0.0034, 0.0034, W - 0.05, new THREE.MeshStandardMaterial({ color: 0x1d1f23, metalness: 0.6, roughness: 0.6 }), 24)
  barrel.rotation.z = Math.PI / 2
  barrel.position.set(0, T, -D / 2 + 0.0035)
  g.add(barrel)

  // lid on its hinge: rotation.x = 0 closed, about -1.85 open
  const hinge = new THREE.Group()
  hinge.position.set(0, T, -D / 2)
  const lid = slab(W, D, LT, corner, 0.0011, alu)
  lid.position.z = D / 2
  hinge.add(lid)
  // inner face (faces -Y when closed): black glass with thin bezels, the display, reflections
  const face = (material, y) => {
    const p = panel(W - 0.0016, D - 0.0016, corner - 0.0008, material)
    p.rotation.x = Math.PI / 2
    p.position.set(0, y, D / 2)
    hinge.add(p)
  }
  face(mat.glossBlack(), -0.0002)
  const screenW = 0.289
  const screenH = 0.188 // 2560 × 1664
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMaterial(macbookScreenTexture()))
  screen.rotation.x = Math.PI / 2 // texture top → far edge of the lid (top of the display when open)
  screen.position.set(0, -0.0004, D - 0.0075 - screenH / 2)
  hinge.add(screen)
  face(mat.screenGlass(), -0.0006)
  g.add(hinge)

  g.userData.hinge = hinge
  g.userData.screen = screen
  return g
}

/* ───────── Speaker (cylindrical, fabric-wrapped) ───────── */
export function createSpeaker() {
  const g = new THREE.Group()
  const R = 0.058
  const L = 0.2
  const cy = R + 0.003 // sits on its rubber base strip

  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L - 0.016, 72, 1, true), mat.fabric())
  body.rotation.z = Math.PI / 2
  body.position.y = cy
  g.add(body)

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a40,
    emissive: new THREE.Color(0x6f7bff),
    emissiveIntensity: 3,
    roughness: 0.3,
    toneMapped: false,
  })
  for (const s of [-1, 1]) {
    const x = (s * L) / 2
    // rubberised bumper ring
    const bumper = new THREE.Mesh(new THREE.TorusGeometry(R - 0.004, 0.0085, 16, 72), mat.rubber())
    bumper.rotation.y = Math.PI / 2
    bumper.position.set(x - s * 0.008, cy, 0)
    g.add(bumper)
    // light ring just inside the bumper
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.016, 0.0032, 10, 72), glowMat)
    ring.rotation.y = Math.PI / 2
    ring.position.set(x - s * 0.006, cy, 0)
    g.add(ring)
    // passive radiator: rubber surround + satin dome
    const surround = cyl(R - 0.019, R - 0.019, 0.004, mat.rubber(), 48)
    surround.rotation.z = Math.PI / 2
    surround.position.set(x - s * 0.01, cy, 0)
    g.add(surround)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat.spaceGray())
    dome.scale.set(R * 0.5, 0.006, R * 0.5)
    dome.rotation.z = -s * (Math.PI / 2)
    dome.position.set(x - s * 0.008, cy, 0)
    g.add(dome)
  }

  // rubber control strip on top with − / + / power
  g.add(rbox(0.11, 0.004, 0.022, 0.0019, mat.rubber(), 0, cy + R - 0.0005, 0, 2))
  const btn = new THREE.MeshStandardMaterial({ color: 0x9ea2aa, roughness: 0.5 })
  g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.0012, 0.0018), btn), -0.03, cy + R + 0.0016, 0))
  g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.0012, 0.0018), btn), 0.03, cy + R + 0.0016, 0))
  g.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0012, 0.008), btn), 0.03, cy + R + 0.0016, 0))
  const power = cyl(0.0035, 0.0035, 0.0012, btn, 20)
  power.position.set(0, cy + R + 0.0016, 0)
  g.add(power)

  // flat rubber base strip so the cylinder doesn't roll
  g.add(rbox(0.15, 0.006, 0.032, 0.0028, mat.rubber(), 0, 0.003, 0, 2))

  g.userData.glowMat = glowMat
  return g
}

/* ───────── Mouse: Apple Magic Mouse 2 (white) ───────── */
// 113.5 × 57.1 × 21.6 mm. A single seamless glossy multi-touch shell (no buttons, no seams)
// on a thin aluminium base plate. Plan view is an elongated stadium (a superellipse); the side
// profile is one low arch peaking slightly behind centre, long and low toward the front.
// Front points to -Z.
export const MAGIC_MOUSE = {
  halfLen: 0.05675,
  halfWid: 0.02855,
  height: 0.0216,
  base: 0.003, // aluminium plate thickness; the shell sits on top of it
  planExp: 2.5, // superellipse exponent: 2 = ellipse, higher = squarer
  peakZ: 0.015, // arch peak toward the rear (palm); long, low taper to the front
}

// point on the plan outline at angle t (superellipse), scaled by r ∈ [0, 1]
function magicPlan(r, t) {
  const { halfLen: L, halfWid: W, planExp: n } = MAGIC_MOUSE
  const c = Math.cos(t)
  const s = Math.sin(t)
  return [r * W * Math.sign(c) * Math.abs(c) ** (2 / n), r * L * Math.sign(s) * Math.abs(s) ** (2 / n)]
}

// shell height above the base plate at (x, z), for outline fraction r
function magicHeight(r, z) {
  const { halfLen: L, height: H, base: B, peakZ } = MAGIC_MOUSE
  const u = (z - peakZ) / L
  // arch along the length: gentle toward the front, a little steeper toward the rear
  const arch = Math.max(0, 1 - (u < 0 ? 0.46 : 1.0) * u * u)
  // rim roll-off: a broad, softly domed top that curves quickly down to a thin edge
  const rim = Math.sqrt(Math.max(0, 1 - r ** 5))
  return (H - B) * arch * rim
}

export function createMouse() {
  const g = new THREE.Group()
  const { base: B } = MAGIC_MOUSE

  // seamless multi-touch shell: (r, t) parametric surface, vertices merged so normals are smooth
  let shellGeo = new ParametricGeometry(
    (u, v, target) => {
      const r = 1 - (1 - u) ** 1.6 // denser rings toward the rim where the curvature is
      const t = v * Math.PI * 2
      const [x, z] = magicPlan(r, t)
      target.set(x, B + magicHeight(r, z), z)
    },
    56,
    160
  )
  shellGeo.deleteAttribute('uv')
  shellGeo.deleteAttribute('normal')
  shellGeo = mergeVertices(shellGeo, 1e-7)
  shellGeo.computeVertexNormals()
  const shell = new THREE.Mesh(
    shellGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xdfe1e5, // off-white: pure white + the lamp overhead would clip into bloom
      roughness: 0.22,
      metalness: 0,
      clearcoat: 1, // glossy acrylic top
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    })
  )
  g.add(shell)

  // aluminium base plate, inset slightly so the shell's rim overhangs it
  const outline = new THREE.Shape()
  const steps = 96
  for (let i = 0; i <= steps; i++) {
    const [x, z] = magicPlan(0.975, (i / steps) * Math.PI * 2)
    i ? outline.lineTo(x, -z) : outline.moveTo(x, -z)
  }
  const plateGeo = new THREE.ExtrudeGeometry(outline, { depth: B - 0.0008, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 2, curveSegments: 4 })
  plateGeo.rotateX(-Math.PI / 2)
  plateGeo.translate(0, 0.0004, 0)
  g.add(new THREE.Mesh(plateGeo, new THREE.MeshPhysicalMaterial({ color: 0xd3d6db, metalness: 1, roughness: 0.3 })))
  return g
}

/* ───────── Articulated light-bar lamp ───────── */
// Hierarchy: clamp → lowerPivot (lower arm) → upperPivot (upper arm) → headPivot (light bar)
export const LAMP = { lower: 0.5, upper: 0.45, base: 0.07 }

// helix spring between two points along +Y
function spring(length, coilR, turns, wire, material) {
  const pts = []
  const n = turns * 16
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = t * turns * Math.PI * 2
    pts.push(new THREE.Vector3(Math.cos(a) * coilR, t * length, Math.sin(a) * coilR))
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, wire, 6, false), material)
}

export function createLamp(deskThickness = 0.07) {
  const g = new THREE.Group()
  const black = mat.powderBlack()
  const t = deskThickness

  // clamp gripping the slab's back edge: top jaw, back plate, lower jaw, screw + knurled knob
  g.add(rbox(0.06, 0.04, 0.07, 0.006, black, 0, 0.02, 0, 3))
  g.add(rbox(0.06, 0.012, 0.07, 0.004, black, 0, -t - 0.006, 0, 3))
  g.add(rbox(0.06, t + 0.052, 0.012, 0.004, black, 0, (0.04 - t - 0.012) / 2, -0.047, 3))
  const screw = cyl(0.004, 0.004, 0.03, mat.chrome(), 12)
  screw.position.y = -t - 0.02
  g.add(screw)
  const knob = cyl(0.016, 0.016, 0.012, mat.knurl(), 32)
  knob.position.y = -t - 0.038
  g.add(knob)
  // swivel turret
  const turret = cyl(0.022, 0.024, 0.03, black, 32)
  turret.position.y = 0.055
  g.add(turret)

  const joint = (width = 0.04) => {
    const j = new THREE.Group()
    const hub = cyl(0.013, 0.013, width, black, 24)
    hub.rotation.x = Math.PI / 2
    j.add(hub)
    for (const s of [-1, 1]) {
      const cap = cyl(0.006, 0.006, 0.003, mat.chrome(), 16)
      cap.rotation.x = Math.PI / 2
      cap.position.z = s * (width / 2 + 0.0015)
      j.add(cap)
    }
    const tension = cyl(0.009, 0.009, 0.008, mat.knurl(), 24) // tension knob on one side
    tension.rotation.x = Math.PI / 2
    tension.position.z = width / 2 + 0.007
    j.add(tension)
    return j
  }
  const arm = (length) => {
    const a = new THREE.Group()
    for (const z of [-0.011, 0.011]) {
      const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, length - 0.01, 4, 12), black)
      rod.position.set(0, length / 2, z)
      a.add(rod)
    }
    const s = spring(length * 0.5, 0.0045, 22, 0.0009, mat.chrome())
    s.position.set(0.017, length * 0.18, 0)
    a.add(s)
    // power cable running alongside
    const cable = cyl(0.0022, 0.0022, length * 0.92, mat.rubber(), 8)
    cable.position.set(-0.012, length / 2, 0.016)
    a.add(cable)
    return a
  }

  const lowerPivot = new THREE.Group()
  lowerPivot.position.y = LAMP.base
  lowerPivot.add(joint(), arm(LAMP.lower))
  g.add(lowerPivot)

  const upperPivot = new THREE.Group()
  upperPivot.position.y = LAMP.lower
  upperPivot.add(joint(), arm(LAMP.upper))
  lowerPivot.add(upperPivot)

  const headPivot = new THREE.Group()
  headPivot.position.y = LAMP.upper
  headPivot.add(joint(0.05))
  upperPivot.add(headPivot)

  // light bar: reaches forward, then runs left above the monitor
  const head = new THREE.Group()
  head.add(rbox(0.024, 0.018, 0.16, 0.006, mat.spaceGray(), 0, 0, 0.08, 3))
  const barLen = 0.66
  const barX = -barLen / 2 + 0.02
  head.add(rbox(barLen, 0.018, 0.04, 0.007, mat.spaceGray(), barX, 0, 0.16, 4))
  // touch control on the bar's top
  const touch = new THREE.Mesh(new THREE.RingGeometry(0.004, 0.0055, 24), new THREE.MeshBasicMaterial({ color: 0x9aa3b2 }))
  touch.rotation.x = -Math.PI / 2
  touch.position.set(barX + barLen / 2 - 0.04, 0.0092, 0.16)
  head.add(touch)
  // diffuser strip (emissive) on the underside
  const lightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(barLen - 0.04, 0.022),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffdcae, emissiveIntensity: 0, toneMapped: false })
  )
  lightStrip.rotation.x = Math.PI / 2 - 0.35 // tipped slightly toward the viewer so the glow reads
  lightStrip.position.set(barX, -0.0095, 0.165)
  head.add(lightStrip)

  const { spot, glow } = addLampLight(head, new THREE.Vector3(barX, -0.0095, 0.165), barLen)
  headPivot.add(head)

  g.userData = { lowerPivot, upperPivot, headPivot, lightStrip, spot, glow }
  return g
}

// Area light + soft glow wash under a lamp's light strip.
// Shared by the procedural lamp and any GLB lamp (attached next to its "LightStrip" node).
export function addLampLight(parent, stripPos, barLen = 0.66) {
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(barLen * 1.5, 0.75),
    new THREE.MeshBasicMaterial({
      map: lampGlowTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  )
  glow.position.set(stripPos.x, stripPos.y - 0.38, stripPos.z + 0.035)
  parent.add(glow)

  // The bar is a true area light: it emits only from its underside (so the bar and arms above it
  // stay unlit) and spreads over its length (no point-source hot spot). Area lights don't cast
  // shadows; the key light provides them. Exposed as `spot` so the scene drives its intensity.
  const spot = new THREE.RectAreaLight(0xffd7a3, 0, barLen - 0.04, 0.05)
  spot.position.set(stripPos.x, stripPos.y - 0.006, stripPos.z)
  spot.rotation.x = -Math.PI / 2 + 0.25 // face down, tipped slightly toward the front of the desk
  parent.add(spot)
  return { spot, glow }
}

/* ───────── Fallback for GLB-only decor (used if its model URL is cleared) ───────── */
export function createPlantFallback() {
  const g = new THREE.Group()
  const pot = cyl(0.06, 0.05, 0.1, new THREE.MeshStandardMaterial({ color: 0xb8a48c, roughness: 0.9 }), 32)
  pot.position.y = 0.05
  g.add(pot)
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.8, flatShading: true }))
  leaves.position.y = 0.16
  g.add(leaves)
  return g
}
