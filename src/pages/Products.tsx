import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import { CardImage, useCardModal } from '../components/CardView'
import { CostBadge, InkColorIcon, InkInlineText } from '../components/Icons'
import { RulesLine } from '../components/RichText'
import { CardBack } from '../components/CardBack'
import { loadAllCards, type Card, TYPE_PT, RARITY_PT as CARD_RARITY_PT } from '../lib/cards'
import { INK_BY_ID, type InkId } from '../data/inks'
import { DECKS, PRODUCTS, PRODUCT_BY_SLUG, RARITY_ORDER, RARITY_PT, PACK_ODDS, type Product, type ProductDeck, type Rarity } from '../data/products'
import NotFound from './NotFound'

type Db = { byId: Map<string, Card>; cards: Card[] }

function useDb() {
  const [db, setDb] = useState<Db | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    loadAllCards()
      .then((d) => setDb({ cards: d.cards, byId: new Map(d.cards.map((c) => [c.id, c])) }))
      .catch(() => setErr(true))
  }, [])
  return { db, err }
}

function Inks({ inks, sep = ', ' }: { inks: InkId[]; sep?: string }) {
  return (
    <span>
      {inks.map((i, k) => (
        <span key={i}>
          {k > 0 && sep}
          <span className="whitespace-nowrap">
            <InkColorIcon ink={i} size="1.08em" className="mr-1" />
            {INK_BY_ID[i].pt}
          </span>
        </span>
      ))}
    </span>
  )
}

function Covers({ p, db, size = 'sm' }: { p: Product; db: Db | null; size?: 'sm' | 'lg' }) {
  const covers = (DECKS.covers[p.slug] ?? []).map((id) => db?.byId.get(id)).filter(Boolean) as Card[]
  const w = size === 'lg' ? 'w-[46%]' : 'w-[44%]'
  return (
    <div className="plate mat flex aspect-[4/3] items-center justify-center gap-[3%] px-[6%] transition-[border-color] duration-200 group-hover:border-gold/70">
      {covers.length
        ? covers.map((c) => (
            <div key={c.id} className={w}>
              <CardImage card={size === 'lg' ? { ...c, imgSmall: c.img } : c} foil onClick={size === 'lg' ? undefined : null} eager />
            </div>
          ))
        : [0, 1].map((i) => <div key={i} className={`${w} aspect-[674/940] rounded bg-line/60`} />)}
    </div>
  )
}

/* ------------------------------------------------------------------ */
export default function Products() {
  const { slug } = useParams()
  const { db, err } = useDb()
  if (slug) {
    const p = PRODUCT_BY_SLUG[slug]
    return p ? <ProductPage p={p} db={db} err={err} /> : <NotFound />
  }
  return <ProductList db={db} />
}

function ProductList({ db }: { db: Db | null }) {
  useEffect(() => {
    document.title = 'Produtos · Lorcana BR · Fansite não oficial'
  }, [])
  return (
    <div>
      <PageHeader title="Produtos" sub="Decks iniciais e kits: o que vem em cada caixa, carta por carta, e o que pode sair nos boosters." />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ul className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0">
          {PRODUCTS.map((p) => (
            <li key={p.slug}>
              <Link to={`/produtos/${p.slug}`} className="group block">
                <Covers p={p} db={db} />
                <p className="mt-4 text-fg-3">
                  {p.kind} · {p.setName}
                </p>
                <h2 className="mt-1 text-xl font-bold group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                  <InkInlineText text={p.kind === 'Deck Inicial' ? p.short : p.title} />
                </h2>
                <p className="mt-1 text-fg-2">{p.blurb}</p>
                {p.inks.length > 0 && p.kind !== 'Deck Inicial' && (
                  <p className="mt-2 text-[0.95rem]">
                    <Inks inks={p.inks} />
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-14 max-w-2xl text-[0.95rem] text-fg-3">
          Listas compiladas de lojas e sites da comunidade; a Ravensburger não publica as listas dos decks. As fontes estão em cada produto. Preço e disponibilidade variam
          por loja.
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
function ProductPage({ p, db, err }: { p: Product; db: Db | null; err: boolean }) {
  useEffect(() => {
    document.title = `${p.title} · Produtos · Lorcana BR · Fansite não oficial`
    window.scrollTo({ top: 0 })
  }, [p])
  const promo = p.promo ? db?.byId.get(DECKS['rapunzel-promo'][0].id) : undefined
  const scrollToDeck = (key: string) => {
    const el = document.getElementById(`deck-${key}`)
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <Link to="/produtos" className="link text-fg-2">
        Todos os produtos
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-14">
        <div>
          <p className="text-fg-3">
            {p.kind} · {p.release}
          </p>
          <h1 className="mt-1 text-[2rem] font-bold [overflow-wrap:anywhere] sm:text-[2.8rem]">
            <InkInlineText text={p.title.replace(' · ', ': ')} />
          </h1>
          <p className="mt-3 text-lg text-fg-2">{p.blurb}</p>
          {p.inks.length > 0 && p.kind !== 'Deck Inicial' && (
            <p className="mt-3">
              <Inks inks={p.inks} />
            </p>
          )}
          {p.note && <p className="mt-5 rounded-md border border-gilt/80 bg-gold/[0.05] px-4 py-3 text-fg-2">{p.note}</p>}

          <h2 className="mt-10 text-xl font-bold">Na caixa</h2>
          <table className="mt-2 w-full border-collapse">
            <tbody>
              {p.contents.map((c) => (
                <tr key={c.label} className="border-b border-line align-baseline">
                  <td className="w-12 py-2.5 pr-3 text-right text-xl font-bold tabular-nums">{c.n}</td>
                  <td className="py-2.5">
                    {c.label}
                    {c.sub && <span className="block text-[0.92rem] text-fg-3">{c.sub}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="md:pt-8">
          <Covers p={p} db={db} size="lg" />
        </div>
      </div>

      {err && (
        <div className="mt-12">
          <p className="font-semibold">Não deu para carregar as cartas deste produto.</p>
          <button onClick={() => location.reload()} className="btn-line mt-3">
            Tentar de novo
          </button>
        </div>
      )}
      {!db && !err && <p className="mt-12 text-fg-3">Carregando as cartas…</p>}

      {db && promo && (
        <Section title="A carta promocional" sub="Vem em todo kit, com acabamento foil.">
          <div className="grid items-start gap-8 sm:grid-cols-[14rem_minmax(0,1fr)]">
            <CardImage card={{ ...promo, imgSmall: promo.img }} foil eager />
            <div className="max-w-[36rem]">
              <h3 className="text-2xl font-bold">
                {promo.namePt ?? promo.name}, {promo.versionPt ?? promo.version}
              </h3>
              <p className="mt-1 text-fg-3">
                {TYPE_PT[promo.type]} · custo {promo.cost} · <Inks inks={promo.inks} sep=" e " />
              </p>
              <div className="mt-4 space-y-3">
                {promo.pt.map((l, i) => (
                  <p key={i}>
                    <RulesLine line={l} />
                  </p>
                ))}
              </div>
            </div>
          </div>
        </Section>
      )}

      {db && p.decks.length > 0 && (
        <Section
          title={p.decks.length > 1 ? 'Os dois decks' : 'O deck'}
          sub={
            p.decks.length > 1
              ? 'Cada deck traz 60 cartas fixas em toda caixa. Toque numa carta para ler a tradução.'
              : 'Estas 60 cartas vêm sempre, em toda caixa. Toque numa carta para ler a tradução.'
          }
        >
          {p.decks.length > 1 && (
            <nav aria-label="Ir para o deck" className="mb-8 flex flex-wrap gap-3">
              {p.decks.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => scrollToDeck(d.key)}
                  className="btn-line !flex-col !items-start !gap-0.5 text-left"
                >
                  <span className="font-semibold">Ir para {d.name}</span>
                  <span className="text-sm font-normal text-fg-3">
                    <Inks inks={d.inks} sep=" e " />
                  </span>
                </button>
              ))}
            </nav>
          )}
          <div className={p.decks.length > 1 ? 'space-y-16' : undefined}>
            {p.decks.map((d, i) => (
              <div
                key={d.key}
                id={`deck-${d.key}`}
                className={p.decks.length > 1 ? `scroll-mt-20 ${i > 0 ? 'border-t border-gilt pt-10' : ''}` : undefined}
              >
                {p.decks.length > 1 && (
                  <div className="mb-4">
                    <h3 className="text-2xl font-bold">{d.name}</h3>
                    <p className="mt-1 text-fg-3">
                      <Inks inks={d.inks} sep=" e " />
                    </p>
                  </div>
                )}
                <DeckView deck={d} db={db} />
              </div>
            ))}
          </div>
        </Section>
      )}

      {db && p.boosters && <BoosterSection b={p.boosters} db={db} />}

      <div className="mt-16 border-t border-line pt-4 text-[0.92rem] text-fg-3">
        Fontes:{' '}
        {p.sources.map((s, i) => (
          <span key={s.url}>
            {i > 0 && ' · '}
            <a href={s.url} target="_blank" rel="noreferrer" className="link">
              {s.label}
            </a>
          </span>
        ))}
      </div>
    </div>
  )
}

function Section({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-16 border-t border-gilt pt-6">
      <h2 className="text-[1.75rem] font-bold">{title}</h2>
      {sub && <p className="mt-1 max-w-2xl text-fg-2">{sub}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Deck                                                                */
/* ------------------------------------------------------------------ */
const GROUPS: { label: string; types: Card['type'][] }[] = [
  { label: 'Personagens', types: ['Character'] },
  { label: 'Ações e canções', types: ['Action', 'Song'] },
  { label: 'Itens', types: ['Item'] },
  { label: 'Locais', types: ['Location'] },
]

function DeckView({ deck, db }: { deck: ProductDeck; db: Db }) {
  const modal = useCardModal()
  const [tr, setTr] = useState(false)
  const [view, setView] = useState<'cards' | 'list'>('cards')
  const [cost, setCost] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  const lines = useMemo(
    () =>
      DECKS[deck.key]
        .map((l) => ({ card: db.byId.get(l.id)!, q: l.q, foil: !!l.foil }))
        .filter((l) => l.card)
        .sort((a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name)),
    [deck, db],
  )
  const total = lines.reduce((s, l) => s + l.q, 0)
  const curve = Array.from({ length: 8 }, (_, i) => lines.filter((l) => (i === 7 ? l.card.cost >= 8 : l.card.cost === i + 1)).reduce((s, l) => s + l.q, 0))
  const maxC = Math.max(...curve)
  const inkable = lines.filter((l) => l.card.inkwell).reduce((s, l) => s + l.q, 0)
  const byInk = deck.inks.map((ink) => ({ ink, n: lines.filter((l) => l.card.inks.length === 1 && l.card.inks[0] === ink).reduce((s, l) => s + l.q, 0) }))
  const dual = lines.filter((l) => l.card.inks.length > 1).reduce((s, l) => s + l.q, 0)
  const shown = cost == null ? lines : lines.filter((l) => (cost === 8 ? l.card.cost >= 8 : l.card.cost === cost))

  const copy = () => {
    const txt = lines.map((l) => `${l.q} ${l.card.name}${l.card.version ? ' - ' + l.card.version : ''}`).join('\n')
    navigator.clipboard?.writeText(txt).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div>
      <p className="max-w-2xl text-lg">{deck.style}</p>

      <div className="mt-6 grid gap-8 border-y border-line py-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="label">Curva de custo · toque para filtrar</p>
          <div className="mt-3 flex h-28 items-end gap-1.5">
            {curve.map((n, i) => (
              <button
                key={i}
                onClick={() => setCost(cost === i + 1 ? null : i + 1)}
                aria-pressed={cost === i + 1}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                aria-label={`Custo ${i === 7 ? '8 ou mais' : i + 1}: ${n} ${n === 1 ? 'carta' : 'cartas'}`}
              >
                <span className="text-[0.8rem] tabular-nums text-fg-2">{n || ''}</span>
                <span
                  className={`w-full rounded-[2px] transition-colors ${cost === i + 1 ? 'bg-gold' : cost == null ? 'bg-gold/80' : 'bg-gold/25'}`}
                  style={{ height: `${maxC ? (n / maxC) * 72 : 0}%` }}
                />
                <span className="text-[0.8rem] tabular-nums text-fg-3">{i === 7 ? '8+' : i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="label">Tintas</p>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-[2px]">
            {byInk.map((b) => (
              <span key={b.ink} style={{ width: `${(b.n / total) * 100}%`, background: INK_BY_ID[b.ink].color }} />
            ))}
            {dual > 0 && <span className="bg-fg-3" style={{ width: `${(dual / total) * 100}%` }} />}
          </div>
          <table className="mt-3 w-full text-[0.95rem]">
            <tbody>
              {byInk.map((b) => (
                <tr key={b.ink}>
                  <td className="py-0.5">
                    <InkColorIcon ink={b.ink} size="1.1em" className="mr-1.5" />
                    {INK_BY_ID[b.ink].pt}
                  </td>
                  <td className="text-right tabular-nums">{b.n}</td>
                </tr>
              ))}
              {dual > 0 && (
                <tr>
                  <td className="py-0.5">
                    <span className="swatch mr-1.5 bg-fg-3" />
                    Duas tintas
                  </td>
                  <td className="text-right tabular-nums">{dual}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <dl className="grid grid-cols-2 content-start gap-x-4 gap-y-3">
          {(
            [
              [total, 'cartas'],
              [lines.length, 'diferentes'],
              [inkable, 'tintáveis'],
              [2, 'foils'],
            ] as const
          ).map(([n, l]) => (
            <div key={l}>
              <dt className="label">{l}</dt>
              <dd className="text-2xl font-bold tabular-nums">{n}</dd>
            </div>
          ))}
          {deck.foilNote && <p className="col-span-2 text-sm text-fg-3">{deck.foilNote}</p>}
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded border border-gilt text-[0.95rem]" role="group" aria-label="Ver como">
          {(['cards', 'list'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`px-3 py-1.5 ${view === v ? 'bg-gold text-night' : ''}`}>
              {v === 'cards' ? 'Cartas' : 'Lista'}
            </button>
          ))}
        </div>
        {view === 'cards' && (
          <button onClick={() => setTr(!tr)} aria-pressed={tr} className="btn-line !py-1.5 text-[0.95rem]">
            {tr ? 'Mostrar em inglês' : 'Traduzir todas'}
          </button>
        )}
        <button onClick={copy} className="btn-line !py-1.5 text-[0.95rem]">
          {copied ? 'Lista copiada' : 'Copiar a lista'}
        </button>
        {cost != null && (
          <button onClick={() => setCost(null)} className="link text-fg-2">
            Mostrando custo {cost === 8 ? '8+' : cost}. Ver todas
          </button>
        )}
      </div>

      {view === 'cards' ? (
        GROUPS.map((g) => {
          const gl = shown.filter((l) => g.types.includes(l.card.type))
          if (!gl.length) return null
          return (
            <div key={g.label} className="mt-8">
              <h3 className="text-xl font-bold">
                {g.label} <span className="font-normal text-fg-3">{gl.reduce((s, l) => s + l.q, 0)}</span>
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 min-[400px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                {gl.map((l) => (
                  <DeckCard key={l.card.id} card={l.card} q={l.q} foil={l.foil} tr={tr} />
                ))}
              </div>
            </div>
          )
        })
      ) : (
        <table className="mt-5 w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-gilt">
              <th className="label py-2 pr-3 text-right">Qtd</th>
              <th className="label py-2 pr-3">Custo</th>
              <th className="label py-2 pr-3">Carta</th>
              <th className="label hidden py-2 sm:table-cell">Tipo</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.card.id} onClick={() => modal.open(l.card)} className="cursor-pointer border-b border-line hover:bg-night-2">
                <td className="py-2 pr-3 text-right font-bold tabular-nums">{l.q}</td>
                <td className="py-2 pr-3">
                  <CostBadge cost={l.card.cost} inkable={l.card.inkwell} size={26} />
                </td>
                <td className="py-2 pr-3">
                  {l.card.inks.map((i) => (
                    <InkColorIcon key={i} ink={i} size="1.05em" className="mr-1.5" standalone />
                  ))}
                  <span className="font-semibold">{l.card.namePt ?? l.card.name}</span>
                  {l.card.version && <span className="text-fg-2">, {l.card.versionPt ?? l.card.version}</span>}
                  {l.foil && <span className="ml-2 text-sm text-fg-3">foil</span>}
                </td>
                <td className="hidden py-2 text-fg-3 sm:table-cell">
                  {TYPE_PT[l.card.type]} · {CARD_RARITY_PT[l.card.rarity] ?? l.card.rarity}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function DeckCard({ card, q, foil, tr }: { card: Card; q: number; foil?: boolean; tr?: boolean }) {
  return (
    <div>
      <div className="relative">
        {/* cópias empilhadas atrás, uma por cópia extra */}
        {Array.from({ length: Math.min(q, 4) - 1 }).map((_, i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-[4.6%/3.3%] border border-line bg-night-2"
            style={{ transform: `translate(${(i + 1) * 4}px, ${-(i + 1) * 4}px)`, zIndex: -1 - i, aspectRatio: card.landscape ? '940/674' : '674/940' }}
          />
        ))}
        <CardImage
          card={card}
          foil={foil}
          translate={tr}
          badge={<span className="absolute -right-1.5 -top-2 z-10 rounded bg-gold px-1.5 py-0.5 text-sm font-bold tabular-nums text-night">{q}×</span>}
        />
      </div>
      <p className="mt-2 truncate text-[0.9rem] leading-snug">
        {card.namePt ?? card.name}
        {foil && <span className="text-fg-3"> · foil</span>}
        <span className="block truncate text-fg-3">{card.versionPt ?? card.version}</span>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Booster                                                             */
/* ------------------------------------------------------------------ */
function rand<T>(a: T[]) {
  return a[Math.floor(Math.random() * a.length)]
}

function openPack(pool: Record<string, Card[]>): { card: Card; foil: boolean }[] {
  const has = (r: Rarity) => (pool[r]?.length ?? 0) > 0
  const take = (r: Rarity) => rand(pool[r])
  const out: { card: Card; foil: boolean }[] = []
  for (let i = 0; i < 6; i++) out.push({ card: take('Common'), foil: false })
  for (let i = 0; i < 3; i++) out.push({ card: take('Uncommon'), foil: false })
  for (let i = 0; i < 2; i++) {
    const u = Math.random()
    out.push({ card: take(u < 0.13 ? 'Legendary' : u < 0.35 ? 'Super_rare' : 'Rare'), foil: false })
  }
  const u = Math.random()
  let r: Rarity
  if (has('Iconic') && u < 1 / 1600) r = 'Iconic'
  else if (has('Enchanted') && u < 1 / 80) r = 'Enchanted'
  else if (has('Epic') && u < 0.1) r = 'Epic'
  else {
    const v = Math.random()
    r = v < 0.45 ? 'Common' : v < 0.75 ? 'Uncommon' : v < 0.9 ? 'Rare' : v < 0.97 ? 'Super_rare' : 'Legendary'
  }
  out.push({ card: take(r), foil: true })
  return out
}

function BoosterSection({ b, db }: { b: NonNullable<Product['boosters']>; db: Db }) {
  const pool = useMemo(() => {
    const seen = new Set<string>()
    const out: Record<string, Card[]> = {}
    for (const c of db.cards) {
      if (c.set !== b.set) continue
      const k = c.name + '|' + c.version + '|' + c.rarity
      if (seen.has(k)) continue
      seen.add(k)
      ;(out[c.rarity] ??= []).push(c)
    }
    return out
  }, [db, b.set])
  const rarities = RARITY_ORDER.filter((r) => pool[r]?.length)
  const [tab, setTab] = useState<Rarity>('Legendary')
  const [limit, setLimit] = useState(18)
  useEffect(() => setLimit(18), [tab])
  const list = (pool[tab] ?? []).slice().sort((x, y) => +x.num - +y.num)

  return (
    <Section title={b.count > 1 ? `${b.count} boosters de ${b.setName}` : `1 booster de ${b.setName}`} sub="Cada pacote tem 12 cartas sorteadas desta coleção. Estas variam de caixa para caixa.">
      <table className="w-full max-w-xl border-collapse text-left">
        <thead>
          <tr className="border-b border-gilt">
            <th className="label py-2 pr-4">Cartas</th>
            <th className="label py-2">Raridade</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['6', 'Comuns'],
            ['3', 'Incomuns'],
            ['2', 'Rara, Super Rara ou Lendária'],
            ['1', 'Foil de qualquer raridade. É aqui que às vezes sai uma Encantada, Épica ou Icônica.'],
          ].map(([n, r]) => (
            <tr key={n + r} className="border-b border-line align-baseline">
              <td className="w-20 py-2.5 pr-4 text-xl font-bold tabular-nums">{n}</td>
              <td className="py-2.5">{r}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <PackOpener pool={pool} count={b.count} setName={b.setName} />

      <h3 className="mt-12 text-xl font-bold">Todas as cartas que podem sair</h3>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Raridade">
        {rarities.map((r) => (
          <button key={r} onClick={() => setTab(r)} aria-pressed={tab === r} className="toggle">
            {RARITY_PT[r]} <span className="tabular-nums opacity-70">{pool[r].length}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-fg-2">
        {PACK_ODDS[tab]
          ? `Chance aproximada: ${PACK_ODDS[tab]}. É estimativa da comunidade; a Ravensburger não publica as taxas.`
          : tab === 'Common' || tab === 'Uncommon'
            ? 'Sai em todo pacote.'
            : 'Todo pacote tem pelo menos 2 cartas raras ou melhores.'}
      </p>
      <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
        {list.slice(0, limit).map((c) => (
          <div key={c.id}>
            <CardImage card={c} />
            <p className="mt-1.5 truncate text-[0.88rem]">{c.namePt ?? c.name}</p>
          </div>
        ))}
      </div>
      {list.length > limit && (
        <button onClick={() => setLimit(list.length)} className="btn-line mt-6">
          Ver todas as {list.length}
        </button>
      )}
    </Section>
  )
}

function PackOpener({ pool, count, setName }: { pool: Record<string, Card[]>; count: number; setName: string }) {
  const [pack, setPack] = useState<{ card: Card; foil: boolean }[] | null>(null)
  const [n, setN] = useState(0)
  const [up, setUp] = useState<Set<number>>(new Set())
  const [tally, setTally] = useState<Record<string, number>>({})

  const open = () => {
    const p = openPack(pool)
    setPack(p)
    setUp(new Set())
    setN((x) => (x >= count ? 1 : x + 1))
    setTally((t) => {
      const base: Record<string, number> = n >= count ? {} : { ...t }
      for (const x of p) base[x.card.rarity] = (base[x.card.rarity] ?? 0) + 1
      return base
    })
  }
  const allUp = pack && up.size === pack.length
  const best = pack && allUp ? [...pack].sort((a, b) => RARITY_ORDER.indexOf(b.card.rarity as Rarity) - RARITY_ORDER.indexOf(a.card.rarity as Rarity))[0] : null
  const label = !pack ? (count > 1 ? `Abrir o pacote 1 de ${count}` : 'Abrir o booster') : n < count ? `Abrir o pacote ${n + 1} de ${count}` : count > 1 ? 'Abrir os pacotes de novo' : 'Abrir outro'

  return (
    <div className="mt-10 rounded border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold">Simular a abertura</h3>
          <p className="text-fg-2">Sorteio com as chances estimadas. Só para ter uma ideia do que costuma vir.</p>
        </div>
        <div className="flex gap-2">
          {pack && !allUp && (
            <button onClick={() => setUp(new Set(pack.map((_, i) => i)))} className="btn-line">
              Virar todas
            </button>
          )}
          <button onClick={open} className="btn">
            {label}
          </button>
        </div>
      </div>

      {!pack ? (
        <p className="mt-6 text-fg-3">O pacote de {setName} aparece aqui com as 12 cartas viradas para baixo.</p>
      ) : (
        <>
          {!allUp && <p className="mt-5 text-fg-3">Toque numa carta para virar.</p>}
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3">
            {pack.map((x, i) => (
              <div key={n + '-' + i}>
                <div className="relative aspect-[674/940]">
                  {up.has(i) ? (
                    <div className="grid h-full place-items-center">
                      <div className="w-full">
                        <CardImage card={x.card} foil={x.foil} />
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setUp((s) => new Set(s).add(i))} className="block h-full w-full" aria-label={`Virar carta ${i + 1}`}>
                      <CardBack className="w-full" />
                    </button>
                  )}
                </div>
                <p className="mt-1 min-h-[1.2em] text-[0.8rem] text-fg-3">{up.has(i) ? `${RARITY_PT[x.card.rarity as Rarity] ?? x.card.rarity}${x.foil ? ', foil' : ''}` : ''}</p>
              </div>
            ))}
          </div>
          {allUp && best && (
            <p className="mt-5">
              Melhor carta: <span className="mark font-semibold">{RARITY_PT[best.card.rarity as Rarity]}</span>, {best.card.namePt ?? best.card.name}
              {(best.card.versionPt ?? best.card.version) ? `, ${best.card.versionPt ?? best.card.version}` : ''}.
              {count > 1 && (
                <span className="mt-1 block text-fg-2">
                  Em {n} de {count} pacotes:{' '}
                  {RARITY_ORDER.filter((r) => tally[r])
                    .map((r) => `${tally[r]} ${RARITY_PT[r].toLowerCase()}`)
                    .join(', ')}
                  .
                </span>
              )}
            </p>
          )}
        </>
      )}
    </div>
  )
}
