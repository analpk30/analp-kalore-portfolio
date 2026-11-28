import { motion } from 'motion/react'
import Section, { fadeUp, stagger } from './Section'
import { projects } from '../data/portfolio'
import { GithubIcon, ExternalIcon } from './Icons'

export default function Projects() {
  return (
    <Section id="projects" index="04" title="Projects">
      <motion.div variants={stagger(0.08)} className="grid gap-6 md:grid-cols-2">
        {projects.map((p) => (
          <motion.article
            key={p.title}
            variants={fadeUp} whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="group flex flex-col rounded-lg border border-border bg-surface/60 p-6 transition-colors hover:border-accent/60 hover:shadow-[0_12px_40px_-12px_rgba(52,211,153,0.25)]"
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="font-mono text-2xl text-accent">{'{ }'}</span>
              <div className="flex gap-3 text-slate-400">
                {p.github && (
                  <a href={p.github} target="_blank" rel="noreferrer" aria-label={`${p.title} source code`} className="hover:text-accent">
                    <GithubIcon />
                  </a>
                )}
                {p.live && (
                  <a href={p.live} target="_blank" rel="noreferrer" aria-label={`${p.title} live demo`} className="hover:text-accent">
                    <ExternalIcon />
                  </a>
                )}
              </div>
            </div>
            <h3 className="text-lg font-semibold text-white transition group-hover:text-accent">
              {p.title}
              {p.featured && <span className="ml-2 align-middle font-mono text-xs text-accent-2">★ featured</span>}
              {p.status && <span className="ml-2 align-middle font-mono text-xs text-accent-2">● {p.status}</span>}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.description}</p>
            {p.highlights?.length > 0 && (
              <ul className="mt-4 flex-1 space-y-2">
                {p.highlights.map((h) => (
                  <li key={h} className="flex gap-2.5 text-sm leading-relaxed text-slate-400">
                    <span className="font-mono text-accent">▹</span>
                    {h}
                  </li>
                ))}
              </ul>
            )}
            <ul className="mt-6 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-slate-500">
              {p.tech.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </motion.article>
        ))}
      </motion.div>
    </Section>
  )
}
