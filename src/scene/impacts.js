import * as THREE from 'three'
import { createMarker } from '../three/models'

/*
 * Landing impacts: squash, dust puff, shockwave ring (and a camera nudge for the heaviest hit).
 *
 * Everything is driven by the master GSAP timeline, so replay, ?deskT freezing and reduced
 * motion stay correct. Dust particles are only updated while a puff is alive (~1 s each).
 */

// Moment of VISUAL contact: when the eased drop is within a few millimetres of the surface.
// With expo.out / power3.out that's ~80% through the tween; the rest is imperceptible settling,
// so firing effects at the tween's end would feel late.
export function contactTime(f, parseEase) {
  const ease = parseEase(f.ease || 'power3.out')
  const drop = Math.max(0.05, Math.abs(f.from.p[1] - f.to.p[1]))
  const threshold = 1 - 0.004 / drop
  let t = 0
  while (t < 1 && ease(t) < threshold) t += 0.0025
  return f.at + f.dur * t
}

let dustSprite = null
function dustTexture() {
  if (dustSprite) return dustSprite
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.4, 'rgba(255,255,255,0.45)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  dustSprite = new THREE.CanvasTexture(c)
  return dustSprite
}

const easeOut = (x) => 1 - (1 - x) ** 3

// A puff of dust kicked outward from the edge of a footprint, rising slightly and fading.
function createDust(count, [w, d], yaw) {
  const base = new Float32Array(count * 3) // spawn point on the footprint edge
  const dir = new Float32Array(count * 3) // outward direction
  const reach = new Float32Array(count) // how far each particle travels
  const rise = new Float32Array(count) // how high it lifts
  const rot = new THREE.Matrix4().makeRotationY(yaw)
  const v = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4
    const c = Math.cos(a)
    const s = Math.sin(a)
    // superellipse: hugs a rounded rectangle better than a plain ellipse
    const x = Math.sign(c) * Math.abs(c) ** 0.45 * (w / 2)
    const z = Math.sign(s) * Math.abs(s) ** 0.45 * (d / 2)
    v.set(x, 0, z).applyMatrix4(rot)
    base.set([v.x, 0.004, v.z], i * 3)
    v.set(c / w, 0, s / d).normalize().applyMatrix4(rot)
    dir.set([v.x, 0, v.z], i * 3)
    reach[i] = 0.04 + Math.random() * 0.09
    rise[i] = 0.012 + Math.random() * 0.04
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3))
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      map: dustTexture(),
      color: 0xdfe3ea,
      size: 0.024, // ~7 px at hero distance: reads as a puff without looking like confetti
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  )
  points.visible = false
  points.frustumCulled = false
  const state = { p: 0 } // 0 → 1 over the puff's life, tweened by the timeline

  function update() {
    const p = state.p
    const alive = p > 0 && p < 1
    points.visible = alive
    if (!alive) return
    const pos = geo.attributes.position.array
    const out = easeOut(p)
    for (let i = 0; i < count; i++) {
      const k = i * 3
      pos[k] = base[k] + dir[k] * reach[i] * out
      pos[k + 1] = base[k + 1] + rise[i] * Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5) * (1 - p * 0.3)
      pos[k + 2] = base[k + 2] + dir[k + 2] * reach[i] * out
    }
    geo.attributes.position.needsUpdate = true
    points.material.opacity = 0.8 * Math.min(1, p * 10) * (1 - p) ** 1.4 // quick in, long fade
  }
  return { points, state, update }
}

/**
 * Builds the impact objects for every flight that has an `impact` config.
 * Returns { objects, addToTimeline(tl, flights, fx, parseEase), update() }.
 */
export function createImpacts(FLIGHTS) {
  const items = FLIGHTS.filter((f) => f.impact).map((f) => {
    const cfg = f.impact
    const footprint = cfg.footprint || f.marker || [0.1, 0.1]
    const yaw = f.to.r[1]
    const group = new THREE.Group()
    group.position.set(f.to.p[0], f.to.p[1], f.to.p[2])

    const dust = cfg.dust ? createDust(cfg.dust, footprint, yaw) : null
    if (dust) group.add(dust.points)

    let ring = null
    if (cfg.ring) {
      ring = createMarker(footprint[0], footprint[1]) // same rounded-rect glow as the landing marker
      ring.material = ring.material.clone() // own opacity
      ring.position.y = 0.0015
      ring.rotation.z = yaw
      group.add(ring)
    }
    return { f, cfg, group, dust, ring }
  })

  function addToTimeline(tl, flights, fx, parseEase) {
    for (const it of items) {
      const t = contactTime(it.f, parseEase)
      it.contact = t
      const { squash, ring: ringOpacity, shake } = it.cfg

      // squash at contact (models are anchored at their base, so it stays grounded),
      // then a damped elastic spring back
      if (squash && squash < 1) {
        const inner = flights[it.f.id].inner
        const bulge = 1 + (1 - squash) * 0.5
        tl.set(inner.scale, { x: 1, y: 1, z: 1 }, 0)
        tl.to(inner.scale, { x: bulge, y: squash, z: bulge, duration: 0.06, ease: 'power2.out' }, t)
        tl.to(inner.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: 'elastic.out(1, 0.42)' }, t + 0.06)
      }
      if (it.dust) tl.fromTo(it.dust.state, { p: 0 }, { p: 1, duration: 0.95, ease: 'none' }, t)
      if (it.ring) {
        tl.set(it.ring.material, { opacity: 0 }, 0)
        tl.set(it.ring.scale, { x: 1, y: 1 }, 0)
        tl.fromTo(it.ring.scale, { x: 1, y: 1 }, { x: 1.9, y: 1.9, duration: 0.85, ease: 'power2.out' }, t)
        tl.fromTo(it.ring.material, { opacity: ringOpacity }, { opacity: 0, duration: 0.85, ease: 'power1.in' }, t)
      }
      if (shake) tl.fromTo(fx, { shake: 0 }, { shake, duration: 0.02 }, t).to(fx, { shake: 0, duration: 0.5, ease: 'power2.out' }, t + 0.02)
    }
  }

  function update() {
    for (const it of items) it.dust?.update()
  }

  return { objects: items.map((it) => it.group), items, addToTimeline, update }
}
