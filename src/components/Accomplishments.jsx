import { motion } from 'motion/react'
import Section, { fadeUp, stagger } from './Section'
import { accomplishments } from '../data/portfolio'
import { TrophyIcon } from './Icons'

export default function Accomplishments() {
  return (
    <Section id="accomplishments" index="05" title="Accomplishments">
      <motion.div variants={stagger(0.08)} className="grid gap-4 sm:grid-cols-2">
        {accomplishments.map((a) => (
          <motion.div key={a.title} variants={fadeUp} whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="flex gap-4 rounded-lg border border-border bg-surface/60 p-5 transition-colors hover:border-accent/60">
            <div className="shrink-0 self-start rounded-md bg-accent/10 p-2.5 text-accent">
              <TrophyIcon />
            </div>
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h3 className="font-semibold text-white">
                  {a.link ? (
                    <a href={a.link} target="_blank" rel="noreferrer" className="transition-colors hover:text-accent">
                      {a.title} <span className="font-mono text-xs text-accent">↗</span>
                    </a>
                  ) : (
                    a.title
                  )}
                </h3>
                {a.year && <span className="font-mono text-xs text-slate-500">{a.year}</span>}
              </div>
              <p className="mt-1 text-sm text-slate-400">{a.detail}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </Section>
  )
}
