import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
// three's own loader (no Draco/Meshopt decoders bundled: our GLBs are plain geometry + WebP)
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import {
  createDesk,
  createMonitorBase,
  createMonitor,
  createLaptop,
  createSpeaker,
  createMouse,
  createLamp,
  addLampLight,
  createPlantFallback,
} from '../three/models'
import { MODEL_URLS } from './modelConfig'

const BUILDERS = {
  desk: createDesk,
  monitorBase: createMonitorBase,
  monitor: createMonitor,
  laptop: createLaptop,
  speaker: createSpeaker,
  mouse: createMouse,
  lamp: createLamp,
  plant: createPlantFallback,
}

function prepare(obj) {
  obj.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true
      m.receiveShadow = true
    }
  })
  return obj
}

function dispose(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose()
    for (const m of [].concat(o.material || [])) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose()
      m.dispose()
    }
  })
}

/**
 * One scene object. Renders the Blender GLB if a URL is configured for `kind`,
 * otherwise the procedural stand-in. Either way it hands the object (with the
 * same `userData` animation hooks) to `register(id, obj)`.
 */
export default function Part({ id, kind, register }) {
  const url = MODEL_URLS[kind]
  return url ? <GLBPart id={id} kind={kind} url={url} register={register} /> : <ProceduralPart id={id} kind={kind} register={register} />
}

function ProceduralPart({ id, kind, register }) {
  const obj = useMemo(() => prepare(BUILDERS[kind]()), [kind])
  useLayoutEffect(() => register(id, obj), [id, obj, register])
  useEffect(() => () => dispose(obj), [obj])
  return <primitive object={obj} />
}

function GLBPart({ id, kind, url, register }) {
  const { scene } = useLoader(GLTFLoader, url)
  const obj = useMemo(() => prepare(adaptGLB(kind, scene.clone(true))), [kind, scene])
  useLayoutEffect(() => register(id, obj), [id, obj, register])
  return <primitive object={obj} />
}

/* Map named nodes in a Blender export onto the hooks the timeline animates. */
function adaptGLB(kind, root) {
  const need = (name) => {
    const node = root.getObjectByName(name)
    if (node) return node
    console.warn(`[desk scene] "${kind}" GLB has no node named "${name}" — that part won't animate.`)
    const stub = new THREE.Object3D()
    root.add(stub)
    return stub
  }
  // clone materials we mutate so instances (e.g. two speakers) don't share state
  const own = (mesh) => {
    if (mesh.material) mesh.material = mesh.material.clone()
    return mesh
  }

  switch (kind) {
    case 'monitor':
      root.userData.screen = own(need('Screen'))
      break
    case 'laptop':
      root.userData.hinge = need('Hinge')
      root.userData.screen = own(need('Screen'))
      break
    case 'speaker': {
      const ring = own(need('Ring'))
      root.userData.glowMat = ring.material || new THREE.MeshStandardMaterial()
      break
    }
    case 'lamp': {
      const strip = own(need('LightStrip'))
      if (strip.material) strip.material.emissiveIntensity = 0
      const { spot, glow } = addLampLight(strip.parent || root, strip.position)
      root.userData = {
        lowerPivot: need('LowerPivot'),
        upperPivot: need('UpperPivot'),
        headPivot: need('HeadPivot'),
        lightStrip: strip,
        spot,
        glow,
      }
      break
    }
  }
  return root
}

// Kick off downloads early for any configured models.
for (const url of new Set(Object.values(MODEL_URLS).filter(Boolean))) useLoader.preload(GLTFLoader, url)
