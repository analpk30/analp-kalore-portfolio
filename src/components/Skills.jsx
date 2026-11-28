import { motion } from 'motion/react'
import Section, { fadeUp, stagger } from './Section'
import { skills } from '../data/portfolio'

export default function Skills() {
  return (
    <Section id="skills" index="02" title="Skills">
      <motion.div variants={stagger(0.08)} className="grid gap-6 sm:grid-cols-2">
        {skills.map((group) => (
          <motion.div key={group.category} variants={fadeUp} whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="rounded-lg border border-border bg-surface/60 p-6 transition-colors hover:border-accent/60">
            <h3 className="mb-4 font-mono text-sm text-accent">
              <span className="text-slate-500">const</span> {group.category.toLowerCase()} =
            </h3>
            <div className="flex flex-wrap gap-2">
              {group.items.map((s) => (
                <span key={s} className="rounded border border-border bg-bg px-3 py-1 font-mono text-sm text-slate-300">
                  {s}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </Section>
  )
}
