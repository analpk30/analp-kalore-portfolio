import { useEffect, useState } from 'react'
import { profile } from '../data/portfolio'
import { GithubIcon, LinkedinIcon, TwitterIcon, MailIcon } from './Icons'
import { motion } from 'motion/react'
import DeskCanvas from './DeskCanvas'
import HeroBackground from './HeroBackground'
import { fadeUp, stagger } from './Section'

function useTyped(text, speed = 70) {
  const [out, setOut] = useState('')
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOut(text)
      return
    }
    let i = 0
    const id = setInterval(() => {
      i++
      setOut(text.slice(0, i))
      if (i >= text.length) clearInterval(id)
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])
  return out
}

export function SocialLinks({ className = '' }) {
  const { github, linkedin, twitter } = profile.socials
  const items = [
    github && { href: github, label: 'GitHub', Icon: GithubIcon },
    linkedin && { href: linkedin, label: 'LinkedIn', Icon: LinkedinIcon },
    twitter && { href: twitter, label: 'X / Twitter', Icon: TwitterIcon },
    { href: `mailto:${profile.email}`, label: 'Email', Icon: MailIcon },
  ].filter(Boolean)

  return (
    <div className={`flex gap-4 ${className}`}>
      {items.map(({ href, label, Icon }) => (
        <motion.a
          key={label}
          href={href}
          target={href.startsWith('mailto') ? undefined : '_blank'}
          rel="noreferrer"
          aria-label={label}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 400, damping: 22 }}
          className="rounded-md border border-border p-2 text-slate-400 transition-colors hover:border-accent hover:text-accent"
        >
          <Icon />
        </motion.a>
      ))}
    </div>
  )
}

const spring = { type: 'spring', stiffness: 400, damping: 24 }

export default function Hero() {
  const role = useTyped(profile.role)

  return (
    // full-screen stage: animated background → transparent 3D canvas → text overlay
    <section id="top" className="relative h-[100svh] min-h-[620px] w-full overflow-hidden">
      <HeroBackground />
      <DeskCanvas className="absolute inset-0 z-10" />

      {/* text overlay: clicks/drags pass through to the canvas except on the controls */}
      <div className="pointer-events-none relative z-20 mx-auto flex max-w-6xl gap-4 px-6 pt-24 sm:gap-6 sm:pt-28">
        {/* accent rail */}
        <motion.div
          className="flex flex-col items-center pt-2"
          initial={{ opacity: 0, scaleY: 0 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          style={{ originY: 0 }}
        >
          <span className="h-3.5 w-3.5 rounded-full bg-accent shadow-[0_0_14px_2px_rgba(52,211,153,0.6)]" />
          <span className="h-28 w-0.5 bg-gradient-to-b from-accent to-transparent sm:h-44" />
        </motion.div>

        <motion.div initial="hidden" animate="show" variants={stagger(0.12, 0.15)} className="max-w-xl">
          <motion.p variants={fadeUp} className="font-mono text-sm text-accent sm:text-base">
            Hi, my name is
          </motion.p>
          <motion.h1 variants={fadeUp} className="mt-1 text-4xl font-bold tracking-tight text-white sm:text-6xl">
            {profile.name}.
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-2 font-mono text-lg text-slate-400 sm:text-2xl">
            <span className="text-accent-2">$</span> {role}
            <span className="cursor text-accent">▍</span>
          </motion.p>
          <motion.p variants={fadeUp} className="mt-3 hidden max-w-[18.5rem] text-[15px] leading-relaxed text-slate-400 lg:block">
            {profile.tagline}
          </motion.p>

          <motion.div variants={fadeUp} className="pointer-events-auto mt-5 flex flex-wrap items-center gap-3">
            <motion.a
              href="#projects"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={spring}
              className="rounded-md bg-accent px-5 py-2.5 font-mono text-sm font-semibold text-bg transition-[background-color,box-shadow] hover:bg-accent/90 hover:shadow-[0_8px_30px_-6px_rgba(52,211,153,0.55)]"
            >
              View my work
            </motion.a>
            <motion.a
              href={profile.resumeUrl}
              target="_blank"
              rel="noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={spring}
              className="rounded-md border border-accent px-5 py-2.5 font-mono text-sm text-accent transition-colors hover:bg-accent/10"
            >
              Resume
            </motion.a>
          </motion.div>
        </motion.div>
      </div>

      {/* scroll-down indicator: outside the pointer-events-none overlay so it stays clickable */}
      <a
        href="#about"
        aria-label="Scroll to About"
        className="absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 sm:block"
      >
        <span className="flex h-14 w-8 justify-center rounded-full border-2 border-slate-500/70 p-1.5 transition-colors hover:border-accent">
          <motion.span
            className="h-2.5 w-2.5 rounded-full bg-accent"
            animate={{ y: [0, 22, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </span>
      </a>
    </section>
  )
}
