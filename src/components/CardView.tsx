import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { type Card, RARITY_PT, typeLine } from '../lib/cards'
import { INK_BY_ID } from '../data/inks'
import { RulesLine, Icons } from './RichText'
import { CostBadge, GameIcon, InkColorIcon } from './Icons'

/* ------------------------------------------------------------------ */
/* Imagem da carta                                                     */
/* ------------------------------------------------------------------ */
export function CardImage({
  card,
  className = '',
  onClick,
  exerted = false,
  translate = false,
  dim = false,
  badge,
  eager = false,
  foil = false,
}: {
  card: Card
  className?: string
  /** undefined abre o modal; null desliga o clique */
  onClick?: (() => void) | null
  exerted?: boolean
  translate?: boolean
  dim?: boolean
  badge?: ReactNode
  eager?: boolean
  foil?: boolean
}) {
  const modal = useCardModal()
  const [loaded, setLoaded] = useState(false)
  const click = onClick === null ? undefined : (onClick ?? (() => modal.open(card, translate)))
  const label = `${card.namePt ?? card.name}${card.version ? ', ' + (card.versionPt ?? card.version) : ''}`
  const artworkCredit = card.illustrators?.length ? `Ilustração de ${card.illustrators.join(', ')}` : undefined
  // inclinação só com mouse, só em carta que dá para pegar
  const face = useRef<HTMLDivElement>(null)
  const canTilt = !!click && !exerted
  const move = (e: React.PointerEvent) => {
    const el = face.current
    if (!canTilt || !el || e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.classList.add('tilting')
    el.style.setProperty('--rx', `${(0.5 - y) * 12}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`)
    el.style.setProperty('--gx', `${x * 100}%`)
    el.style.setProperty('--gy', `${y * 100}%`)
    el.style.setProperty('--go', '1')
  }
  const leave = () => {
    const el = face.current
    if (!el) return
    el.classList.remove('tilting')
    for (const k of ['--rx', '--ry', '--gx', '--gy', '--go']) el.style.removeProperty(k)
  }

  return (
    <div className={`relative ${className}`} style={{ aspectRatio: card.landscape ? '940 / 674' : '674 / 940' }}>
      <motion.div animate={{ rotate: exerted ? 90 : 0, scale: exerted ? 0.74 : 1 }} transition={{ duration: 0.25, ease: [0.2, 0.7, 0.3, 1] }} className="h-full w-full">
        <div
          ref={face}
          onPointerMove={move}
          onPointerLeave={leave}
          onClick={click}
          role={click ? 'button' : undefined}
          tabIndex={click ? 0 : undefined}
          onKeyDown={(e) => click && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click())}
          aria-label={label}
          aria-description={click ? artworkCredit : undefined}
          className={`card-face ${foil ? 'foil' : ''} h-full w-full bg-night-3 ${click ? 'cursor-pointer' : ''} ${dim ? 'opacity-40 grayscale' : ''}`}
          style={{ containerType: 'inline-size', borderRadius: card.landscape ? '3.3% / 4.6%' : undefined }}
        >
          <img
            src={card.imgSmall}
            alt={artworkCredit ? `${label}. ${artworkCredit}` : label}
            loading={eager ? 'eager' : 'lazy'}
            draggable={false}
            onLoad={() => setLoaded(true)}
            className={`select-none object-cover transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'} ${card.landscape ? 'absolute left-1/2 top-1/2 max-w-none' : 'h-full w-full'}`}
            style={card.landscape ? { width: '71.7%', height: '139.47%', transform: 'translate(-50%,-50%) rotate(90deg)' } : undefined}
          />
          <AnimatePresence>{translate && <TranslationOverlay card={card} />}</AnimatePresence>
        </div>
      </motion.div>
      {badge}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tradução impressa sobre a caixa de texto da carta                   */
/* ------------------------------------------------------------------ */
export function TranslationOverlay({ card }: { card: Card }) {
  const name = card.namePt ?? card.name
  const version = card.versionPt ?? card.version
  const lines = card.pt.length ? card.pt : []
  // texto da ambientação some primeiro quando falta espaço
  const rules = lines.join(' ').length
  const showFlavor = !!card.flavorPt && rules + card.flavorPt.length < 230
  const len = rules + (showFlavor ? card.flavorPt!.length * 0.6 : 0)
  // textos longos ganham mais altura na carta
  const top = card.landscape ? '46%' : len > 260 ? '38%' : len > 170 ? '44%' : '50%'
  const fs = card.landscape ? (len > 260 ? 2.1 : 2.5) : len > 380 ? 3.1 : len > 260 ? 3.4 : len > 170 ? 3.8 : len > 120 ? 4.2 : 4.6
  return (
    <motion.div
      initial={{ opacity: 0, y: '-4%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: '-4%' }}
      transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}
      className="absolute flex flex-col overflow-hidden bg-parchment text-sepia"
      style={{
        top,
        left: '4.5%',
        right: '4.5%',
        bottom: card.landscape ? '10%' : '7%',
        borderRadius: '1.5cqw',
        border: '0.4cqw solid var(--color-gold-3)',
        boxShadow: '0 0.6cqw 2cqw rgb(0 0 0 / .45)',
        padding: card.landscape ? '2cqw 3cqw' : '3cqw 4cqw',
        zIndex: 2,
      }}
    >
      <div className="leading-tight" style={{ fontSize: card.landscape ? '3.3cqw' : '5.2cqw' }}>
        <span className="font-bold">{name}</span>
        {version && <span className="text-sepia-2" style={{ fontSize: '0.8em' }}>{`, ${version}`}</span>}
      </div>
      <div className="mt-[0.6cqw] border-b border-sepia/25 pb-[1cqw] text-sepia-2" style={{ fontSize: card.landscape ? '1.8cqw' : '2.7cqw' }}>
        {typeLine(card, true)}
      </div>
      <div className="mt-[1.4cqw] flex-1 space-y-[1.4cqw] overflow-hidden" style={{ fontSize: `${fs}cqw`, lineHeight: 1.3 }}>
        {lines.map((l, i) => (
          <p key={i}>
            <RulesLine line={l} plain />
          </p>
        ))}
        {showFlavor && (
          <p className="whitespace-pre-line italic text-sepia-2" style={{ fontSize: '0.88em' }}>
            {card.flavorPt}
          </p>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Ficha da carta                                                      */
/* ------------------------------------------------------------------ */
interface Ctx {
  open: (c: Card, pt?: boolean) => void
}
const ModalCtx = createContext<Ctx>({ open: () => {} })
export const useCardModal = () => useContext(ModalCtx)

export function CardModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ card: Card; pt: boolean } | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const open = useCallback((c: Card, pt = false) => {
    opener.current = document.activeElement as HTMLElement | null
    setState({ card: c, pt })
  }, [])
  const close = useCallback(() => {
    setState(null)
    // devolve o foco para a carta que abriu a ficha
    setTimeout(() => opener.current?.focus?.(), 0)
  }, [])
  return (
    <ModalCtx.Provider value={{ open }}>
      {children}
      <AnimatePresence>{state && <CardModal card={state.card} startPt={state.pt} onClose={close} />}</AnimatePresence>
    </ModalCtx.Provider>
  )
}

function CardModal({ card, startPt, onClose }: { card: Card; startPt: boolean; onClose: () => void }) {
  const [pt, setPt] = useState(startPt)
  const panel = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeBtn.current?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key.toLowerCase() === 't' && !(e.target instanceof HTMLInputElement)) setPt((v) => !v)
      // mantém o Tab dentro da ficha
      if (e.key === 'Tab' && panel.current) {
        const f = [...panel.current.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])')]
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (!panel.current.contains(document.activeElement)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const big = { ...card, imgSmall: card.img }
  const stats: [string, ReactNode][] = [
    ['Custo', <span className="flex items-center gap-1.5">{card.cost} <span className="text-fg-3">{card.inkwell ? 'tintável' : 'não tintável'}</span></span>],
    ...(card.strength != null ? [['Força', <span>{card.strength} <GameIcon k="S" /></span>] as [string, ReactNode]] : []),
    ...(card.willpower != null ? [['Vontade', <span>{card.willpower} <GameIcon k="W" /></span>] as [string, ReactNode]] : []),
    ...(card.lore != null ? [['Lore', <span>{card.lore} <GameIcon k="L" /></span>] as [string, ReactNode]] : []),
    ...(card.move != null ? [['Mover', <span>{card.move} <GameIcon k="I" /></span>] as [string, ReactNode]] : []),
  ]

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-3 sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
    >
      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 8, opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}
        ref={panel}
        onClick={(e) => e.stopPropagation()}
        className="plate relative grid w-full max-w-5xl gap-x-9 gap-y-4 !bg-night p-4 sm:p-7 md:grid-cols-[minmax(0,400px)_1fr]"
      >
        <div className="flex justify-end md:col-span-2 md:-mb-2">
          <button ref={closeBtn} onClick={onClose} className="btn-line !py-1.5 text-sm">
            Fechar
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <CardImage card={big} translate={pt} onClick={() => setPt((v) => !v)} className={card.landscape ? 'w-full' : 'w-full max-w-[380px]'} eager />
          <div className="flex w-full max-w-[380px] rounded border border-gilt text-sm font-semibold" role="group" aria-label="Idioma da carta">
            <button onClick={() => setPt(false)} aria-pressed={!pt} className={`flex-1 px-3 py-2 ${!pt ? 'bg-gold text-night' : ''}`}>
              Inglês (original)
            </button>
            <button onClick={() => setPt(true)} aria-pressed={pt} className={`flex-1 px-3 py-2 ${pt ? 'bg-gold text-night' : ''}`}>
              Tradução do fansite
            </button>
          </div>
          <p className="text-sm text-fg-3">Toque na carta ou aperte T para trocar.</p>
          {!!card.illustrators?.length && <p className="text-sm text-fg-3">Ilustração de {card.illustrators.join(', ')}</p>}
        </div>

        <div className="min-w-0">
          <p className="text-sm text-fg-3">
            {card.inks.map((i) => (
              <span key={i} className="mr-3 whitespace-nowrap">
                <InkColorIcon ink={i} size="1.15em" className="mr-1" />
                {INK_BY_ID[i].pt}
              </span>
            ))}
            {RARITY_PT[card.rarity] ?? card.rarity} · {card.setName ?? `Coleção ${card.set}`} · nº {card.num}
          </p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">{card.namePt ?? card.name}</h2>
          {(card.versionPt ?? card.version) && <p className="mt-1 text-xl text-fg-2">{card.versionPt ?? card.version}</p>}
          {((card.namePt && card.namePt !== card.name) || (card.versionPt && card.versionPt !== card.version)) && (
            <p className="mt-1 text-sm text-fg-3">
              Em inglês: {card.name}
              {card.version && `, ${card.version}`}
            </p>
          )}

          <dl className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] border-y border-line">
            {stats.map(([k, v]) => (
              <div key={k} className="py-2.5 pr-3">
                <dt className="label">{k}</dt>
                <dd className="text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm text-fg-3">{typeLine(card, true)}</p>

          <div className="mt-2 divide-y divide-line">
            {card.en.length === 0 && <p className="py-3 italic text-fg-2">Sem habilidades. Uma carta "baunilha": só os números.</p>}
            {card.en.map((en, i) => {
              const ptLine = card.pt[i]
              const showEn = !!ptLine && ptLine !== en
              return (
                <div key={i} className="py-3">
                  <p className="leading-relaxed">
                    <RulesLine line={ptLine ?? en} />
                  </p>
                  {showEn && (
                    <p className="mt-1 text-sm leading-snug text-fg-3">
                      <span className="label mr-1.5">EN</span>
                      <RulesLine line={en} plain />
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {card.flavorEn && (
            <blockquote className="mt-3 border-l-2 border-gold/40 pl-3 text-[0.95rem] italic">
              <p className="whitespace-pre-line">{card.flavorPt ?? card.flavorEn}</p>
              {card.flavorPt && card.flavorPt !== card.flavorEn && <p className="mt-1 whitespace-pre-line text-fg-3">{card.flavorEn}</p>}
            </blockquote>
          )}

          <p className="mt-5 text-sm text-fg-3">
            {card.reviewed ? 'Tradução revisada à mão.' : 'Tradução automática ajustada com o glossário do site. Pode ter erros.'}
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}

export { Icons, CostBadge }
