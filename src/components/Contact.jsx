import { useState } from 'react'
import Section from './Section'
import { profile } from '../data/portfolio'
import { SocialLinks } from './Hero'

export default function Contact() {
  const [form, setForm] = useState({ name: '', message: '' })
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  // No backend needed: opens the visitor's email client with the message pre-filled.
  const onSubmit = (e) => {
    e.preventDefault()
    const subject = encodeURIComponent(`Portfolio contact from ${form.name}`)
    const body = encodeURIComponent(form.message)
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`
  }

  const input =
    'w-full rounded-md border border-border bg-bg px-4 py-3 font-mono text-sm text-slate-200 placeholder:text-slate-600 focus:border-accent focus:outline-none'

  return (
    <Section id="contact" index="06" title="Get In Touch">
      <div className="grid gap-12 md:grid-cols-2">
        <div>
          <p className="text-lg leading-relaxed">
            I'm currently open to new opportunities. Whether you have a question, a project idea, or just want to say hi,
            my inbox is always open.
          </p>
          <a href={`mailto:${profile.email}`} className="mt-6 inline-block font-mono text-accent hover:underline">
            {profile.email}
          </a>
          <SocialLinks className="mt-8" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-border bg-surface/60 p-6">
          <label className="block">
            <span className="mb-1 block font-mono text-xs text-slate-500">name</span>
            <input name="name" required value={form.name} onChange={update} placeholder="Jane Doe" className={input} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-xs text-slate-500">message</span>
            <textarea
              name="message"
              required
              rows={5}
              value={form.message}
              onChange={update}
              placeholder="Hi! I'd like to talk about…"
              className={input}
            />
          </label>
          <button type="submit" className="w-full rounded-md bg-accent py-3 font-mono text-sm font-semibold text-bg transition hover:bg-accent/85">
            send_message()
          </button>
        </form>
      </div>
    </Section>
  )
}
