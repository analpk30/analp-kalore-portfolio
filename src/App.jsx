import { MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Skills from './components/Skills'
import Experience from './components/Experience'
import Projects from './components/Projects'
import Accomplishments from './components/Accomplishments'
import Contact from './components/Contact'
import CustomCursor from './components/CustomCursor'
import { profile } from './data/portfolio'
import { useSmoothScroll } from './lib/useSmoothScroll'

function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gradient-to-r from-accent to-accent-2"
    />
  )
}

export default function App() {
  useSmoothScroll()

  return (
    // reducedMotion="user": Motion drops transform animations for users who ask for less motion
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      <CustomCursor />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Skills />
        <Experience />
        <Projects />
        <Accomplishments />
        <Contact />
      </main>
      <footer className="border-t border-border py-8 text-center font-mono text-xs text-slate-500">
        Designed & built by {profile.name} · © {new Date().getFullYear()}
      </footer>
    </MotionConfig>
  )
}
