import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PageHeader } from '../components/Layout'
import { KEYWORDS, type Keyword } from '../data/keywords'
import { fc } from '../lib/cards'
import { HoloCard } from '../components/CardView'
import { Icons } from '../components/RichText'

const GROUPS: [Keyword['group'] | 'all', string][] = [
  ['all', 'Todas'],
  ['defesa', '🛡️ Defesa'],
  ['ataque', '⚔️ Ataque'],
  ['utilidade', '🤝 Utilidade'],
  ['jogada', '🦋 Jogadas'],
]

export default function Keywords() {
  const [g, setG] = useState<(typeof GROUPS)[number][0]>('all')
  const [q, setQ] = useState('')
  useEffect(() => {
    document.title = 'Palavras-chave · Lorcana BR'
  }, [])
  const list = KEYWORDS.filter((k) => (g === 'all' || k.group === g) && (k.pt + k.en + k.short).toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <PageHeader kicker="Habilidades" title="Palavras-chave" sub="Nas cartas elas aparecem em inglês, em negrito. Aqui está o que cada uma faz." />
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap items-center gap-2">
          {GROUPS.map(([id, t]) => (
            <button
              key={id}
              onClick={() => setG(id)}
              className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${g === id ? 'border-gold-300 bg-gold-300 text-night-950' : 'border-white/15 text-white/70 hover:text-white'}`}
            >
              {t}
            </button>
          ))}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar (ex.: Evasive)"
            className="ml-auto w-full rounded-full border border-white/15 bg-night-900/70 px-4 py-2 text-sm outline-none focus:border-gold-300/60 sm:w-64"
          />
        </div>

        <motion.div layout className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <AnimatePresence>
            {list.map((k) => (
              <motion.article
                layout
                key={k.en}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="panel group flex min-w-0 gap-3 p-4 sm:gap-5 sm:p-5"
              >
                <div className="w-[5.5rem] shrink-0 min-[420px]:w-28 sm:w-36">
                  <HoloCard card={fc(k.card)} className={fc(k.card).landscape ? 'mt-8' : ''} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{k.emoji}</span>
                    <h2 className="font-display text-xl font-bold leading-tight text-gold-100 [overflow-wrap:anywhere] sm:text-2xl">{k.pt}</h2>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/40">{k.en}</p>
                  <p className="mt-2 text-base font-bold leading-snug text-white sm:text-lg">
                    <Icons text={k.short} />
                  </p>
                  <p className="mt-2 rounded-xl bg-night-950/50 p-3 text-sm italic text-white/65">
                    <Icons text={`“${k.reminder}”`} />
                  </p>
                  <p className="mt-2 text-sm text-gold-100/80">
                    💡 <Icons text={k.tip} />
                  </p>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && <p className="mt-10 text-center text-white/50">Nada encontrado.</p>}

        <div className="panel mt-12 p-6">
          <h3 className="font-display text-2xl font-bold text-gold-100">Variações de Shift</h3>
          <div className="mt-3 grid gap-3 text-sm text-white/75 sm:grid-cols-2 lg:grid-cols-4">
            <p>
              <b className="text-white">Universal Shift</b> — pode ir sobre qualquer personagem seu.
            </p>
            <p>
              <b className="text-white">Combo Shift</b> — sobre um de dois nomes (ou os dois juntos).
            </p>
            <p>
              <b className="text-white">Temporary Shift</b> — no fim do turno, volta para a mão.
            </p>
            <p>
              <b className="text-white">[Classe] Shift</b> — ex.: Puppy Shift, sobre qualquer personagem daquela classificação.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
