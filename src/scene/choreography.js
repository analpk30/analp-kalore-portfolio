import { DESK_TOP as T, MAT } from '../three/models'

const M = T + MAT.h // top of the felt desk mat

/*
 * RHYTHM — phrased like music: two slow beats, a quick fill, silence, then the payoff.
 *
 *   time (s)  0    1    2    3    4    5    6    7    8   8.8
 *   SLOW 1    base ▼(1.4)  monitor docks ▼(2.4) → screen wakes on the dock
 *   SLOW 2                laptop glides ▼(3.4), lid opens, screen wakes
 *   QUICK ×4                        L ▼4.05  R ▼4.30  plant ▼4.50  mouse ▼4.68
 *                                   (gaps tighten 0.25 → 0.20 → 0.18: a drum fill)
 *   PAUSE                                          ~0.8 s of stillness
 *   BUILD                                               lamp swings in ▼6.4, unfolds → 7.5
 *   BREATH                                                             0.25 s, dark
 *   PAYOFF                                                              flicker → light 7.75–8.7
 *
 * Slow beats use long flights with soft eases; the quick fill uses short flights with a snappy
 * expo.out so each item "snaps" into place. Items in the fill start while the laptop lid is still
 * opening, so the energy carries through without a gap — then everything stops for the pause.
 *
 * IMPACT (per item, optional) — fired at the moment of visual contact, not the tween's end:
 *   squash  scaleY at contact (1 = none); springs back with a damped elastic
 *   dust    particle count kicked out from the footprint edge
 *   ring    peak opacity of a faint shockwave ring on the desk (heavy items only)
 *   shake   camera nudge strength (the single heaviest hit)
 *   footprint  [w, d] the dust/ring emanate from (defaults to the marker size)
 *
 * Everything that flies in. Times are seconds on the master GSAP timeline.
 * `ease` drives position; `rotEase` drives rotation, so items can wobble into
 * place (back.out) without their position overshooting through the desk.
 */
const SNAP = 'expo.out' // quick-fill landing ease

export const FLIGHTS = [
  // ── SLOW 1: the stand's foot, then the monitor docks onto it ──
  {
    id: 'monitorBase',
    from: { p: [0, T + 0.62, -0.2], r: [0.35, 0, 0] },
    to: { p: [0, T, -0.2], r: [0, 0, 0] },
    at: 0.2,
    dur: 1.2, // lands 1.4
    marker: [0.26, 0.19],
    impact: { squash: 0.97, dust: 14, ring: 0.3 },
  },
  {
    id: 'monitor',
    from: { p: [0, T + 1.45, -0.24], r: [0, 0, 0] },
    to: { p: [0, T, -0.2], r: [0, 0, 0] },
    at: 0.8,
    dur: 1.6, // docks 2.4
    ease: 'power4.out',
    impact: { squash: 0.975, dust: 26, ring: 0.45, shake: 1, footprint: [0.26, 0.19] }, // the heaviest hit
  },
  // ── SLOW 2: the laptop, given room to breathe ──
  {
    id: 'laptop',
    from: { p: [-0.75, T + 0.55, 0.85], r: [-0.4, 0.7, 0.15] },
    to: { p: [0, M, 0.1], r: [0, 0, 0] }, // on the felt mat
    at: 2.0,
    dur: 1.4, // lands 3.4
    rotEase: 'back.out(1.2)',
    marker: [0.304, 0.215], // MacBook Air footprint
    impact: { squash: 0.985, dust: 16 }, // rigid aluminium: barely flexes
  },
  // ── QUICK ×4: short flights, snappy ease, accelerating gaps ──
  {
    id: 'speakerL',
    from: { p: [-1.05, T + 1.15, -0.05], r: [0.4, 1.1, 0.6] },
    to: { p: [-0.47, T, -0.08], r: [0, 0.22, 0] },
    at: 3.3,
    dur: 0.75, // lands 4.05
    ease: SNAP,
    rotEase: 'back.out(1.7)',
    marker: [0.21, 0.12],
    impact: { squash: 0.93, dust: 20, ring: 0.35 }, // fabric body: the softest squash
  },
  {
    id: 'speakerR',
    from: { p: [1.05, T + 1.2, -0.05], r: [0.4, -1.1, -0.6] },
    to: { p: [0.47, T, -0.08], r: [0, -0.22, 0] },
    at: 3.55,
    dur: 0.75, // lands 4.30 (+0.25)
    ease: SNAP,
    rotEase: 'back.out(1.7)',
    marker: [0.21, 0.12],
    impact: { squash: 0.93, dust: 20, ring: 0.35 },
  },
  {
    id: 'plant',
    from: { p: [-1.15, T + 0.95, -0.35], r: [0.3, -1.6, 0.4] },
    to: { p: [-0.69, T, -0.24], r: [0, 0.4, 0] },
    at: 3.8,
    dur: 0.7, // lands 4.50 (+0.20)
    ease: SNAP,
    rotEase: 'back.out(1.5)',
    marker: [0.17, 0.18],
    impact: { squash: 0.95, dust: 12 },
  },
  {
    id: 'mouse',
    // floats in view from the start (like the reference), then one quick spin down
    from: { p: [0.7, T + 0.42, 0.05], r: [0.5, -0.3 + Math.PI * 2, 0.4] },
    to: { p: [0.3, M, 0.14], r: [0, -0.3, 0] },
    at: 4.0,
    dur: 0.68, // lands 4.68 (+0.18), then the pause
    ease: SNAP,
    marker: [0.06, 0.115], // Magic Mouse footprint
    impact: { squash: 0.985, dust: 8 }, // rigid acrylic shell: barely flexes
  },
  // ── (pause 4.68 → ~5.5: nothing new enters) ──
  // ── BUILD: the lamp swings in from off-screen, clamps on, unfolds ──
  {
    id: 'lamp',
    from: { p: [1.45, T + 1.25, -0.32], r: [0, 0, -0.7] },
    to: { p: [0.78, T, -0.32], r: [0, 0, 0] }, // clamp on the slab's back edge
    at: 5.4,
    dur: 1.0, // clamps 6.4
    rotEase: 'back.out(1.4)',
    marker: [0.08, 0.08],
    impact: { dust: 10, footprint: [0.07, 0.08] }, // clamp bites the edge: dust, no squash
  },
]

export const LAMP_JOINTS = {
  folded: { lower: -0.15, upper: 2.5, head: -2.35 },
  open: { lower: 0.25, upper: 0.9, head: -1.15 },
  at: 6.15, // starts just before the clamp settles; joints finish ~7.49 (1.1 s each, 0.12 s stagger)
}

export const LID = { at: 2.9, dur: 1.2, open: -1.85 } // opens as the laptop settles, finishes inside the quick fill
// monitor wakes at visual docking (contact ≈ 2.04 s, see impacts.js), then its code types in
// at a steady pace and finishes just before the lamp's held breath, so the light lands on a
// completed screen
export const SCREENS = { monitorAt: 2.05, laptopAt: 3.75, typeAt: 2.4, typeDur: 4.9 }
export const LAMP_ON_AT = 7.75 // after a ~0.25 s held breath once the arm is fully extended
// The intro ends when both the camera path (last shot 8.5 s) and the light (~8.7 s) finish;
// orbit control unlocks then.

// Camera: a long lens (26° FOV) flattens perspective for a clean "product shot".
// During the intro it follows a curved, time-keyed path that covers each landing (see
// cameraPath.js: smooth Hermite spline, continuous velocity, settles at rest on the hero frame).
// Times are the items' VISUAL contact times (impacts.js), so the camera arrives as they touch down.
// Every shot stays in front of the desk and above the slab, so it never clips through objects.
// Close shots aim a little low: the hero lens shift pushes the image down, and this lifts the
// subject back into the frame.
const HERO = { pos: [0, 1.88, 3.42], look: [0, 0.98, 0] }

export const CAMERA = {
  fov: 26,
  path: [
    { t: 0.0, pos: [-0.5, 1.02, 1.6], look: [0, 0.78, -0.2] }, // opening: low front-left, on the base's landing spot
    { t: 1.2, pos: [-0.36, 1.04, 1.5], look: [0, 0.8, -0.2] }, // base touches down (1.18): slow push-in
    { t: 2.05, pos: [-0.18, 1.08, 1.42], look: [0, 0.95, -0.2] }, // monitor docks (2.04): tilt up as its screen wakes
    { t: 3.1, pos: [-0.04, 1.03, 1.26], look: [0, 0.72, 0.06] }, // laptop lands (3.13): low and close, lid opening
    { t: 3.9, pos: [-0.28, 1.02, 1.42], look: [-0.28, 0.76, -0.05] }, // left speaker (3.91): arc left
    { t: 4.8, pos: [-0.06, 1.18, 1.84], look: [0, 0.84, -0.05] }, // quick fill (R speaker, plant, mouse): ease out to catch all
    { t: 5.5, pos: [0.22, 1.3, 2.15], look: [0.12, 0.88, -0.08] }, // pause: slow drift right, anticipating the lamp
    { t: 6.3, pos: [0.5, 1.32, 2.05], look: [0.5, 0.95, -0.25] }, // lamp clamps (6.26)
    { t: 7.5, pos: [0.18, 1.62, 2.85], look: [0.06, 1.02, -0.05] }, // rise with the unfolding arm: reveal
    { t: 8.5, ...HERO }, // light blooms: settle at rest on the hero framing
  ],
  to: HERO, // the hero framing (also where orbit control starts)
  scroll: { pos: [0.33, 1.86, 2.1], look: [0, 1.0, -0.1] },
  // lens shift: moves the rendered image down (fraction of height) so the desk sits
  // below the hero text without tilting the camera
  shift: { desktop: 0.16, mobile: 0.2 },
}
