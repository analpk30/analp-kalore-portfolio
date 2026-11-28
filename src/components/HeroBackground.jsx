import { useMemo } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'

/*
 * Animated topographic contour lines behind the hero.
 *
 * Performance design (this sits behind a WebGL scene, so it must cost ~nothing per frame):
 *  • Each cluster is its own <svg> inside a <div>; the DIV rotates. HTML elements with a CSS
 *    transform animation get their own compositor layer, so the rings are rasterised ONCE and
 *    the GPU just rotates the bitmap. (Rotating an SVG <g> instead would repaint every path,
 *    every frame.)
 *  • The travelling lights are tiny circles moving along the contours (SMIL animateMotion) on a
 *    separate layer, so each frame only repaints a few small dots. No CSS filters.
 *  • Reduced motion: no rotation (CSS) and no travelling lights.
 */

// Layout space the clusters are designed in; it maps to the hero's width (1600 → 100vw).
const SPACE_W = 1600
const SPACE_H = 900

// One cluster of nested, warped rings. Each ring's warp drifts slightly from the last,
// which is what makes nested rings read as terrain contours.
function contourPaths({ cx, cy, count, r0, gap, seed }) {
  const steps = 120
  const paths = []
  for (let i = 0; i < count; i++) {
    const R = r0 + i * gap
    let d = ''
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps) * Math.PI * 2
      const warp =
        1 +
        0.17 * Math.sin(3 * t + seed + i * 0.11) +
        0.07 * Math.sin(5 * t - seed * 1.3 + i * 0.07) +
        0.035 * Math.sin(9 * t + seed * 0.7 + i * 0.05)
      const x = cx + Math.cos(t) * R * warp
      const y = cy + Math.sin(t) * R * warp * 0.82
      d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
    }
    paths.push(d + 'Z')
  }
  return paths
}

const CLUSTERS = [
  { key: 'left', cx: 60, cy: 120, count: 34, r0: 40, gap: 15, seed: 0.6, spin: 'topo-spin 140s linear infinite' },
  { key: 'right', cx: 1520, cy: 700, count: 40, r0: 50, gap: 15, seed: 2.1, spin: 'topo-spin 170s linear infinite reverse' },
]

export default function HeroBackground() {
  const reduced = useReducedMotion()
  const clusters = useMemo(
    () =>
      CLUSTERS.map((c) => {
        const box = Math.ceil((c.r0 + c.count * c.gap) * 1.35 * 2) // square that contains the warped rings
        return { ...c, box, paths: contourPaths(c) }
      }),
    []
  )

  // gentle parallax: the background drifts up slower than the page
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 900], [0, -120])

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.div className="absolute inset-0" style={{ y }}>
        {clusters.map((c) => (
          <div
            key={c.key}
            className="topo-cluster absolute"
            style={{
              // centre the square on (cx, cy), sized relative to the viewport width
              width: `${(c.box / SPACE_W) * 100}vw`,
              height: `${(c.box / SPACE_W) * 100}vw`,
              left: `calc(${(c.cx / SPACE_W) * 100}vw - ${(c.box / SPACE_W) * 50}vw)`,
              top: `calc(${(c.cy / SPACE_H) * 100}% - ${(c.box / SPACE_W) * 50}vw)`,
              animation: c.spin,
            }}
          >
            <svg className="absolute inset-0 h-full w-full" viewBox={`${c.cx - c.box / 2} ${c.cy - c.box / 2} ${c.box} ${c.box}`}>
              <defs>
                <linearGradient id={`topo-${c.key}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent)" />
                  <stop offset="100%" stopColor="var(--color-accent-2)" />
                </linearGradient>
              </defs>
              {c.paths.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={`url(#topo-${c.key})`}
                  strokeWidth={1}
                  // brighter near the centre of each cluster, fading outwards
                  strokeOpacity={0.08 + 0.3 * (1 - i / c.count)}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {/* travelling points of light: own layer, so only these few dots repaint */}
            {!reduced && (
              <svg
                className="absolute inset-0 h-full w-full will-change-transform"
                viewBox={`${c.cx - c.box / 2} ${c.cy - c.box / 2} ${c.box} ${c.box}`}
              >
                {c.paths
                  .filter((_, i) => i % 7 === 3)
                  .map((d, i) => (
                    <g key={i}>
                      <circle r="7" fill="var(--color-accent)" opacity="0.22" />
                      <circle r="2.2" fill="var(--color-accent)" />
                      <animateMotion dur={`${16 + i * 5}s`} begin={`${-i * 3.1}s`} repeatCount="indefinite" path={d} />
                    </g>
                  ))}
              </svg>
            )}
          </div>
        ))}
      </motion.div>

      {/* soft fade into the page at the bottom of the hero */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
    </div>
  )
}
