import { useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { EASE } from './Section'

const links = [
  { href: '#about', label: 'About' },
  { href: '#skills', label: 'Skills' },
  { href: '#experience', label: 'Experience' },
  { href: '#projects', label: 'Projects' },
  { href: '#accomplishments', label: 'Achievements' },
  { href: '#contact', label: 'Contact' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const { scrollY } = useScroll()

  // hide while scrolling down, reveal on any scroll up
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 10)
    setHidden(y > 160 && y > prev && !open)
  })

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: hidden ? -80 : 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: EASE }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? 'border-b border-border bg-bg/85 backdrop-blur' : ''
      }`}
    >
      {/* links centred in the bar (Apple-style); on mobile only the menu toggle, at the right */}
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-end px-6 md:justify-center">
        <motion.ul
          className="hidden items-center gap-11 font-mono text-[15px] md:flex"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}
        >
          {links.map((l) => (
            <motion.li key={l.href} variants={{ hidden: { opacity: 0, y: -10 }, show: { opacity: 1, y: 0 } }}>
              <a href={l.href} className="group relative text-slate-400 transition-colors hover:text-accent">
                {l.label}
                <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            </motion.li>
          ))}
        </motion.ul>

        <motion.button
          whileTap={{ scale: 0.92 }}
          className="font-mono text-sm text-accent md:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Toggle menu"
        >
          {open ? '[close]' : '[menu]'}
        </motion.button>
      </nav>

      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            key="mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden border-t border-border px-6 font-mono text-sm md:hidden"
          >
            {links.map((l) => (
              <li key={l.href} className="first:pt-3 last:pb-4">
                <a href={l.href} onClick={() => setOpen(false)} className="block py-2 text-slate-300 hover:text-accent">
                  {l.label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
