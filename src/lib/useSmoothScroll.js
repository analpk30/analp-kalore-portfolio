import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'

/**
 * Lenis smooth scrolling, driven by GSAP's ticker rather than its own rAF loop.
 * Lenis, ScrollTrigger, GSAP tweens and the 3D renderer then all advance on the
 * same frame, so scroll-linked animation never drifts or stutters against the scroll.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.1,
      anchors: { offset: -72 }, // nav links glide to sections, clearing the fixed navbar
      // respectReducedMotion defaults to true: scrolling becomes 1:1 for those users
    })
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])
}
