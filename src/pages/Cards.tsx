import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import { loadAllCards, type Card, type CardType, TYPE_PT } from '../lib/cards'
import { INKS, INK_BY_ID, type InkId } from '../data/inks'
import { CardImage } from '../components/CardView'
import { InkColorIcon } from '../components/Icons'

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
    document.title = 'Cartas · Lorcana BR · Fansite não oficial'
    loadAllCards()
      .then((d) => {
        // indexa texto para busca
        d.cards.forEach((c) => ((c as Card & { _s?: string })._s = norm([c.name, c.version, c.namePt, c.versionPt, ...c.inks, ...c.inks.map((i) => INK_BY_ID[i].pt), ...c.en, ...c.pt, ...c.classifications].join(' '))))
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

  const nFilters = inks.length + types.length + (cost != null ? 1 : 0) + (set ? 1 : 0) + (inkable !== 'all' ? 1 : 0)

  const filters = (
    <div className="space-y-6 text-[0.95rem]">
      <fieldset>
        <legend className="label mb-2">Tinta</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {INKS.map((i) => (
            <button key={i.id} onClick={() => toggle(inks, i.id, setInks)} aria-pressed={inks.includes(i.id)} className="toggle flex items-center gap-2 text-left">
              <InkColorIcon ink={i.id} size={17} />
              {i.pt}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label mb-2">Tipo</legend>
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((t) => (
            <button key={t} onClick={() => toggle(types, t, setTypes)} aria-pressed={types.includes(t)} className="toggle">
              {TYPE_PT[t]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label mb-2">Custo</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} onClick={() => setCost(cost === n ? null : n)} aria-pressed={cost === n} className="toggle tabular-nums">
              {n === 9 ? '9+' : n}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="f-set" className="label">
          Coleção
        </label>
        <select id="f-set" value={set} onChange={(e) => setSet(e.target.value)} className="field mt-1">
          <option value="">Todas</option>
          {data?.sets.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="f-ink" className="label">
          Tinteiro
        </label>
        <select id="f-ink" value={inkable} onChange={(e) => setInkable(e.target.value as typeof inkable)} className="field mt-1">
          <option value="all">Tintável ou não</option>
          <option value="yes">Só tintáveis</option>
          <option value="no">Só não tintáveis</option>
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-2">
        <input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} className="h-4 w-4 accent-[#1d1b22]" />
        Esconder reimpressões
      </label>
      {nFilters > 0 && (
        <button onClick={clear} className="link text-fg-2">
          Limpar filtros
        </button>
      )}
    </div>
  )

  return (
    <div>
      <PageHeader
        title="Cartas"
        sub={<>Cartas de <i>Disney Lorcana TCG</i> em inglês. Toque em uma para ver a tradução do fansite sobre a carta.</>}
      />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
        <aside className="hidden lg:block">{filters}</aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1 basis-56">
              <label htmlFor="q" className="label">
                Buscar por nome, texto ou tipo
              </label>
              <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Stitch, Evasive, canção…" className="field mt-1" />
            </div>
            <div>
              <label htmlFor="sort" className="label">
                Ordem
              </label>
              <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="field mt-1 w-auto">
                <option value="set">Coleção</option>
                <option value="cost">Custo</option>
                <option value="name">Nome</option>
              </select>
            </div>
            <button onClick={() => setTr(!tr)} aria-pressed={tr} className={tr ? 'btn' : 'btn-line'}>
              {tr ? 'Mostrar em inglês' : 'Traduzir todas'}
            </button>
          </div>

          <details className="mt-4 rounded border border-line lg:hidden">
            <summary className="cursor-pointer px-3 py-2 font-semibold">Filtros{nFilters ? ` (${nFilters})` : ''}</summary>
            <div className="border-t border-line p-3">{filters}</div>
          </details>

          <p className="mt-5 border-b border-line pb-2 text-fg-3" aria-live="polite">
            {data ? `${list.length.toLocaleString('pt-BR')} cartas` : err ? '' : 'Carregando as cartas…'}
          </p>

          {err && (
            <div className="mt-6 max-w-lg">
              <p className="font-semibold">Não deu para carregar as cartas.</p>
              <p className="mt-1 text-fg-2">Verifique a conexão e tente de novo.</p>
              <button onClick={() => location.reload()} className="btn-line mt-3">
                Tentar de novo
              </button>
            </div>
          )}

          {!data && !err && (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-[674/940] rounded bg-night-2" />
              ))}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {list.slice(0, limit).map((c) => (
              <div key={c.id} className={c.landscape ? 'col-span-2' : ''}>
                <CardImage card={c} translate={tr} />
                <p className="mt-2 truncate text-[0.9rem] leading-snug">
                  {c.namePt && c.namePt !== c.name ? c.namePt : c.name}
                  {(c.versionPt ?? c.version) && <span className="block truncate text-fg-3">{c.versionPt ?? c.version}</span>}
                </p>
              </div>
            ))}
          </div>
          <div ref={sentinel} className="h-10" />
          {data && list.length === 0 && (
            <div className="py-12">
              <p className="font-semibold">Nenhuma carta com esses filtros.</p>
              <p className="mt-1 text-fg-2">Tente outro termo ou</p>
              <button onClick={clear} className="btn-line mt-3">
                Limpar filtros e busca
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
