import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import { INKS, INK_BY_ID, type InkId } from '../data/inks'
import { PRODUCTS } from '../data/products'
import { fc } from '../lib/cards'
import { CardImage } from '../components/CardView'
import { InkColorIcon, InkInlineText } from '../components/Icons'

/** Decks prontos que existem para cada dupla (vem da página de produtos) */
const pairKey = (a: InkId, b: InkId) => [a, b].sort().join('+')
const PRODUCT_PAIRS = new Map<string, { slug: string; name: string }[]>()
for (const p of PRODUCTS)
  for (const d of p.decks) {
    const k = pairKey(d.inks[0], d.inks[1])
    PRODUCT_PAIRS.set(k, [...(PRODUCT_PAIRS.get(k) ?? []), { slug: p.slug, name: `${p.setName} (${d.name})` }])
  }
const RECOMMENDED = new Set(INKS.flatMap((i) => i.pairs.map((p) => pairKey(i.id, p))))

export default function Inks() {
  useEffect(() => {
    document.title = 'Tintas · Lorcana BR · Fansite não oficial'
  }, [])

  return (
    <div>
      <PageHeader title="As seis tintas" sub="Cada carta tem uma tinta (cor). Um deck usa no máximo duas, e cada tinta joga de um jeito." />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <nav aria-label="Tintas" className="flex flex-wrap gap-x-6 gap-y-2 border-y border-line py-3 text-[0.95rem]">
          {INKS.map((i) => (
            <a key={i.id} href={`#${i.id}`} className="link whitespace-nowrap">
              <InkColorIcon ink={i.id} size="1.12em" className="mr-1.5" />
              {i.pt}
            </a>
          ))}
          <a href="#combinacoes" className="link whitespace-nowrap">
            Combinações
          </a>
        </nav>

        {INKS.map((ink) => (
          <section key={ink.id} id={ink.id} className="grid scroll-mt-20 gap-6 border-b border-line py-10 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
            <div>
              <h2 className="flex items-center gap-3 text-3xl font-bold">
                <InkColorIcon ink={ink.id} size={32} />
                {ink.pt}
              </h2>
              <p className="mt-1 text-fg-3">
                {ink.id} nas cartas, "{ink.nick}" na mesa
              </p>
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <p className="text-lg">{ink.vibe}</p>
                <p className="mt-3 text-fg-2">
                  <span className="font-semibold text-fg">Costuma ter:</span> {ink.traits.join(', ').toLowerCase()}.
                </p>
                <p className="mt-3 text-fg-2">
                  <span className="font-semibold text-fg">Combina com:</span>{' '}
                  {ink.pairs.map((p, i) => (
                    <span key={p}>
                      {i > 0 && ' e '}
                      <a href={`#${p}`} className="link whitespace-nowrap">
                        <InkColorIcon ink={p} size="1.05em" className="mr-1" />
                        {INK_BY_ID[p].pt}
                      </a>
                    </span>
                  ))}
                  .
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {ink.cards.map((k) => (
                  <CardImage key={k} card={fc(k)} />
                ))}
              </div>
            </div>
          </section>
        ))}

        <section className="grid gap-6 border-b border-line py-10 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
          <h2 className="text-3xl font-bold">Cartas de duas tintas</h2>
          <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <p className="max-w-[40rem] text-lg">
              Algumas cartas têm duas cores ao mesmo tempo. Elas contam como as duas, então só entram em um deck que use exatamente essas duas tintas.{' '}
              <InkInlineText text="A Minnie ao lado é Âmbar e Rubi." />
            </p>
            <div className="w-36">
              <CardImage card={fc('minnie-defender')} />
            </div>
          </div>
        </section>

        <PairMatrix />
      </div>
    </div>
  )
}

function PairMatrix() {
  return (
    <section id="combinacoes" className="scroll-mt-20 py-10">
      <h2 className="text-3xl font-bold">Combinações</h2>
      <p className="mt-2 max-w-2xl text-fg-2">
        As 15 duplas possíveis. Marcamos as que costumam funcionar bem e as que já têm deck pronto à venda, para começar sem montar nada.
      </p>
      <div className="mt-6">
        <table className="w-full border-collapse text-left text-[0.95rem]">
          <thead>
            <tr className="border-b border-gilt">
              <th className="py-2 pr-4 font-semibold">Dupla</th>
              <th className="hidden py-2 pr-4 font-semibold sm:table-cell">Combina bem</th>
              <th className="py-2 font-semibold">Deck pronto</th>
            </tr>
          </thead>
          <tbody>
            {INKS.flatMap((a, i) => INKS.slice(i + 1).map((b) => [a, b] as const)).map(([a, b]) => {
              const k = pairKey(a.id, b.id)
              const prods = PRODUCT_PAIRS.get(k) ?? []
              const rec = RECOMMENDED.has(k)
              return (
                <tr key={k} className="border-b border-line">
                  <td className="py-2.5 pr-4 align-top">
                    <span className="whitespace-nowrap">
                      <InkColorIcon ink={a.id} size="1.08em" className="mr-1" />
                      {a.pt} e{' '}
                      <InkColorIcon ink={b.id} size="1.08em" className="mr-1" />
                      {b.pt}
                    </span>
                    {rec && <span className="block text-sm text-fg-3 sm:hidden">combina bem</span>}
                  </td>
                  <td className="hidden py-2.5 pr-4 align-top text-fg-2 sm:table-cell">{rec ? 'Sim' : ''}</td>
                  <td className="py-2.5 align-top">
                    {prods.map((p, j) => (
                      <span key={p.slug + j}>
                        {j > 0 && ', '}
                        <Link to={`/produtos/${p.slug}`} className="link">
                          <InkInlineText text={p.name} />
                        </Link>
                      </span>
                    ))}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
