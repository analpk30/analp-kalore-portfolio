import * as THREE from 'three'
import { brushedNormal, fabricNormal, feltNormal, knurlNormal, ribbedNormal } from './textures'

// Shared, physically based materials. Created lazily once and reused, so every device
// made of "aluminium" shares one shader program and one set of textures.

const cache = new Map()
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}

export const mat = {
  // bead-blasted / brushed aluminium (laptop, monitor stand)
  aluminium: () =>
    once('aluminium', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xc3c6cc,
        metalness: 1,
        roughness: 0.34,
        normalMap: brushedNormal(),
        normalScale: new THREE.Vector2(0.15, 0.15),
      })
    ),
  // darker anodised aluminium (lamp bar, monitor back)
  spaceGray: () =>
    once('spaceGray', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x4a4d53,
        metalness: 1,
        roughness: 0.38,
        normalMap: brushedNormal(),
        normalScale: new THREE.Vector2(0.12, 0.12),
      })
    ),
  // powder-coated black metal (lamp arms, clamp)
  powderBlack: () =>
    once('powderBlack', () => new THREE.MeshPhysicalMaterial({ color: 0x151618, metalness: 0.5, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.5 })),
  // glossy black front glass / bezels
  glossBlack: () =>
    once('glossBlack', () => new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })),
  // soft-touch plastic / rubber
  rubber: () => once('rubber', () => new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.92 })),
  keycap: () => once('keycap', () => new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.55 })), // MacBook keys are near-black
  chrome: () => once('chrome', () => new THREE.MeshStandardMaterial({ color: 0xd8dadf, metalness: 1, roughness: 0.18 })),
  knurl: () =>
    once('knurl', () => new THREE.MeshStandardMaterial({ color: 0x8b9099, metalness: 1, roughness: 0.3, normalMap: knurlNormal() })),
  // light-grey knit fabric with sheen (speakers)
  fabric: () =>
    once('fabric', () => {
      const n = fabricNormal()
      n.wrapS = n.wrapT = THREE.RepeatWrapping
      n.repeat.set(5, 2.5) // coarse enough not to shimmer (moiré) at hero distance
      return new THREE.MeshPhysicalMaterial({
        color: 0xc7c8cd,
        roughness: 0.95,
        sheen: 1,
        sheenColor: new THREE.Color(0xffffff),
        sheenRoughness: 0.6,
        normalMap: n,
        normalScale: new THREE.Vector2(0.35, 0.35),
      })
    }),
  // dark felt desk mat
  felt: () =>
    once('felt', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x2b2d31,
        roughness: 1,
        sheen: 0.6,
        sheenColor: new THREE.Color(0x8a8f99),
        sheenRoughness: 0.8,
        normalMap: feltNormal(),
        normalScale: new THREE.Vector2(0.5, 0.5),
      })
    ),
  // matte white plastic (BenQ GW2490T housing and stand). Slightly warm and below pure white:
  // the scene's cool fill would otherwise turn it lavender, and the lamp would bloom its edges.
  // With `ribs` = the part's width in metres, it gets fine vertical ribbing at a constant
  // ~3 mm pitch whatever its size.
  whitePlastic: (ribs = 0) =>
    once(`whitePlastic:${ribs}`, () => {
      const m = new THREE.MeshPhysicalMaterial({
        color: 0xe0d9cc,
        // faint neutral self-fill: keeps faces lit only by the cool rim/sky reading as white, not violet
        emissive: 0x3a352d,
        metalness: 0,
        roughness: 0.62,
        clearcoat: 0.1,
        clearcoatRoughness: 0.6,
      })
      if (ribs) {
        const n = ribbedNormal()
        n.wrapS = n.wrapT = THREE.RepeatWrapping
        n.repeat.set(ribs / (8 * 0.003), 1) // 8 ribs per tile
        m.normalMap = n
        m.normalScale = new THREE.Vector2(0.22, 0.22) // subtle: reads up close, calm at a distance
      }
      return m
    }),
  // the panel's thin dark front frame, seen as a charcoal edge from the side
  charcoal: () => once('charcoal', () => new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, metalness: 0.1, roughness: 0.5 })),
  // Reflection-only layer for screens: black + additive means it only ADDS specular
  // highlights (the environment and lamp) on top of the emissive screen, never darkens it.
  screenGlass: () =>
    once('screenGlass', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x000000,
        metalness: 0,
        roughness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
}

// Unlit screen content: stays crisp and saturated regardless of lighting.
// `color` doubles as the brightness multiplier the timeline animates (screens "wake up").
export function screenMaterial(tex) {
  return new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, toneMapped: false })
}
