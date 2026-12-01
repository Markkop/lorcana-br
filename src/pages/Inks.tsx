import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { PageHeader } from '../components/Layout'
import { INKS, INK_BY_ID, type InkId } from '../data/inks'
import { fc } from '../lib/cards'
import { HoloCard } from '../components/CardView'

const QUESTIONS: { q: string; a: [string, InkId[]][] }[] = [
  {
    q: 'Num filme da Disney, você torce para…',
    a: [
      ['A turma unida no final', ['Amber']],
      ['O feiticeiro misterioso', ['Amethyst']],
      ['O malandro esperto', ['Emerald']],
      ['O herói que parte pra cima', ['Ruby']],
      ['A gênia que planeja tudo', ['Sapphire']],
      ['O guerreiro que aguenta tudo', ['Steel']],
    ],
  },
  {
    q: 'Seu jeito de vencer:',
    a: [
      ['Muitos personagens ao mesmo tempo', ['Amber', 'Steel']],
      ['Comprar cartas e ter opções', ['Amethyst', 'Sapphire']],
      ['Pegar o oponente de surpresa', ['Emerald', 'Ruby']],
      ['Destruir tudo que aparecer', ['Steel', 'Ruby']],
    ],
  },
  {
    q: 'Escolha um objeto mágico:',
    a: [
      ['Um microfone', ['Amber']],
      ['Um espelho mágico', ['Amethyst']],
      ['Uma lâmpada com gênio', ['Emerald']],
      ['Uma espada', ['Ruby', 'Steel']],
      ['Um tinteiro sem fim', ['Sapphire']],
    ],
  },
]

export default function Inks() {
  const loc = useLocation()
  useEffect(() => {
    document.title = 'Tintas · Lorcana BR'
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 150)
  }, [loc.hash])

  return (
    <div>
      <PageHeader kicker="As cores" title="As 6 tintas" sub="Cada tinta tem uma personalidade. Seu deck combina até duas." />

      <div className="sticky top-16 z-30 border-y border-gold-400/10 bg-night-900/70 backdrop-blur-xl">
        <div className="scrollbar-thin mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3">
          {INKS.map((i) => (
            <a key={i.id} href={`#${i.id}`} className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-sm font-bold text-white/80 hover:border-white/40">
              <span className="h-3 w-3 rounded-full" style={{ background: i.color, boxShadow: `0 0 8px ${i.color}` }} />
              {i.pt}
            </a>
          ))}
          <a href="#quiz" className="shrink-0 rounded-full bg-gold-300/15 px-3 py-1.5 text-sm font-bold text-gold-100 ring-1 ring-gold-300/40">
            ✦ Qual é a sua?
          </a>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-7xl space-y-10 px-4">
        {INKS.map((ink, idx) => (
          <motion.section
            key={ink.id}
            id={ink.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            className="scroll-mt-36 overflow-hidden rounded-3xl border"
            style={{
              borderColor: ink.color + '55',
              background: `radial-gradient(800px 400px at ${idx % 2 ? '0%' : '100%'} 0%, ${ink.glow.replace(/[\d.]+\)$/, '0.28)')}, transparent 70%), linear-gradient(180deg, rgba(19,28,61,.8), rgba(10,15,36,.9))`,
            }}
          >
            <div className={`grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.3fr] ${idx % 2 ? 'lg:[&>*:first-child]:order-2' : ''}`}>
              <div>
                <div className="flex items-center gap-4">
                  <span
                    className="h-16 w-16 shrink-0 rounded-full"
                    style={{ background: `radial-gradient(circle at 35% 30%, #fff9, ${ink.color} 45%, #000a)`, boxShadow: `0 0 40px ${ink.glow}` }}
                  />
                  <div>
                    <h2 className="font-display text-4xl font-bold sm:text-5xl" style={{ color: ink.color, textShadow: `0 0 30px ${ink.glow}` }}>
                      {ink.pt}
                    </h2>
                    <p className="text-sm uppercase tracking-widest text-white/50">
                      {ink.id} · “{ink.nick}”
                    </p>
                  </div>
                </div>
                <p className="mt-5 font-display text-2xl text-white">{ink.motto}</p>
                <p className="mt-1 text-lg text-white/70">{ink.vibe}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {ink.traits.map((t) => (
                    <span key={t} className="rounded-full border px-3 py-1 text-sm font-bold" style={{ borderColor: ink.color + '88', background: ink.color + '1f' }}>
                      {t}
                    </span>
                  ))}
                </div>
                <p className="mt-6 text-sm font-bold uppercase tracking-widest text-white/45">Combina bem com</p>
                <div className="mt-2 flex gap-2">
                  {ink.pairs.map((p) => (
                    <a key={p} href={`#${p}`} className="flex items-center gap-2 rounded-full bg-night-950/50 px-3 py-1.5 text-sm font-bold">
                      <span className="h-3 w-3 rounded-full" style={{ background: INK_BY_ID[p].color }} />
                      {INK_BY_ID[p].pt}
                    </a>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:gap-4">
                {ink.cards.map((k, i) => (
                  <motion.div key={k} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className={i % 2 ? 'mt-6' : ''}>
                    <HoloCard card={fc(k)} />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.section>
        ))}

        <section className="panel grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[220px_1fr]">
          <div className="mx-auto w-48">
            <HoloCard card={fc('minnie-defender')} />
          </div>
          <div>
            <span className="chip">Novidade</span>
            <h2 className="mt-3 font-display text-3xl font-bold">Cartas de duas tintas</h2>
            <p className="mt-2 text-white/70">
              Algumas cartas têm duas cores ao mesmo tempo. Elas contam como as duas — então só entram em um deck que use exatamente essas tintas.
            </p>
          </div>
        </section>

        <InkQuiz />
      </div>
    </div>
  )
}

function InkQuiz() {
  const [step, setStep] = useState(0)
  const [score, setScore] = useState<Record<string, number>>({})
  const done = step >= QUESTIONS.length
  const top = Object.entries(score)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k]) => INK_BY_ID[k as InkId])
  while (done && top.length < 2) top.push(INKS.find((i) => !top.includes(i))!)

  return (
    <section id="quiz" className="panel relative scroll-mt-36 overflow-hidden p-6 sm:p-10">
      <h2 className="font-display text-3xl font-bold">
        ✦ Qual dupla de tintas combina com você<span className="text-gold-300">?</span>
      </h2>
      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="mt-6">
            <p className="text-sm font-bold text-white/50">
              {step + 1}/{QUESTIONS.length}
            </p>
            <h3 className="mt-1 text-2xl font-bold">{QUESTIONS[step].q}</h3>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {QUESTIONS[step].a.map(([t, inks]) => (
                <button
                  key={t}
                  onClick={() => {
                    const s = { ...score }
                    inks.forEach((i) => (s[i] = (s[i] ?? 0) + 2 / inks.length))
                    setScore(s)
                    setStep(step + 1)
                  }}
                  className="rounded-2xl border border-white/15 bg-night-900/60 px-5 py-4 text-left font-bold transition hover:-translate-y-0.5 hover:border-gold-300/60"
                >
                  {t}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="r" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mt-6 text-center">
            <div className="flex justify-center -space-x-4">
              {top.map((i) => (
                <span key={i.id} className="h-24 w-24 rounded-full border-4 border-night-900" style={{ background: `radial-gradient(circle at 35% 30%, #fff9, ${i.color} 45%, #000a)`, boxShadow: `0 0 50px ${i.glow}` }} />
              ))}
            </div>
            <h3 className="mt-4 font-display text-4xl font-bold">
              <span style={{ color: top[0].color }}>{top[0].pt}</span> + <span style={{ color: top[1].color }}>{top[1].pt}</span>
            </h3>
            <p className="mt-2 text-white/70">
              {top[0].motto} com {top[1].motto.toLowerCase()}.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <a href={`#${top[0].id}`} className="btn-gold">
                Conhecer {top[0].pt}
              </a>
              <button
                className="btn-ghost"
                onClick={() => {
                  setStep(0)
                  setScore({})
                }}
              >
                ⟳ Refazer
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
