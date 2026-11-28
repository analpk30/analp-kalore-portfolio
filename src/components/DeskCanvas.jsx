import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

// three / R3F / drei / postprocessing load as a separate chunk so the page shell paints first
const DeskExperience = lazy(() => import('../scene/DeskExperience'))

const EASE = [0.22, 1, 0.36, 1]

const BTN =
  'rounded border border-border bg-bg/70 px-3 py-1 font-mono text-xs text-slate-400 backdrop-blur transition-colors hover:border-accent hover:text-accent'

export default function DeskCanvas({ className = '' }) {
  const wrapRef = useRef(null)
  const apiRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [interactive, setInteractive] = useState(false) // intro finished → orbit controls live
  const [rotated, setRotated] = useState(false) // user has dragged at least once
  const onReady = useCallback(() => setReady(true), [])
  const onDone = useCallback(() => setInteractive(true), [])
  const onOrbitStart = useCallback(() => setRotated(true), [])

  const resetView = () => {
    apiRef.current?.resetView()
    setRotated(false)
  }

  return (
    // caller positions this (e.g. absolute inset-0); children are positioned against it
    <div ref={wrapRef} className={className}>
      {/* opacity/translate only: scaling would change the measured canvas size */}
      <motion.div
        className={`absolute inset-0 ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
        initial={{ opacity: 0, y: 16 }}
        animate={ready ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 1.2, ease: EASE }}
        aria-label={interactive ? '3D desk setup — drag to rotate 360°' : undefined}
        aria-hidden={interactive ? undefined : 'true'}
        role={interactive ? 'img' : undefined}
      >
        <Suspense fallback={null}>
          <DeskExperience
            triggerRef={wrapRef}
            apiRef={apiRef}
            onReady={onReady}
            onDone={onDone}
            onOrbitStart={onOrbitStart}
          />
        </Suspense>
      </motion.div>

      <AnimatePresence>
        {!ready && (
          <motion.div
            key="loading"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 flex items-center justify-center font-mono text-sm text-slate-500"
          >
            loading scene<span className="cursor text-accent">▍</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute right-4 bottom-6 z-20 flex items-center gap-2 sm:right-6">
        {/* hint: appears when the scene becomes interactive, leaves on the first drag */}
        <AnimatePresence>
          {interactive && !rotated && (
            <motion.div
              key="hint"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.2 }}
              className="pointer-events-none flex items-center gap-2 rounded-full border border-border bg-bg/70 px-4 py-1.5 font-mono text-xs text-slate-400 backdrop-blur"
            >
              <motion.span
                className="text-accent"
                animate={{ x: [-3, 3, -3] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                ⟲
              </motion.span>
              drag to rotate · 360°
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {interactive && rotated && (
            <motion.button
              key="reset"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={resetView}
              className={BTN}
            >
              ⌖ reset view
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
