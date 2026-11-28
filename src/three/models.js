import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { woodTexture, woodNormal, glowOutlineTexture } from './textures'
import { mat } from './materials'
import * as devices from './devices'

RectAreaLightUniformsLib.init() // required once for RectAreaLight shading

// Units are roughly metres. Every model's origin sits at its bottom centre,
// so placing it at y = DESK_TOP puts it on the desk surface.
export const DESK_TOP = 0.75

/* ───────────────────────── Desk ───────────────────────── */
// Floating slab desk: no legs, a thick walnut top that hovers in space, with a felt desk mat.
export const DESK = { width: 1.64, depth: 0.72, thickness: 0.07 }
// felt mat under the laptop + mouse (they sit MAT_H higher than the bare desk)
export const MAT = { width: 0.74, depth: 0.27, x: 0.12, z: 0.125, h: 0.003 }

export function createDesk() {
  const g = new THREE.Group()
  const { width: W, depth: D, thickness: H } = DESK
  const wood = woodTexture()
  const grain = woodNormal()
  const topMat = new THREE.MeshPhysicalMaterial({
    map: wood,
    normalMap: grain,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.48,
    clearcoat: 0.25, // light oil finish
    clearcoatRoughness: 0.4,
  })
  // edges reuse the grain, darkened, so the slab reads as solid wood rather than a painted box
  const edgeMat = new THREE.MeshStandardMaterial({ map: wood, normalMap: grain, color: 0x6b4a3a, roughness: 0.55 })
  const underMat = new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.8 })
  // RoundedBoxGeometry keeps BoxGeometry's material groups: +x, -x, +y, -y, +z, -z
  const slab = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.008), [edgeMat, edgeMat, topMat, underMat, edgeMat, edgeMat])
  slab.position.y = DESK_TOP - H / 2
  g.add(slab)

  const deskMat = new THREE.Mesh(new RoundedBoxGeometry(MAT.width, MAT.h, MAT.depth, 2, MAT.h * 0.45), mat.felt())
  deskMat.position.set(MAT.x, DESK_TOP + MAT.h / 2, MAT.z)
  g.add(deskMat)
  return g
}

/* ───────────────────────── Devices (detailed builders live in devices.js) ───────────────────────── */
export const { LAMP, addLampLight, createMonitorBase, createMonitor, createLaptop, createSpeaker, createMouse, createPlantFallback } = devices
export const createLamp = () => devices.createLamp(DESK.thickness)

/* ───────────────────────── Glowing landing marker ───────────────────────── */
const markerTex = { current: null }
export function createMarker(w, d, color = '#38e1ff') {
  if (!markerTex.current) markerTex.current = glowOutlineTexture(color)
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.35, d * 1.35),
    new THREE.MeshBasicMaterial({
      map: markerTex.current,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  )
  m.rotation.x = -Math.PI / 2
  m.renderOrder = 2
  return m
}

/* ───────────────────────── Ambient particles + hologram lines ───────────────────────── */
// Ambient particles + circuit-like line fragments that surround the scene on all sides,
// so the 360° orbit view has the same atmosphere from every angle.
export function createAtmosphere({ lines = true } = {}) {
  const g = new THREE.Group()
  const center = new THREE.Vector3(0, 0.9, 0)
  const n = new THREE.Vector3()
  const randomDir = () => n.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize()

  // drifting dust in a shell around the desk (kept clear of the desk itself)
  const N = 420
  const pos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const p = randomDir().multiplyScalar(1.3 + Math.random() * 2.8).add(center)
    pos.set([p.x, p.y, p.z], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dots = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xd7a46a, size: 0.012, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
  )
  g.add(dots)

  if (!lines) {
    g.userData = { dots }
    return g
  }

  // line fragments on a distant sphere, each lying along the local horizontal or vertical
  const R = 4.6
  const up = new THREE.Vector3(0, 1, 0)
  const east = new THREE.Vector3()
  const north = new THREE.Vector3()
  const a = new THREE.Vector3()
  const segs = []
  for (let i = 0; i < 360; i++) {
    randomDir()
    if (Math.abs(n.y) > 0.96) continue // tangents are undefined at the poles
    east.crossVectors(up, n).normalize()
    north.crossVectors(n, east)
    const dir = Math.random() < 0.6 ? east : north
    const len = 0.08 + Math.random() * 0.5
    a.copy(n).multiplyScalar(R).add(center)
    segs.push(a.x, a.y, a.z, a.x + dir.x * len, a.y + dir.y * len, a.z + dir.z * len)
  }
  const lg = new THREE.BufferGeometry()
  lg.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3))
  const lineMesh = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x9a7048, transparent: true, opacity: 0.24, depthWrite: false }))
  g.add(lineMesh)

  g.userData = { dots }
  return g
}
