import Section from './Section'
import { experience } from '../data/portfolio'

export default function Experience() {
  return (
    <Section id="experience" index="03" title="Experience & Education">
      <ol className="relative ml-2 border-l border-border">
        {experience.map((job) => (
          <li key={job.title + job.org} className="mb-10 ml-6 last:mb-0">
            <span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-accent bg-bg" />
            <p className="font-mono text-xs text-slate-500">{job.period}</p>
            <h3 className="mt-1 text-lg font-semibold text-white">
              {job.title} <span className="text-accent">@ {job.org}</span>
            </h3>
            {job.points.length > 0 && (
            <ul className="mt-3 space-y-2">
              {job.points.map((pt) => (
                <li key={pt} className="flex gap-3 text-slate-400">
                  <span className="mt-0.5 font-mono text-accent">▹</span>
                  {pt}
                </li>
              ))}
            </ul>
            )}
            {job.coursework && (
              <div className="mt-3">
                <p className="font-mono text-xs text-slate-500">Relevant coursework</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {job.coursework.map((c) => (
                    <span key={c} className="rounded border border-border bg-surface/60 px-3 py-1 font-mono text-xs text-slate-300">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
    </Section>
  )
}
