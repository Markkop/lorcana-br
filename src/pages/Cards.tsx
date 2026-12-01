import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { PageHeader } from '../components/Layout'
import { loadAllCards, type Card, type CardType, TYPE_PT } from '../lib/cards'
import { INKS, type InkId } from '../data/inks'
import { HoloCard } from '../components/CardView'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const TYPES: CardType[] = ['Character', 'Action', 'Song', 'Item', 'Location']
const PAGE = 48

export default function Cards() {
  const [data, setData] = useState<{ cards: Card[]; sets: { code: string; name: string }[] } | null>(null)
  const [err, setErr] = useState(false)
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [inks, setInks] = useState<InkId[]>([])
  const [types, setTypes] = useState<CardType[]>([])
  const [cost, setCost] = useState<number | null>(null)
  const [set, setSet] = useState('')
  const [inkable, setInkable] = useState<'all' | 'yes' | 'no'>('all')
  const [unique, setUnique] = useState(true)
  const [tr, setTr] = useState(false)
  const [sort, setSort] = useState<'set' | 'cost' | 'name'>('set')
  const [limit, setLimit] = useState(PAGE)
  const sentinel = useRef<HTMLDivElement>(null)
  const dq = useDeferredValue(q)

  useEffect(() => {
    document.title = 'Cartas · Lorcana BR'
    loadAllCards()
      .then((d) => {
        // indexa texto para busca
        d.cards.forEach((c) => ((c as Card & { _s?: string })._s = norm([c.name, c.version, c.namePt, c.versionPt, ...c.en, ...c.pt, ...c.classifications].join(' '))))
        setData(d)
      })
      .catch(() => setErr(true))
  }, [])

  useEffect(() => {
    const p = new URLSearchParams(params)
    if (dq) p.set('q', dq)
    else p.delete('q')
    setParams(p, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq])

  const list = useMemo(() => {
    if (!data) return []
    const terms = norm(dq).split(/\s+/).filter(Boolean)
    const seen = new Set<string>()
    let out = data.cards.filter((c) => {
      if (unique) {
        const key = c.name + '|' + (c.version ?? '')
        if (seen.has(key)) return false
        seen.add(key)
      }
      // 1 tinta: tudo que tem essa cor; 2+: só cartas jogáveis nessa combinação
      if (inks.length && !(c.inks.some((i) => inks.includes(i)) && (inks.length === 1 || c.inks.every((i) => inks.includes(i))))) return false
      if (types.length && !types.includes(c.type)) return false
      if (cost != null && (cost >= 9 ? c.cost < 9 : c.cost !== cost)) return false
      if (set && c.set !== set) return false
      if (inkable === 'yes' && !c.inkwell) return false
      if (inkable === 'no' && c.inkwell) return false
      const s = (c as Card & { _s?: string })._s ?? ''
      return terms.every((t) => s.includes(t))
    })
    if (sort === 'cost') out = [...out].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name))
    if (sort === 'name') out = [...out].sort((a, b) => a.name.localeCompare(b.name))
    return out
  }, [data, dq, inks, types, cost, set, inkable, unique, sort])

  useEffect(() => setLimit(PAGE), [dq, inks, types, cost, set, inkable, unique, sort])

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((es) => es[0].isIntersecting && setLimit((l) => l + PAGE), { rootMargin: '800px' })
    io.observe(el)
    return () => io.disconnect()
  }, [data])

  const toggle = <T,>(arr: T[], v: T, set: (a: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const clear = () => {
    setQ('')
    setInks([])
    setTypes([])
    setCost(null)
    setSet('')
    setInkable('all')
  }

  return (
    <div>
      <PageHeader kicker="Biblioteca" title="Cartas + tradutor" sub="Todas as cartas de Disney Lorcana. Toque em uma para ver a tradução sobre a carta." />
      <div className="mx-auto max-w-7xl px-4">
        <div className="panel z-30 space-y-3 p-3 sm:sticky sm:top-[72px] sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40">⌕</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar cartas…"
                className="w-full rounded-full border border-white/15 bg-night-950/70 py-2.5 pl-9 pr-4 outline-none focus:border-gold-300/60"
              />
            </div>
            <button
              onClick={() => setTr(!tr)}
              className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition ${tr ? 'border-gold-300 bg-gold-300 text-night-950' : 'border-gold-300/40 text-gold-100'}`}
            >
              <span className="hidden sm:inline">{tr ? 'Traduções ligadas' : 'Traduzir todas'}</span>
              <span className="sm:hidden">{tr ? 'PT ✓' : 'Traduzir'}</span>
            </button>
          </div>
          <div className="scrollbar-thin flex items-center gap-2 overflow-x-auto pb-1">
            {INKS.map((i) => (
              <button
                key={i.id}
                onClick={() => toggle(inks, i.id, setInks)}
                title={i.pt}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${inks.includes(i.id) ? 'border-white/70 bg-white/15' : 'border-white/10 text-white/60'}`}
              >
                <span className="h-3 w-3 rounded-full" style={{ background: i.color }} />
                {i.pt}
              </button>
            ))}
            <span className="mx-1 h-5 w-px shrink-0 bg-white/15" />
            {TYPES.map((t) => (
              <button
                key={t}
                onClick={() => toggle(types, t, setTypes)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${types.includes(t) ? 'border-gold-300 bg-gold-300/20 text-gold-100' : 'border-white/10 text-white/60'}`}
              >
                {TYPE_PT[t]}
              </button>
            ))}
          </div>
          <div className="scrollbar-thin flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-white/40">Custo</span>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                onClick={() => setCost(cost === n ? null : n)}
                className={`grid h-7 w-7 shrink-0 place-items-center text-xs font-extrabold transition [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)] ${cost === n ? 'bg-gold-300 text-night-950' : 'bg-white/10 text-white/70 hover:bg-white/20'}`}
              >
                {n === 9 ? '9+' : n}
              </button>
            ))}
            <span className="mx-1 h-5 w-px shrink-0 bg-white/15" />
            <select value={set} onChange={(e) => setSet(e.target.value)} className="shrink-0 rounded-full border border-white/15 bg-night-950 px-3 py-1 text-xs font-bold text-white/80">
              <option value="">Todas as coleções</option>
              {data?.sets.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
            <select value={inkable} onChange={(e) => setInkable(e.target.value as typeof inkable)} className="shrink-0 rounded-full border border-white/15 bg-night-950 px-3 py-1 text-xs font-bold text-white/80">
              <option value="all">Tintável ou não</option>
              <option value="yes">◈ Só tintáveis</option>
              <option value="no">⊘ Não tintáveis</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="shrink-0 rounded-full border border-white/15 bg-night-950 px-3 py-1 text-xs font-bold text-white/80">
              <option value="set">Ordem: coleção</option>
              <option value="cost">Ordem: custo</option>
              <option value="name">Ordem: nome</option>
            </select>
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-bold text-white/70">
              <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} className="accent-[#e8c468]" /> Sem reimpressões
            </label>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-white/55">
          <span>{data ? `${list.length.toLocaleString('pt-BR')} cartas` : err ? 'Erro ao carregar.' : 'Carregando cartas…'}</span>
          <button onClick={clear} className="font-bold text-gold-300 hover:underline">
            Limpar filtros
          </button>
        </div>

        {!data && !err && (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-[674/940] animate-pulse rounded-xl bg-night-800" />
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {list.slice(0, limit).map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i % PAGE, 12) * 0.02 }}
              className={c.landscape ? 'col-span-2' : ''}
            >
              <HoloCard card={c} translate={tr} />
              <p className="mt-1.5 truncate text-center text-xs text-white/55">
                {c.namePt && c.namePt !== c.name ? c.namePt : c.name}
                {(c.versionPt ?? c.version) && <span className="text-white/35"> · {c.versionPt ?? c.version}</span>}
              </p>
            </motion.div>
          ))}
        </div>
        <div ref={sentinel} className="h-10" />
        {data && list.length === 0 && <p className="py-16 text-center text-white/50">Nenhuma carta encontrada. Tente outro termo.</p>}
      </div>
    </div>
  )
}
