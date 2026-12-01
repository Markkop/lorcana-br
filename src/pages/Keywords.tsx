import { useEffect, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { KEYWORDS, type Keyword } from '../data/keywords'
import { fc } from '../lib/cards'
import { CardImage } from '../components/CardView'
import { Icons } from '../components/RichText'

const GROUPS: [Keyword['group'], string, string][] = [
  ['defesa', 'Defesa', 'Deixam o personagem difícil de desafiar ou de escolher.'],
  ['ataque', 'Ataque', 'Mudam quando e como o personagem desafia.'],
  ['utilidade', 'Ajuda', 'Reforçam outros personagens ou o canto.'],
  ['jogada', 'Jeitos de jogar a carta', 'Mudam o custo ou o que acontece ao jogar.'],
]
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Keywords() {
  const [q, setQ] = useState('')
  useEffect(() => {
    document.title = 'Palavras-chave · Lorcana BR'
  }, [])
  const match = (k: Keyword) => norm(k.pt + ' ' + k.en + ' ' + k.short).includes(norm(q))
  const total = KEYWORDS.filter(match).length

  return (
    <div>
      <PageHeader title="Palavras-chave" sub="Nas cartas elas aparecem em inglês, em negrito, seguidas de um lembrete em itálico. Aqui está o que cada uma faz." />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-sm">
          <label htmlFor="kw-q" className="label">
            Buscar palavra-chave
          </label>
          <input id="kw-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Evasive, Guarda-costas…" className="field mt-1" />
          {q && (
            <p className="mt-2 text-sm text-ink-3" aria-live="polite">
              {total === 0 ? 'Nenhuma palavra-chave com esse nome.' : `${total} encontrada${total > 1 ? 's' : ''}.`}
            </p>
          )}
        </div>

        {GROUPS.map(([g, title, desc]) => {
          const list = KEYWORDS.filter((k) => k.group === g && match(k))
          if (!list.length) return null
          return (
            <section key={g} className="mt-12">
              <div className="flex flex-wrap items-baseline gap-x-4 border-b border-ink pb-2">
                <h2 className="text-2xl font-bold">{title}</h2>
                <p className="text-ink-3">{desc}</p>
              </div>
              {list.map((k) => (
                <article key={k.en} id={k.en.toLowerCase().replace(/ /g, '-')} className="grid scroll-mt-20 gap-4 border-b border-rule py-6 sm:grid-cols-[minmax(0,1fr)_7rem] sm:gap-8 lg:grid-cols-[15rem_minmax(0,1fr)_7rem]">
                  <div>
                    <h3 className="text-xl font-bold">{k.pt}</h3>
                    <p className="text-ink-3">{k.en}</p>
                  </div>
                  <div className="max-w-[38rem]">
                    <p className="text-lg">
                      <Icons text={k.short} />
                    </p>
                    <p className="mt-2 italic text-ink-2">
                      Na carta: <Icons text={`“${k.reminder}”`} />
                    </p>
                    <p className="mt-2 text-ink-2">
                      <Icons text={k.tip} />
                    </p>
                  </div>
                  <div className="w-24 sm:w-full">
                    <CardImage card={fc(k.card)} />
                  </div>
                </article>
              ))}
            </section>
          )
        })}

        {(!q || norm('shift variacoes universal combo temporary').includes(norm(q)) || norm(q).includes('shift')) && (
        <section className="mt-12 max-w-3xl">
          <h2 className="border-b border-ink pb-2 text-2xl font-bold">Variações de Shift</h2>
          <dl>
            {[
              ['Universal Shift', 'Pode ir por cima de qualquer personagem seu.'],
              ['Combo Shift', 'Por cima de um de dois nomes, ou dos dois juntos.'],
              ['Temporary Shift', 'No fim do turno, a carta volta para a mão.'],
              ['[Classe] Shift', 'Por cima de qualquer personagem daquela classificação, como Puppy Shift.'],
            ].map(([t, d]) => (
              <div key={t} className="grid gap-1 border-b border-rule py-3 sm:grid-cols-[12rem_1fr] sm:gap-6">
                <dt className="font-semibold">{t}</dt>
                <dd className="text-ink-2">{d}</dd>
              </div>
            ))}
          </dl>
        </section>
        )}
      </div>
    </div>
  )
}
