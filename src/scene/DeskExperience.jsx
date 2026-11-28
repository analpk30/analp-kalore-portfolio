import { memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls, PerformanceMonitor, Preload } from '@react-three/drei'
import { EffectComposer, Bloom, N8AO, ToneMapping, SMAA } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import Part from './Part'
import { DESK_TOP, createMarker, createAtmosphere } from '../three/models'
import { FLIGHTS, LAMP_JOINTS, LID, SCREENS, LAMP_ON_AT, CAMERA } from './choreography'
import { createImpacts, contactTime } from './impacts'
import { createCameraPath } from './cameraPath'

/*
 * Rendering architecture (why it's smooth):
 *  • frameloop="never": R3F doesn't run its own rAF. <FrameDriver> calls advance()
 *    from GSAP's ticker, so Lenis → ScrollTrigger → GSAP tweens → render all happen
 *    in one ordered pass per frame. No competing loops, no one-frame lag jitter.
 *  • GSAP tweens Three.js objects and a plain `fx` object directly — React never
 *    re-renders during the animation.
 *  • Flight (GSAP) and idle bob (useFrame) live on separate nested groups, so they
 *    compose instead of fighting over the same transform.
 *  • Shaders are precompiled (<Preload all/>) and the intro starts only after a few
 *    frames have rendered, so the first seconds don't hitch.
 *  • <PerformanceMonitor> steps quality tiers (DPR, AO, DoF) to hold frame rate.
 *  • Rendering stops entirely while the hero is scrolled out of view.
 *
 * Camera modes:
 *  • 'intro' — the GSAP timeline owns the camera (pull-back + scroll push-in).
 *  • 'orbit' — when the intro completes, OrbitControls takes over from the camera's
 *    exact pose (no jump): full 360° drag-to-rotate with damping. Scroll still dollies
 *    the camera in, applied as orbit distance so it composes with the user's angle.
 *  • 'reset' — a short GSAP tween back to the home angle along the shortest arc.
 */

// No depth of field: it writes opaque alpha, which would hide the page background behind the
// transparent canvas (and there's nothing behind the desk for it to blur anyway).
const TIERS = [
  { dpr: 1, ao: false, msaa: 0 },
  { dpr: 1.5, ao: false, msaa: 4 },
  // MSAA + N8AO conflict over the depth buffer, so the top tier uses SMAA (+ high DPR) instead
  { dpr: 2, ao: true, msaa: 0, smaa: true },
]

export default function DeskExperience({ triggerRef, apiRef, onReady, onDone, onOrbitStart }) {
  const [tier, setTier] = useState(() => {
    const forced = import.meta.env.DEV && new URLSearchParams(location.search).get('deskTier') // dev aid: ?deskTier=0
    if (forced) return Number(forced)
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768 ? 1 : 2
  })
  const mountedAt = useRef(performance.now())
  // ignore the first few seconds: shader warm-up would otherwise read as "slow device"
  const settled = () => performance.now() - mountedAt.current > 3500
  const t = TIERS[tier]

  return (
    <Canvas
      frameloop="never"
      flat // tone mapping is done once, at the end of the post-processing chain
      shadows={{ type: THREE.PCFShadowMap }} // three r187 removed PCFSoft; PCF with shadow.radius is soft
      dpr={[1, t.dpr]} // a range clamps to the device ratio; a bare number would force it
      camera={{ fov: CAMERA.fov, near: 0.05, far: 40, position: CAMERA.path[0].pos }}
      // transparent: the page's animated background shows straight through around the desk
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
    >
      <FrameDriver triggerRef={triggerRef} />
      <LensShift />
      <PerformanceMonitor
        flipflops={3}
        onIncline={() => settled() && setTier((x) => Math.min(2, x + 1))}
        onDecline={() => settled() && setTier((x) => Math.max(0, x - 1))}
        onFallback={() => setTier(0)}
      />

      {/* studio reflections from soft light panels — no HDR download needed */}
      <Environment resolution={64} frames={1} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={2} position={[0, 3, 2]} scale={[4, 1, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8a95ff" position={[3, 1, -2]} scale={[2, 2, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffb36b" position={[-3, 1, 1]} scale={[2, 2, 1]} />
      </Environment>

      <Suspense fallback={null}>
        <DeskScene triggerRef={triggerRef} apiRef={apiRef} onReady={onReady} onDone={onDone} onOrbitStart={onOrbitStart} />
        <Preload all />
      </Suspense>

      <EffectComposer multisampling={t.msaa} enableNormalPass={false}>
        {t.ao && <N8AO halfRes quality="medium" aoRadius={0.25} distanceFalloff={0.8} intensity={2.2} />}
        <Bloom mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.25} intensity={0.8} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        {t.smaa && <SMAA />}
      </EffectComposer>
    </Canvas>
  )
}

/* Lens shift: slide the rendered image down so the desk sits under the hero text,
   without tilting the camera (which would distort the perspective). */
function LensShift() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  useEffect(() => {
    const { width: w, height: h } = size
    const k = w < 640 ? CAMERA.shift.mobile : CAMERA.shift.desktop
    camera.setViewOffset(w, h, 0, -h * k, w, h)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

/* One clock: advance R3F from GSAP's ticker, only while the canvas is on screen. */
function FrameDriver({ triggerRef }) {
  useEffect(() => {
    const el = triggerRef.current
    let visible = ScrollTrigger.isInViewport(el)
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (visible = self.isActive),
    })
    const tick = (time) => {
      if (visible && !document.hidden) advance(time)
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      st.kill()
    }
  }, [triggerRef])
  return null
}

const vec = ([x, y, z]) => ({ x, y, z })
const kindOf = (id) => id.replace(/[LR]$/, '')
const smooth = (x) => x * x * (3 - 2 * x)

const DeskScene = memo(function DeskScene({ triggerRef, apiRef, onReady, onDone, onOrbitStart }) {
  const parts = useRef({}) // id → Object3D with userData hooks
  const flights = useRef({}) // id → { outer, inner, phase }
  const register = useCallback((id, obj) => {
    parts.current[id] = obj
  }, [])

  // everything the timeline animates that isn't a transform
  const fx = useMemo(
    () => ({ camT: 0, scroll: 0, lamp: 0, mon: 0.12, lap: 0.04, type: 1, shake: 0, hover: Object.fromEntries(FLIGHTS.map((f) => [f.id, 1])) }),
    []
  )
  const markers = useMemo(
    () =>
      Object.fromEntries(
        FLIGHTS.filter((f) => f.marker).map((f) => {
          const m = createMarker(...f.marker)
          m.material.color.setScalar(2.2) // push past 1.0 so the bloom pass picks it up
          m.position.set(f.to.p[0], f.to.p[1] + 0.002, f.to.p[2]) // on whatever surface the item lands on
          return [f.id, m]
        })
      ),
    []
  )
  const atmosphere = useMemo(() => createAtmosphere({ lines: false }), []) // page background supplies the linework
  const impacts = useMemo(() => createImpacts(FLIGHTS), [])
  const camPath = useMemo(() => createCameraPath(CAMERA.path), [])
  const hemi = useRef()
  const key = useRef()
  const fill = useRef()
  const start = useRef(null)
  const controls = useRef()
  const mode = useRef('intro') // 'intro' | 'orbit' | 'reset'
  const orbit = useRef({ base: 1, home: new THREE.Spherical() })
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get) // read size lazily; subscribing would re-render on every resize

  /* ── master timeline ── */
  useGSAP(() => {
    const P = parts.current
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' }, onComplete: () => enterOrbit() })

    for (const f of FLIGHTS) {
      const { outer } = flights.current[f.id]
      tl.fromTo(outer.position, vec(f.from.p), { ...vec(f.to.p), duration: f.dur, ease: f.ease || 'power3.out' }, f.at)
      tl.fromTo(outer.rotation, vec(f.from.r), { ...vec(f.to.r), duration: f.dur, ease: f.rotEase || f.ease || 'power3.out' }, f.at)
      tl.fromTo(fx.hover, { [f.id]: 1 }, { [f.id]: 0, duration: f.dur, ease: 'power2.in' }, f.at)

      const m = markers[f.id]
      if (m) {
        const land = contactTime(f, gsap.parseEase) // visual touchdown, same moment as the impact effects
        tl.fromTo(m.material, { opacity: 0 }, { opacity: 0.85, duration: 0.6, ease: 'power1.out' }, f.at - 0.2)
        tl.fromTo(m.scale, { x: 1.3, y: 1.3 }, { x: 1, y: 1, duration: 0.9, ease: 'power2.out' }, f.at - 0.2)
        tl.to(m.scale, { x: 1.1, y: 1.1, duration: 0.14, yoyo: true, repeat: 1, ease: 'sine.inOut' }, land - 0.04)
        tl.to(m.material, { opacity: 0, duration: 0.9, ease: 'power2.in' }, land + 0.2)
      }
    }

    // laptop lid opens mid-flight
    tl.fromTo(P.laptop.userData.hinge.rotation, { x: 0 }, { x: LID.open, duration: LID.dur, ease: 'power2.inOut' }, LID.at)

    // lamp arm unfolds joint by joint for a mechanical, organic feel
    const L = P.lamp.userData
    ;[
      ['lowerPivot', 'lower', 0],
      ['upperPivot', 'upper', 0.12],
      ['headPivot', 'head', 0.24],
    ].forEach(([node, j, delay]) =>
      tl.fromTo(L[node].rotation, { z: LAMP_JOINTS.folded[j] }, { z: LAMP_JOINTS.open[j], duration: 1.1, ease: 'power3.inOut' }, LAMP_JOINTS.at + delay)
    )

    // screens wake, lamp flickers on
    tl.fromTo(fx, { mon: 0.12 }, { mon: 1, duration: 0.6, ease: 'sine.inOut' }, SCREENS.monitorAt)
    tl.fromTo(fx, { lap: 0.04 }, { lap: 1, duration: 0.6, ease: 'sine.inOut' }, SCREENS.laptopAt)
    tl.fromTo(fx, { type: 0 }, { type: 1, duration: SCREENS.typeDur, ease: 'none' }, SCREENS.typeAt)
    tl.set(fx, { lamp: 0 }, 0)
    tl.to(
      fx,
      {
        keyframes: [
          { lamp: 0.55, duration: 0.05, ease: 'none' },
          { lamp: 0.08, duration: 0.08, ease: 'none' },
          { lamp: 0.75, duration: 0.05, ease: 'none' },
          { lamp: 0.2, duration: 0.1, ease: 'none' },
          { lamp: 1, duration: 0.7, ease: 'power2.out' },
        ],
      },
      LAMP_ON_AT
    )

    // camera pull-back across the whole intro
    // camera: curved, shot-by-shot sweep (cameraPath.js) driven by timeline time, so it stays
    // in lockstep with the landings and works with replay / ?deskT freezing
    tl.fromTo(fx, { camT: 0 }, { camT: camPath.duration, duration: camPath.duration, ease: 'none' }, 0)

    // landing impacts: squash, dust puffs, shockwave rings, camera nudge — all at visual contact
    tl.set(fx, { shake: 0 }, 0)
    impacts.addToTimeline(tl, flights.current, fx, gsap.parseEase)

    // scroll: scrubbed camera push-in as the hero leaves the viewport
    gsap.to(fx, {
      scroll: 1,
      ease: 'none',
      scrollTrigger: { trigger: triggerRef.current, start: 'center center', end: 'bottom top', scrub: 0.8 },
    })

    apiRef.current = {
      replay: () => {
        exitOrbit()
        tl.restart()
      },
      resetView,
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const freezeAt = import.meta.env.DEV ? new URLSearchParams(location.search).get('deskT') : null
    start.current = () => {
      if (freezeAt !== null) {
        tl.seek(parseFloat(freezeAt)).pause() // dev aid: ?deskT=4.5
        if (tl.progress() === 1) enterOrbit()
      } else if (reduced) tl.progress(1)
      else gsap.delayedCall(0.3, () => tl.play())
    }
  }, [])

  /* ── camera handoff: timeline → OrbitControls ── */
  const v = useMemo(() => new THREE.Vector3(), [])
  const dolly = (s) => 1 - 0.35 * s // scroll push-in as a fraction of orbit distance
  const widenFor = (sz) => Math.max(1, (1.6 / (sz.width / sz.height)) ** 0.85)

  function enterOrbit() {
    const c = controls.current
    if (!c || mode.current === 'orbit') return
    // place the camera at the intro's end pose first: when the timeline is jumped to the end
    // (reduced motion, ?deskT) no frame has rendered that pose yet
    placeIntroCamera(get().size)
    c.target.copy(tmp.look) // pick up exactly where the intro camera is looking
    const dist = camera.position.distanceTo(c.target)
    orbit.current.base = dist / (dolly(smooth(fx.scroll)) * widenFor(get().size))
    orbit.current.home.setFromVector3(v.copy(camera.position).sub(c.target))
    // dev aid: ?deskInspect=laptop|mouse|monitor|… frames the camera close on one object
    const inspect = import.meta.env.DEV && new URLSearchParams(location.search).get('deskInspect')
    const target = inspect && flights.current[inspect]?.outer
    if (target) {
      // ?deskView=azimuth,elevation,distance[,targetHeight]
      const [az, el, d, h = 0.04] = (new URLSearchParams(location.search).get('deskView') || '0,0.5,0.45').split(',').map(Number)
      target.getWorldPosition(c.target).y += h
      camera.position.copy(c.target).add(v.setFromSphericalCoords(d, Math.PI / 2 - el, az))
      orbit.current.base = d / (dolly(smooth(fx.scroll)) * widenFor(get().size))
    }
    c.update()
    c.enabled = true
    mode.current = 'orbit'
    onDone?.()
  }

  function exitOrbit() {
    gsap.killTweensOf(orbit.current)
    if (controls.current) controls.current.enabled = false
    mode.current = 'intro'
  }

  // ease back to the home angle along the shortest arc
  function resetView() {
    const c = controls.current
    if (!c || mode.current !== 'orbit') return
    const sph = new THREE.Spherical().setFromVector3(v.copy(camera.position).sub(c.target))
    const home = orbit.current.home
    const dTheta = THREE.MathUtils.euclideanModulo(home.theta - sph.theta + Math.PI, Math.PI * 2) - Math.PI
    mode.current = 'reset'
    c.enabled = false
    gsap.to(sph, {
      theta: sph.theta + dTheta,
      phi: home.phi,
      duration: 1.1,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.copy(c.target).add(v.setFromSpherical(sph))
        camera.lookAt(c.target)
      },
      onComplete: () => {
        c.enabled = true
        mode.current = 'orbit'
      },
    })
  }

  // controls start disabled; touch: vertical swipes keep scrolling the page, horizontal swipes rotate
  useEffect(() => {
    const c = controls.current
    c.enabled = false
    const onStart = () => onOrbitStart?.()
    c.addEventListener('start', onStart)
    const id = requestAnimationFrame(() => (gl.domElement.style.touchAction = 'pan-y'))
    return () => {
      cancelAnimationFrame(id)
      c.removeEventListener('start', onStart)
    }
  }, [gl, onOrbitStart])

  /* ── per-frame: idle motion, lighting, camera ── */
  const frames = useRef(0)
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      cool: new THREE.Color(0xb9c6ff),
      warm: new THREE.Color(0xffd9b0),
      scroll: { pos: new THREE.Vector3(...CAMERA.scroll.pos), look: new THREE.Vector3(...CAMERA.scroll.look) },
    }),
    []
  )

  useFrame((state) => {
    // start the intro once shaders are warm and a few frames are on screen
    if (frames.current < 4 && ++frames.current === 4) {
      onReady?.()
      start.current?.()
    }

    const time = state.clock.elapsedTime
    const P = parts.current

    // hover bob while items wait / fly in (fades to zero as they land)
    for (const f of FLIGHTS) {
      const fl = flights.current[f.id]
      const h = fx.hover[f.id]
      fl.inner.position.y = Math.sin(time * 1.6 + fl.phase) * 0.015 * h
      fl.inner.rotation.z = Math.sin(time * 1.1 + fl.phase) * 0.05 * h
    }

    // lamp lighting
    const lvl = fx.lamp
    const L = P.lamp.userData
    if (L.lightStrip.material) L.lightStrip.material.emissiveIntensity = lvl * 6
    L.spot.intensity = lvl * 195 // RectAreaLight: luminance of the bar's face
    fill.current.intensity = lvl * 1.2
    hemi.current.intensity = THREE.MathUtils.lerp(0.8, 0.5, lvl)
    hemi.current.color.copy(tmp.cool).lerp(tmp.warm, lvl * 0.6)
    key.current.intensity = THREE.MathUtils.lerp(2.4, 1.0, lvl)

    setScreen(P.monitor.userData.screen, fx.mon)
    P.monitor.userData.setTyping?.(fx.type)
    setScreen(P.laptop.userData.screen, fx.lap * 0.95)

    // speaker rings breathe
    for (const [i, id] of ['speakerL', 'speakerR'].entries()) {
      const m = P[id].userData.glowMat
      m.emissiveIntensity = 1.6 + Math.sin(time * 2.2) * 0.5
      m.emissive.setHSL(0.68 + Math.sin(time * 0.7 + i) * 0.04, 1, 0.5)
    }

    impacts.update() // dust particles (only while a puff is alive)

    atmosphere.userData.dots.rotation.y = time * 0.02
    atmosphere.userData.dots.position.y = Math.sin(time * 0.3) * 0.05

    // the lamp's glow wash is a flat card: turn it to face the camera (around Y) so it reads from any angle
    L.glow.getWorldPosition(v)
    L.glow.lookAt(camera.position.x, v.y, camera.position.z)
    // …and fade it out as the view gets steep (from above/below it would read as a bright streak)
    const steep = Math.abs(v.sub(camera.position).normalize().y)
    L.glow.material.opacity = lvl * 0.3 * THREE.MathUtils.smoothstep(1 - steep, 0.45, 0.85)

    const s = smooth(fx.scroll)
    const sz = state.size

    // orbit: OrbitControls has already updated the angle this frame (it runs at priority -1);
    // we only set the distance, so scroll push-in and screen-fit compose with the user's rotation
    if (mode.current === 'orbit') {
      const c = controls.current
      v.copy(camera.position).sub(c.target).setLength(orbit.current.base * widenFor(sz) * dolly(s))
      camera.position.copy(c.target).add(v)
      return
    }
    if (mode.current === 'reset') return

    placeIntroCamera(sz)
  })

  // intro camera: timeline pull-back + scroll push-in, widened to fit narrow screens
  function placeIntroCamera(sz) {
    const s = smooth(fx.scroll)
    camPath.at(fx.camT, tmp.pos, tmp.look)
    tmp.pos.lerp(tmp.scroll.pos, s)
    tmp.look.lerp(tmp.scroll.look, s)
    tmp.pos.sub(tmp.look).multiplyScalar(widenFor(sz)).add(tmp.look)
    // impact nudge: a few millimetres of decaying jitter on the heaviest landing
    if (fx.shake > 0.001) {
      const n = performance.now() * 0.001
      tmp.pos.x += Math.sin(n * 83) * 0.003 * fx.shake
      tmp.pos.y += Math.sin(n * 97 + 1.3) * 0.003 * fx.shake
    }
    camera.position.copy(tmp.pos)
    camera.lookAt(tmp.look)
  }

  const flightRef = (id, layer) => (el) => {
    if (!el) return
    const f = (flights.current[id] ??= { phase: Math.random() * Math.PI * 2 })
    f[layer] = el
  }

  return (
    <>
      <hemisphereLight ref={hemi} args={[0xb9c6ff, 0x2a1a10, 0.8]} />
      <directionalLight
        ref={key}
        position={[-1.6, 2.6, 2.2]}
        intensity={2.4}
        color="#dfe6ff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-radius={3}
        shadow-camera-left={-1.4}
        shadow-camera-right={1.4}
        shadow-camera-top={1.4}
        shadow-camera-bottom={-1.4}
        shadow-camera-near={0.5}
        shadow-camera-far={8}
      />
      <directionalLight position={[1.8, 1.6, -2]} intensity={0.6} color="#7f8cff" />
      <pointLight ref={fill} position={[0, DESK_TOP + 0.9, 0.5]} intensity={0} distance={4} decay={1.5} color="#ffb36b" />

      <Part id="desk" kind="desk" register={register} />
      {FLIGHTS.map((f) => (
        <group key={f.id} ref={flightRef(f.id, 'outer')}>
          <group ref={flightRef(f.id, 'inner')}>
            <Part id={f.id} kind={kindOf(f.id)} register={register} />
          </group>
        </group>
      ))}
      {Object.entries(markers).map(([id, m]) => (
        <primitive key={id} object={m} />
      ))}
      <primitive object={atmosphere} />
      {impacts.objects.map((o) => (
        <primitive key={o.uuid} object={o} />
      ))}

      <OrbitControls
        ref={controls}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.75}
        enableZoom={false} // keep the mouse wheel for page scrolling
        enablePan={false} // keep the desk centred
        minPolarAngle={0.06} // nearly straight down…
        maxPolarAngle={Math.PI - 0.06} // …to nearly straight up from underneath
      />
    </>
  )
})

function setScreen(mesh, level) {
  const m = mesh.material
  if (!m) return
  if (m.isMeshBasicMaterial) m.color.setScalar(level)
  else m.emissiveIntensity = level
}
