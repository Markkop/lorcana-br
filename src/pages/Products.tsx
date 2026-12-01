import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { PageHeader } from '../components/Layout'
import { HoloCard, useCardModal } from '../components/CardView'
import { CostBadge } from '../components/Icons'
import { RulesLine } from '../components/RichText'
import { CardBack } from '../lesson/kit'
import { loadAllCards, type Card, TYPE_PT, RARITY_PT } from '../lib/cards'
import { INK_BY_ID, type InkId } from '../data/inks'
import { DECKS, PRODUCTS, PRODUCT_BY_SLUG, RARITY_ORDER, RARITY_STYLE, PACK_ODDS, type Product, type ProductDeck, type Rarity } from '../data/products'
import NotFound from './NotFound'

type Db = { byId: Map<string, Card>; cards: Card[] }

function useDb() {
  const [db, setDb] = useState<Db | null>(null)
  useEffect(() => {
    loadAllCards().then((d) => setDb({ cards: d.cards, byId: new Map(d.cards.map((c) => [c.id, c])) }))
  }, [])
  return db
}

const inkGradient = (p: Product) => {
  const cs = p.inks.length ? p.inks.map((i) => INK_BY_ID[i].color) : ['#7b5fd0', '#3aa776']
  return `linear-gradient(135deg, ${cs.join(', ')})`
}

function InkDots({ inks, size = 12 }: { inks: InkId[]; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      {inks.map((i) => (
        <span key={i} title={INK_BY_ID[i].pt} className="rounded-full ring-1 ring-black/40" style={{ width: size, height: size, background: INK_BY_ID[i].color, boxShadow: `0 0 8px ${INK_BY_ID[i].glow}` }} />
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Caixa visual do produto                                             */
/* ------------------------------------------------------------------ */
function ProductBox({ p, db, big = false }: { p: Product; db: Db | null; big?: boolean }) {
  const covers = (DECKS.covers[p.slug] ?? []).map((id) => db?.byId.get(id)).filter(Boolean) as Card[]
  return (
    <div className={`relative overflow-hidden rounded-3xl border border-white/15 ${big ? 'aspect-[4/3.4]' : 'aspect-[4/3]'}`} style={{ background: inkGradient(p) }}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(0,0,0,.75),transparent_70%),linear-gradient(180deg,rgba(9,12,30,.15),rgba(9,12,30,.85))]" />
      <div className="absolute inset-0 opacity-30 mix-blend-overlay [background:repeating-linear-gradient(45deg,rgba(255,255,255,.15)_0_2px,transparent_2px_14px)]" />
      <div className="absolute left-3 top-3 flex items-center gap-2">
        <span className="rounded-full bg-night-950/70 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-gold-100 backdrop-blur">{p.kind}</span>
      </div>
      <div className="foil-live absolute inset-x-0 bottom-[-8%] flex justify-center">
        {covers.map((c, i) => {
          const off = covers.length === 1 ? 0 : i === 0 ? -1 : 1
          return (
            <motion.div
              key={c.id}
              initial={{ y: 40, opacity: 0, rotate: 0 }}
              animate={{ y: 0, opacity: 1, rotate: off * 9 }}
              transition={{ delay: 0.1 + i * 0.1, type: 'spring', stiffness: 110, damping: 15 }}
              className={`${big ? 'w-[38%]' : 'w-[36%]'} -mx-[4%]`}
              style={{ transformOrigin: '50% 110%', zIndex: i }}
            >
              <HoloCard card={c} foil onClick={big ? undefined : null} tilt={big} eager />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Lista de produtos                                                   */
/* ------------------------------------------------------------------ */
export default function Products() {
  const { slug } = useParams()
  const db = useDb()
  if (slug) {
    const p = PRODUCT_BY_SLUG[slug]
    return p ? <ProductPage p={p} db={db} /> : <NotFound />
  }
  return <ProductList db={db} />
}

function ProductList({ db }: { db: Db | null }) {
  useEffect(() => {
    document.title = 'Produtos · Lorcana BR'
  }, [])
  return (
    <div>
      <PageHeader kicker="Produtos" title="O que vem na caixa" sub="Abra cada produto e veja as cartas garantidas, as aleatórias e tudo que vem junto." />
      <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map((p, i) => (
          <motion.div key={p.slug} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={`/produtos/${p.slug}`} className="panel group block h-full p-3 transition hover:-translate-y-1 hover:border-gold-300/50">
              <ProductBox p={p} db={db} />
              <div className="px-1 pb-1 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">{p.setName}</p>
                  <InkDots inks={p.inks} />
                </div>
                <h2 className="mt-1 font-display text-xl font-bold leading-tight text-gold-100">{p.kind === 'Deck Inicial' ? `Deck Inicial · ${p.short}` : p.title}</h2>
                <p className="mt-1 text-sm text-white/65">{p.blurb}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.contents.slice(0, 3).map((c) => (
                    <span key={c.label} className="rounded-full bg-white/5 px-2 py-0.5 text-xs font-bold text-white/70">
                      {c.icon} {c.n} {c.label.split(' ')[0]}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm font-bold text-gold-300 transition group-hover:translate-x-1">Abrir a caixa →</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
      <p className="mx-auto mt-8 max-w-7xl px-4 text-xs text-white/40">
        Listas compiladas de lojas e sites da comunidade (fontes em cada produto). Preços e disponibilidade variam por loja.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Página do produto                                                   */
/* ------------------------------------------------------------------ */
function Section({ kicker, title, children, sub }: { kicker: string; title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-14">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-300/80">{kicker}</p>
      <h2 className="mt-1 font-display text-2xl font-bold text-gold-100 sm:text-3xl">{title}</h2>
      {sub && <p className="mt-1 text-white/65">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function ProductPage({ p, db }: { p: Product; db: Db | null }) {
  const [deckIdx, setDeckIdx] = useState(0)
  useEffect(() => {
    document.title = `${p.title} · Produtos · Lorcana BR`
    window.scrollTo({ top: 0 })
  }, [p])
  const promo = p.promo ? db?.byId.get(DECKS['rapunzel-promo'][0].id) : undefined

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:pt-10">
      <Link to="/produtos" className="text-sm font-bold text-white/55 hover:text-gold-200">
        ← Todos os produtos
      </Link>

      {/* Herói */}
      <div className="mt-4 grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <ProductBox p={p} db={db} big />
        <div>
          <span className="chip">{p.kind}</span>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-5xl">
            <span className="text-gold-gradient">{p.title}</span>
          </h1>
          <p className="mt-3 text-lg text-white/75">{p.blurb}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full border border-white/15 px-3 py-1 font-bold text-white/70">{p.release}</span>
            {p.inks.map((i) => (
              <span key={i} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 font-bold text-white/80">
                <InkDots inks={[i]} size={10} /> {INK_BY_ID[i].pt}
              </span>
            ))}
          </div>
          {p.note && <p className="mt-4 rounded-xl border border-gold-300/25 bg-gold-300/5 px-3 py-2 text-sm text-gold-100/90">ℹ️ {p.note}</p>}
        </div>
      </div>

      {/* Conteúdo da caixa */}
      <Section kicker="Na caixa" title="O que vem dentro">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {p.contents.map((c, i) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 14, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
              className="panel flex flex-col items-start p-4"
            >
              <span className="text-3xl">{c.icon}</span>
              <span className="mt-2 font-display text-3xl font-bold text-gold-100">{c.n}</span>
              <span className="text-sm font-bold leading-snug text-white/85">{c.label}</span>
              {c.sub && <span className="mt-1 text-xs text-white/50">{c.sub}</span>}
            </motion.div>
          ))}
        </div>
      </Section>

      {!db && (
        <div className="grid min-h-[30vh] place-items-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-gold-300/20 border-t-gold-300" />
        </div>
      )}

      {db && promo && (
        <Section kicker="Garantida" title="Carta promocional exclusiva" sub="Vem em todo kit, com acabamento foil especial.">
          <div className="panel grid items-center gap-6 p-5 sm:grid-cols-[220px_1fr] sm:p-6">
            <div className="foil-live mx-auto w-48 sm:w-full">
              <HoloCard card={promo} foil eager />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-white">
                {promo.namePt ?? promo.name} <span className="text-gold-200">– {promo.versionPt ?? promo.version}</span>
              </h3>
              <p className="mt-1 text-sm text-white/55">
                {TYPE_PT[promo.type]} · custo {promo.cost} · {promo.inks.map((i) => INK_BY_ID[i].pt).join('/')}
              </p>
              <div className="mt-3 space-y-2 text-white/85">
                {promo.pt.map((l, i) => (
                  <p key={i}>
                    <RulesLine line={l} />
                  </p>
                ))}
              </div>
              <p className="mt-3 text-xs text-white/45">Toque na carta para ver o original em inglês.</p>
            </div>
          </div>
        </Section>
      )}

      {db && p.decks.length > 0 && (
        <Section
          kicker="Garantidas"
          title={p.decks.length > 1 ? 'Os dois decks, carta por carta' : 'O deck, carta por carta'}
          sub="Sempre as mesmas 60 cartas. Toque em qualquer uma para traduzir."
        >
          {p.decks.length > 1 && (
            <div className="mb-5 grid grid-cols-2 gap-2 sm:inline-grid">
              {p.decks.map((d, i) => (
                <button
                  key={d.key}
                  onClick={() => setDeckIdx(i)}
                  className={`rounded-2xl border px-4 py-2.5 text-left transition ${deckIdx === i ? 'border-gold-300 bg-gold-300/15' : 'border-white/10 hover:border-white/30'}`}
                >
                  <span className="flex items-center gap-2 font-display text-base font-bold text-white sm:text-lg">
                    <InkDots inks={d.inks} /> {d.name}
                  </span>
                  <span className="text-xs text-white/50">{d.inks.map((x) => INK_BY_ID[x].pt).join(' e ')}</span>
                </button>
              ))}
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div key={p.decks[deckIdx].key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <DeckView deck={p.decks[deckIdx]} db={db} />
            </motion.div>
          </AnimatePresence>
        </Section>
      )}

      {db && p.boosters && <BoosterSection b={p.boosters} db={db} />}

      <div className="mt-14 border-t border-white/10 pt-5 text-xs text-white/45">
        <p className="font-bold uppercase tracking-widest text-white/35">Fontes</p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {p.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="underline decoration-white/20 hover:text-gold-200">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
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
      <p className="mb-4 text-white/75">{deck.style}</p>

      {/* Estatísticas */}
      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-white/45">Curva de custo</p>
            {cost != null && (
              <button onClick={() => setCost(null)} className="text-xs font-bold text-gold-300">
                limpar
              </button>
            )}
          </div>
          <div className="mt-3 flex h-28 items-end gap-1.5">
            {curve.map((n, i) => (
              <button key={i} onClick={() => setCost(cost === i + 1 ? null : i + 1)} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" aria-label={`Custo ${i + 1}: ${n} cartas`}>
                <span className="text-[11px] font-bold text-white/60">{n || ''}</span>
                <motion.span
                  initial={{ height: 0 }}
                  animate={{ height: `${maxC ? (n / maxC) * 70 : 0}%` }}
                  transition={{ delay: i * 0.04, type: 'spring', stiffness: 120, damping: 16 }}
                  className={`w-full rounded-t-md ${cost === i + 1 ? 'bg-gold-200' : cost == null ? 'bg-gold-400/70 group-hover:bg-gold-300' : 'bg-white/15'}`}
                />
                <span className="text-xs font-bold text-white/50">{i === 7 ? '8+' : i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="panel p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-white/45">Tintas</p>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full">
            {byInk.map((b) => (
              <span key={b.ink} style={{ width: `${(b.n / total) * 100}%`, background: INK_BY_ID[b.ink].color }} />
            ))}
            {dual > 0 && <span style={{ width: `${(dual / total) * 100}%`, background: `linear-gradient(90deg, ${deck.inks.map((i) => INK_BY_ID[i].color).join(',')})` }} />}
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {byInk.map((b) => (
              <li key={b.ink} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-white/80">
                  <InkDots inks={[b.ink]} size={10} /> {INK_BY_ID[b.ink].pt}
                </span>
                <b className="text-white">{b.n}</b>
              </li>
            ))}
            {dual > 0 && (
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-white/80">
                  <InkDots inks={deck.inks} size={10} /> Duas tintas
                </span>
                <b className="text-white">{dual}</b>
              </li>
            )}
          </ul>
        </div>
        <div className="panel grid grid-cols-2 gap-3 p-4">
          <Stat n={total} l="cartas" />
          <Stat n={lines.length} l="cartas diferentes" />
          <Stat n={inkable} l="tintáveis" />
          <Stat n={2} l="cartas foil" />
          {deck.foilNote && <p className="col-span-2 text-xs text-white/45">{deck.foilNote}</p>}
        </div>
      </div>

      {/* Barra de ferramentas */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full border border-white/15 p-0.5">
          {(['cards', 'list'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${view === v ? 'bg-gold-300 text-night-950' : 'text-white/70'}`}>
              {v === 'cards' ? '🃏 Cartas' : '☰ Lista'}
            </button>
          ))}
        </div>
        {view === 'cards' && (
          <button
            onClick={() => setTr(!tr)}
            className={`rounded-full border px-3 py-1.5 text-sm font-bold transition ${tr ? 'border-gold-300 bg-gold-300 text-night-950' : 'border-gold-300/40 text-gold-100'}`}
          >
            {tr ? 'PT ✓' : 'Traduzir todas'}
          </button>
        )}
        <button onClick={copy} className="rounded-full border border-white/15 px-3 py-1.5 text-sm font-bold text-white/75 transition hover:border-white/40">
          {copied ? '✓ Copiada!' : '📋 Copiar lista'}
        </button>
        {cost != null && <span className="text-sm text-white/55">Mostrando custo {cost === 8 ? '8+' : cost}</span>}
      </div>

      {view === 'cards' ? (
        GROUPS.map((g) => {
          const gl = shown.filter((l) => g.types.includes(l.card.type))
          if (!gl.length) return null
          return (
            <div key={g.label} className="mt-7">
              <h3 className="flex items-baseline gap-2 font-display text-xl font-bold text-white">
                {g.label} <span className="text-sm font-bold text-white/40">{gl.reduce((s, l) => s + l.q, 0)}</span>
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                {gl.map((l) => (
                  <DeckCard key={l.card.id} card={l.card} q={l.q} foil={l.foil} tr={tr} />
                ))}
              </div>
            </div>
          )
        })
      ) : (
        <div className="panel mt-5 divide-y divide-white/5 overflow-hidden">
          {shown.map((l) => (
            <button key={l.card.id} onClick={() => modal.open(l.card)} className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-white/5">
              <span className="w-7 shrink-0 text-right font-display text-lg font-bold text-gold-200">{l.q}×</span>
              <CostBadge cost={l.card.cost} inkable={l.card.inkwell} size={28} />
              <InkDots inks={l.card.inks} size={9} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-white">
                  {l.card.namePt ?? l.card.name}
                  {l.card.version && <span className="font-normal text-white/55"> – {l.card.versionPt ?? l.card.version}</span>}
                </span>
                <span className="block truncate text-xs text-white/45">
                  {TYPE_PT[l.card.type]} · {RARITY_PT[l.card.rarity] ?? l.card.rarity} · {l.card.setName}
                </span>
              </span>
              {l.foil && <span className="shrink-0 rounded-full bg-gradient-to-r from-pink-400/30 via-sky-300/30 to-yellow-200/30 px-2 py-0.5 text-[10px] font-extrabold text-white">FOIL</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div>
      <p className="font-display text-3xl font-bold text-gold-100">{n}</p>
      <p className="text-xs font-bold uppercase tracking-wider text-white/45">{l}</p>
    </div>
  )
}

function DeckCard({ card, q, foil, tr }: { card: Card; q: number; foil?: boolean; tr?: boolean }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={foil ? 'foil-live' : ''}>
      <div className="relative">
        {/* cópias empilhadas atrás */}
        {Array.from({ length: Math.min(q, 4) - 1 }).map((_, i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-[4.6%/3.3%] border border-white/10 bg-night-700"
            style={{ transform: `translate(${(i + 1) * 4}px, ${-(i + 1) * 4}px)`, zIndex: -1 - i, aspectRatio: card.landscape ? '940/674' : '674/940' }}
          />
        ))}
        <HoloCard
          card={card}
          foil={foil || undefined}
          translate={tr}
          badge={
            <>
              <span className="absolute -right-1.5 -top-2 z-10 grid h-7 min-w-7 place-items-center rounded-full bg-gold-300 px-1.5 font-display text-sm font-extrabold text-night-950 shadow-lg">×{q}</span>
              {foil && (
                <span className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-gradient-to-r from-pink-400 via-sky-300 to-yellow-200 px-2 py-0.5 text-[10px] font-extrabold text-night-950 shadow">FOIL</span>
              )}
            </>
          }
        />
      </div>
      <p className="mt-2 truncate text-xs font-bold text-white/80">{card.namePt ?? card.name}</p>
      <p className="truncate text-[11px] text-white/45">{card.versionPt ?? card.version}</p>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Booster: cartas aleatórias + simulador                              */
/* ------------------------------------------------------------------ */
const SLOTS: { n: number; label: string; r: Rarity; sub: string }[] = [
  { n: 6, label: 'Comuns', r: 'Common', sub: '6 cartas' },
  { n: 3, label: 'Incomuns', r: 'Uncommon', sub: '3 cartas' },
  { n: 2, label: 'Rara ou melhor', r: 'Rare', sub: 'Rara, Super Rara ou Lendária' },
  { n: 1, label: 'Foil', r: 'Enchanted', sub: 'qualquer raridade — às vezes Encantada' },
]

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
  const list = (pool[tab] ?? []).slice().sort((a, b) => +a.num - +b.num)

  return (
    <Section
      kicker="Aleatórias"
      title={b.count > 1 ? `${b.count} boosters de ${b.setName}` : `1 booster de ${b.setName}`}
      sub="Cada pacote tem 12 cartas sorteadas desta coleção. Veja o que pode sair."
    >
      {/* Anatomia do pacote */}
      <div className="panel p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-white/45">Dentro de cada pacote</p>
        <div className="mt-3 grid grid-cols-12 gap-1 sm:gap-1.5">
          {SLOTS.flatMap((s) =>
            Array.from({ length: s.n }).map((_, i) => (
              <motion.div
                key={s.label + i}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.03 * i }}
                className="aspect-[674/940] rounded-md border border-white/15"
                style={{ background: RARITY_STYLE[s.r].bg, borderColor: RARITY_STYLE[s.r].color + '66' }}
              />
            )),
          )}
        </div>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
          {SLOTS.map((s) => (
            <div key={s.label} className="flex items-start gap-2">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: RARITY_STYLE[s.r].color }} />
              <span>
                <b className="text-white">
                  {s.n}× {s.label}
                </b>
                <span className="block text-xs text-white/50">{s.sub}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Simulador */}
      <PackOpener pool={pool} count={b.count} setName={b.setName} />

      {/* Pool por raridade */}
      <h3 className="mt-10 font-display text-xl font-bold text-white">Todas as cartas que podem sair</h3>
      <div className="scrollbar-thin mt-3 flex gap-2 overflow-x-auto pb-1">
        {rarities.map((r) => (
          <button
            key={r}
            onClick={() => setTab(r)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-bold transition ${tab === r ? 'text-night-950' : 'text-white/75'}`}
            style={tab === r ? { background: RARITY_STYLE[r].color, borderColor: RARITY_STYLE[r].color } : { borderColor: RARITY_STYLE[r].color + '55' }}
          >
            {RARITY_STYLE[r].pt} <span className="opacity-60">{pool[r].length}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-white/55">
        {PACK_ODDS[tab] ? `Chance aproximada: ${PACK_ODDS[tab]} (estimativa da comunidade).` : tab === 'Common' || tab === 'Uncommon' ? 'Sai em todo pacote.' : 'Pelo menos 2 cartas raras ou melhores por pacote.'}
      </p>
      <div className={`mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 ${['Enchanted', 'Epic', 'Iconic'].includes(tab) ? 'foil-live' : ''}`}>
        {list.slice(0, limit).map((c) => (
          <div key={c.id}>
            <HoloCard card={c} />
            <p className="mt-1.5 truncate text-xs font-bold text-white/75">{c.namePt ?? c.name}</p>
          </div>
        ))}
      </div>
      {list.length > limit && (
        <div className="mt-5 text-center">
          <button onClick={() => setLimit(list.length)} className="btn-ghost">
            Ver todas as {list.length}
          </button>
        </div>
      )}
    </Section>
  )
}

function PackOpener({ pool, count, setName }: { pool: Record<string, Card[]>; count: number; setName: string }) {
  const [pack, setPack] = useState<{ card: Card; foil: boolean }[] | null>(null)
  const [n, setN] = useState(0)
  const [flipped, setFlipped] = useState<Set<number>>(new Set())
  const [tally, setTally] = useState<Record<string, number>>({})

  const open = () => {
    const p = openPack(pool)
    setPack(p)
    setFlipped(new Set())
    setN((x) => (x >= count ? 1 : x + 1))
    setTally((t) => {
      const base = n >= count ? {} : { ...t }
      for (const x of p) base[x.card.rarity] = (base[x.card.rarity] ?? 0) + 1
      return base
    })
  }
  const flipAll = () => setFlipped(new Set(pack?.map((_, i) => i)))
  const allOpen = pack && flipped.size === pack.length
  const best = pack && allOpen ? [...pack].sort((a, b) => RARITY_ORDER.indexOf(b.card.rarity as Rarity) - RARITY_ORDER.indexOf(a.card.rarity as Rarity))[0] : null

  return (
    <div className="panel mt-5 overflow-hidden p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-xl font-bold text-gold-100">Abra um pacote 🎁</p>
          <p className="text-sm text-white/55">Simulação com chances estimadas — a Ravensburger não publica as taxas oficiais.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {pack && !allOpen && (
            <button onClick={flipAll} className="btn-ghost !py-2 text-sm">
              Revelar tudo
            </button>
          )}
          <button onClick={open} className="btn-gold !py-2 text-sm">
            {!pack ? `Abrir ${count > 1 ? 'pacote 1 de ' + count : 'o booster'}` : n < count ? `Abrir pacote ${n + 1} de ${count}` : count > 1 ? 'Recomeçar' : 'Abrir outro'}
          </button>
        </div>
      </div>

      {!pack ? (
        <button onClick={open} className="mx-auto mt-6 block w-36 transition hover:-translate-y-1 sm:w-44" aria-label={`Abrir booster de ${setName}`}>
          <div className="relative aspect-[3/5] overflow-hidden rounded-2xl border border-gold-300/40 bg-gradient-to-b from-night-700 via-night-800 to-night-950 shadow-[0_20px_50px_-15px_rgba(232,196,104,.5)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(232,196,104,.35),transparent_60%)]" />
            <div className="absolute inset-x-0 top-3 h-2 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.25)_0_4px,transparent_4px_8px)]" />
            <div className="absolute inset-0 grid place-items-center p-3 text-center">
              <div>
                <p className="font-display text-sm font-bold uppercase tracking-widest text-gold-200">Disney Lorcana</p>
                <p className="mt-2 font-display text-lg font-bold leading-tight text-white">{setName}</p>
                <p className="mt-3 text-xs font-bold text-white/50">12 cartas</p>
              </div>
            </div>
          </div>
          <p className="mt-2 text-sm font-bold text-gold-200">Toque para abrir</p>
        </button>
      ) : (
        <>
          <p className="mt-4 text-sm text-white/55">{allOpen ? '' : 'Toque nas cartas para virar.'}</p>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3">
            {pack.map((x, i) => (
              <FlipCard
                key={n + '-' + i}
                card={x.card}
                foil={x.foil}
                up={flipped.has(i)}
                delay={i * 0.04}
                onFlip={() => setFlipped((s) => new Set(s).add(i))}
              />
            ))}
          </div>
          <AnimatePresence>
            {allOpen && best && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-white/60">Melhor carta:</span>
                <RarityPill r={best.card.rarity as Rarity} />
                <b className="text-white">
                  {best.card.namePt ?? best.card.name} – {best.card.versionPt ?? best.card.version}
                </b>
                {count > 1 && (
                  <span className="w-full text-white/50">
                    Total em {n} de {count} pacotes:{' '}
                    {RARITY_ORDER.filter((r) => tally[r])
                      .map((r) => `${tally[r]} ${RARITY_STYLE[r].pt.toLowerCase()}`)
                      .join(' · ')}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  )
}

function RarityPill({ r }: { r: Rarity }) {
  const s = RARITY_STYLE[r]
  return (
    <span className="rounded-full px-2 py-0.5 text-xs font-extrabold text-night-950" style={{ background: s.color }}>
      {s.pt}
    </span>
  )
}

function FlipCard({ card, foil, up, delay, onFlip }: { card: Card; foil: boolean; up: boolean; delay: number; onFlip: () => void }) {
  const r = card.rarity as Rarity
  const special = ['Super_rare', 'Legendary', 'Epic', 'Enchanted', 'Iconic'].includes(r)
  return (
    <motion.div initial={{ opacity: 0, y: -30, rotate: -6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay, type: 'spring', stiffness: 160, damping: 16 }}>
      <div className="relative aspect-[674/940]" style={{ perspective: 800 }}>
        <motion.div animate={{ rotateY: up ? 180 : 0 }} transition={{ duration: 0.5 }} className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
          <button onClick={onFlip} className={`absolute inset-0 ${up ? 'pointer-events-none' : ''}`} style={{ backfaceVisibility: 'hidden' }} aria-label="Virar carta">
            <CardBack className="h-full w-full" />
          </button>
          <div className={`absolute inset-0 ${foil ? 'foil-live' : ''} ${up ? '' : 'pointer-events-none'}`} style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            {card.landscape ? (
              <div className="grid h-full place-items-center">
                <div className="w-full">
                  <HoloCard card={card} foil={foil || undefined} tilt={false} />
                </div>
              </div>
            ) : (
              <HoloCard card={card} foil={foil || undefined} tilt={false} />
            )}
            {up && special && <div className="pointer-events-none absolute -inset-1 -z-10 rounded-xl blur-md" style={{ background: RARITY_STYLE[r].color, opacity: 0.6 }} />}
          </div>
        </motion.div>
      </div>
      <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-bold" style={{ color: up ? RARITY_STYLE[r].color : 'transparent' }}>
        {up ? RARITY_STYLE[r].pt : '·'}
        {up && foil && <span className="text-white/70">✦ foil</span>}
      </div>
    </motion.div>
  )
}
