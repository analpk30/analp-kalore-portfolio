import { motion } from 'motion/react'

export const EASE = [0.22, 1, 0.36, 1]

// Shared variants: a parent with `stagger` reveals its `fadeUp` children one after another.
export const stagger = (gap = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})
export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
}

export default function Section({ id, index, title, children }) {
  return (
    <motion.section
      id={id}
      className="mx-auto max-w-5xl px-6 py-20"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.15 }}
      variants={stagger(0.1)}
    >
      <motion.h2 variants={fadeUp} className="mb-10 flex items-center gap-3 text-2xl font-bold text-white sm:text-3xl">
        <span className="font-mono text-lg text-accent">{index}.</span>
        {title}
        <motion.span
          className="ml-4 h-px flex-1 origin-left bg-border"
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1, ease: EASE } } }}
        />
      </motion.h2>
      <motion.div variants={fadeUp}>{children}</motion.div>
    </motion.section>
  )
}
