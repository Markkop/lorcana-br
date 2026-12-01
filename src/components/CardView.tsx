import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { type Card, RARITY_PT, typeLine } from '../lib/cards'
import { INK_BY_ID } from '../data/inks'
import { RulesLine, Icons } from './RichText'
import { CostBadge, GameIcon } from './Icons'

const FOIL = new Set(['Legendary', 'Enchanted', 'Super_rare', 'Epic', 'Iconic'])

/* ------------------------------------------------------------------ */
/* Carta com inclinação 3D + brilho                                    */
/* ------------------------------------------------------------------ */
export function HoloCard({
  card,
  className = '',
  onClick,
  exerted = false,
  translate = false,
  tilt = true,
  dim = false,
  badge,
  eager = false,
  foil,
}: {
  card: Card
  className?: string
  onClick?: (() => void) | null
  exerted?: boolean
  translate?: boolean
  tilt?: boolean
  dim?: boolean
  badge?: ReactNode
  eager?: boolean
  foil?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const modal = useCardModal()
  const [loaded, setLoaded] = useState(false)

  const move = (e: React.PointerEvent) => {
    if (!tilt || !ref.current || e.pointerType === 'touch') return
    const r = ref.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    ref.current.style.setProperty('--rx', `${(0.5 - y) * 14}deg`)
    ref.current.style.setProperty('--ry', `${(x - 0.5) * 18}deg`)
    ref.current.style.setProperty('--gx', `${x * 100}%`)
    ref.current.style.setProperty('--gy', `${y * 100}%`)
    ref.current.style.setProperty('--fx', `${x * 100}%`)
    ref.current.style.setProperty('--fy', `${y * 100}%`)
    ref.current.style.setProperty('--go', '1')
  }
  const leave = () => {
    if (!ref.current) return
    ref.current.style.setProperty('--rx', '0deg')
    ref.current.style.setProperty('--ry', '0deg')
    ref.current.style.setProperty('--go', '0')
  }
  const click = onClick === null ? undefined : onClick ?? (() => modal.open(card))

  return (
    <div
      className={`relative ${className}`}
      style={{ perspective: 900, aspectRatio: card.landscape ? '940 / 674' : '674 / 940' }}
    >
      <motion.div
        animate={{ rotate: exerted ? 90 : 0, scale: exerted ? 0.74 : 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="h-full w-full"
      >
        <div
          ref={ref}
          onPointerMove={move}
          onPointerLeave={leave}
          onClick={click}
          role={click ? 'button' : undefined}
          tabIndex={click ? 0 : undefined}
          onKeyDown={(e) => click && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), click())}
          aria-label={`${card.name}${card.version ? ' — ' + card.version : ''}`}
          className={`card-holo ${(foil ?? FOIL.has(card.rarity)) ? 'foil' : ''} h-full w-full ${click ? 'cursor-pointer' : ''} shadow-[0_12px_30px_-8px_rgba(0,0,0,.8)] transition-[transform,filter] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-gold-300 ${dim ? 'grayscale brightness-50' : ''}`}
          style={{
            transform: 'rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))',
            containerType: 'inline-size',
            background: '#1a2348',
            borderRadius: card.landscape ? '3.3% / 4.6%' : undefined,
          }}
        >
          {!loaded && <div className="absolute inset-0 animate-pulse bg-night-700" />}
          <img
            src={card.imgSmall}
            alt={`${card.name}${card.version ? ' — ' + card.version : ''}`}
            loading={eager ? 'eager' : 'lazy'}
            draggable={false}
            onLoad={() => setLoaded(true)}
            className={`select-none object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${card.landscape ? 'absolute left-1/2 top-1/2 max-w-none' : 'h-full w-full'}`}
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
/* Tradução sobreposta na própria carta                                */
/* ------------------------------------------------------------------ */
export function TranslationOverlay({ card }: { card: Card }) {
  const name = card.namePt ?? card.name
  const version = card.versionPt ?? card.version
  const top = card.landscape ? '46%' : '50%'
  const lines = card.pt.length ? card.pt : []
  const len = lines.join(' ').length + (card.flavorPt?.length ?? 0) * 0.6
  const fs = card.landscape ? (len > 260 ? 2.1 : 2.5) : len > 380 ? 2.9 : len > 300 ? 3.2 : len > 200 ? 3.7 : len > 120 ? 4.2 : 4.6
  return (
    <motion.div
      initial={{ clipPath: 'inset(100% 0 0 0 round 6%)', opacity: 0.6 }}
      animate={{ clipPath: 'inset(0% 0 0 0 round 6%)', opacity: 1 }}
      exit={{ clipPath: 'inset(100% 0 0 0 round 6%)', opacity: 0.6 }}
      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      className="parchment absolute flex flex-col overflow-hidden"
      style={{
        top,
        left: '4.5%',
        right: '4.5%',
        bottom: '4.5%',
        borderRadius: '5cqw',
        border: '0.6cqw solid #c9a45a',
        boxShadow: '0 -2cqw 6cqw rgba(0,0,0,.45)',
        padding: card.landscape ? '2cqw 3cqw' : '3cqw 4cqw',
        zIndex: 2,
      }}
    >
      <div className="text-center leading-tight" style={{ fontSize: card.landscape ? '3.3cqw' : '5.2cqw' }}>
        <div className="font-display font-bold text-[#2b1d07]">{name}</div>
        {version && <div className="italic text-[#6a4c16]" style={{ fontSize: '0.78em' }}>{version}</div>}
      </div>
      <div className="mx-auto my-[1.2cqw] text-center font-bold uppercase tracking-wide text-[#7a5a20]" style={{ fontSize: card.landscape ? '1.7cqw' : '2.6cqw' }}>
        {typeLine(card, true)}
      </div>
      <div className="flex-1 space-y-[1.4cqw] overflow-hidden text-[#2b2214]" style={{ fontSize: `${fs}cqw`, lineHeight: 1.28 }}>
        {lines.map((l, i) => (
          <p key={i}>
            <RulesLine line={l} plain />
          </p>
        ))}
        {card.flavorPt && (
          <p className="whitespace-pre-line border-t border-[#c9a45a]/60 pt-[1.2cqw] text-center italic text-[#5b4520]" style={{ fontSize: '0.88em' }}>
            {card.flavorPt}
          </p>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Modal de detalhes da carta com tradução interativa                  */
/* ------------------------------------------------------------------ */
interface Ctx {
  open: (c: Card) => void
}
const ModalCtx = createContext<Ctx>({ open: () => {} })
export const useCardModal = () => useContext(ModalCtx)

export function CardModalProvider({ children }: { children: ReactNode }) {
  const [card, setCard] = useState<Card | null>(null)
  const open = useCallback((c: Card) => setCard(c), [])
  return (
    <ModalCtx.Provider value={{ open }}>
      {children}
      <AnimatePresence>{card && <CardModal card={card} onClose={() => setCard(null)} />}</AnimatePresence>
    </ModalCtx.Provider>
  )
}

function CardModal({ card, onClose }: { card: Card; onClose: () => void }) {
  const [overlay, setOverlay] = useState(false)
  const [hover, setHover] = useState<number | null>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key.toLowerCase() === 't') setOverlay((v) => !v)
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
  const ink = card.inks.map((i) => INK_BY_ID[i])

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-night-950/80 p-3 backdrop-blur-md sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
    >
      <motion.div
        initial={{ y: 30, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="panel relative grid w-full max-w-5xl gap-6 p-4 sm:p-6 md:grid-cols-[minmax(0,420px)_1fr]"
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-gold-400/40 bg-night-800 text-gold-100 hover:bg-night-700"
          aria-label="Fechar"
        >
          ✕
        </button>

        <div className="flex flex-col items-center gap-3">
          <HoloCard card={big} translate={overlay} onClick={() => setOverlay((v) => !v)} className={card.landscape ? 'w-full' : 'w-full max-w-[380px]'} eager />
          <div className="flex w-full max-w-[380px] rounded-full border border-gold-400/40 bg-night-900/80 p-1 text-sm font-bold">
            <button onClick={() => setOverlay(false)} className={`flex-1 rounded-full px-3 py-2 transition ${!overlay ? 'bg-gold-300 text-night-950' : 'text-gold-100'}`}>
              EN · Original
            </button>
            <button onClick={() => setOverlay(true)} className={`flex-1 rounded-full px-3 py-2 transition ${overlay ? 'bg-gold-300 text-night-950' : 'text-gold-100'}`}>
              PT · Traduzir na carta
            </button>
          </div>
          <p className="text-xs text-gold-100/50">Toque na carta ou aperte T para alternar</p>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {ink.map((i) => (
              <span key={i.id} className="chip" style={{ background: i.glow.replace(/[\d.]+\)$/, '0.18)'), borderColor: i.color, color: '#fff' }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} /> {i.pt}
              </span>
            ))}
            <span className="chip">{RARITY_PT[card.rarity] ?? card.rarity}</span>
            <span className="chip">
              {card.setName ?? `Set ${card.set}`} · #{card.num}
            </span>
          </div>

          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-gold-gradient sm:text-4xl">{card.namePt ?? card.name}</h2>
          {(card.versionPt ?? card.version) && <p className="text-lg italic text-gold-100/90">{card.versionPt ?? card.version}</p>}
          <p className="mt-1 text-sm text-white/50">
            {card.name}
            {card.version && ` — ${card.version}`}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Stat label="Custo">
              <CostBadge cost={card.cost} inkable={card.inkwell} size={40} />
            </Stat>
            <Stat label={card.inkwell ? 'Tintável' : 'Não tintável'}>
              <span className={`text-2xl ${card.inkwell ? 'text-gold-300' : 'text-white/30'}`}>{card.inkwell ? '◈' : '⊘'}</span>
            </Stat>
            {card.strength != null && <Stat label="Força" value={card.strength} icon="S" />}
            {card.willpower != null && <Stat label="Vontade" value={card.willpower} icon="W" />}
            {card.lore != null && <Stat label="Lore" value={card.lore} icon="L" />}
            {card.move != null && <Stat label="Mover" value={card.move} icon="I" />}
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-gold-300/80">{typeLine(card, true)}</p>

          <div className="mt-3 space-y-2">
            {card.en.length === 0 && <p className="text-white/50 italic">Sem habilidades — uma carta “baunilha”: só números!</p>}
            {card.en.map((en, i) => (
              <div
                key={i}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(hover === i ? null : i)}
                className={`rounded-xl border p-3 transition ${hover === i ? 'border-gold-300/70 bg-night-700/70' : 'border-white/10 bg-night-900/50'}`}
              >
                <p className="leading-relaxed text-white">
                  <RulesLine line={card.pt[i] ?? en} />
                </p>
                <p className={`mt-1 text-sm leading-snug transition ${hover === i ? 'text-gold-100/90' : 'text-white/40'}`}>
                  <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-gold-300/70">EN</span>
                  <RulesLine line={en} plain />
                </p>
              </div>
            ))}
          </div>

          {card.flavorEn && (
            <blockquote className="mt-4 border-l-2 border-gold-400/50 pl-3 text-sm italic">
              <p className="whitespace-pre-line text-white/80">{card.flavorPt ?? card.flavorEn}</p>
              {card.flavorPt && <p className="mt-1 whitespace-pre-line text-white/35">{card.flavorEn}</p>}
            </blockquote>
          )}

          <p className="mt-4 text-xs text-white/40">
            {card.reviewed ? '✔ Tradução revisada pelo Lorcana BR.' : '⚙ Tradução automática com glossário do Lorcana BR — pode conter imprecisões.'}
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}

function Stat({ label, value, icon, children }: { label: string; value?: number; icon?: string; children?: ReactNode }) {
  return (
    <div className="flex min-w-[64px] flex-col items-center rounded-xl border border-white/10 bg-night-900/60 px-3 py-2">
      {children ?? (
        <span className="flex items-center gap-1 font-display text-2xl font-bold text-white">
          {value} <GameIcon k={icon!} size="0.9em" />
        </span>
      )}
      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/50">{label}</span>
    </div>
  )
}

export { Icons }
