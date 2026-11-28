import Section from './Section'
import { about, profile } from '../data/portfolio'

export default function About() {
  const initials = profile.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <Section id="about" index="01" title="About Me">
      <div className="grid items-start gap-12 md:grid-cols-[3fr_2fr]">
        <div className="space-y-4 text-lg leading-relaxed">
          <p>{about[0]}</p>
          <ul className="space-y-3 text-base">
            {about.slice(1).map((p) => (
              <li key={p} className="flex gap-3 text-slate-400">
                <span className="mt-0.5 font-mono text-accent">▹</span>
                {p}
              </li>
            ))}
          </ul>
          <p className="font-mono text-sm text-slate-500">📍 {profile.location}</p>
        </div>

        <div className="group relative mx-auto w-56 sm:w-64">
          <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-lg border-2 border-accent transition group-hover:translate-x-2 group-hover:translate-y-2" />
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-surface">
            {profile.photo ? (
              <img src={profile.photo} alt={profile.name} className="h-full w-full object-cover" />
            ) : (
              <span className="font-mono text-6xl font-bold text-accent">{initials}</span>
            )}
          </div>
        </div>
      </div>
    </Section>
  )
}
