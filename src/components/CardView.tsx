import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { type Card, CLASS_PT, RARITY_PT, TYPE_PT, typeLine } from '../lib/cards'
import { INK_BY_ID, type InkId } from '../data/inks'
import { RulesLine, Icons, splitAbility } from './RichText'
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
/* Tradução impressa exatamente sobre as áreas de texto da carta       */
/* ------------------------------------------------------------------ */
const CARD_INK_PALETTE: Record<
  InkId,
  { banner: string; bannerEnd: string; typeBar: string; pill: string }
> = {
  Amber: { banner: '#f5a108', bannerEnd: '#df8c05', typeBar: '#754d1b', pill: '#995908' },
  Amethyst: { banner: '#8f397c', bannerEnd: '#762d68', typeBar: '#472746', pill: '#68275d' },
  Emerald: { banner: '#25913a', bannerEnd: '#1b762e', typeBar: '#1b4f27', pill: '#1b6d2d' },
  Ruby: { banner: '#d3232c', bannerEnd: '#b81c24', typeBar: '#6e2520', pill: '#a61c24' },
  Sapphire: { banner: '#0188bd', bannerEnd: '#0172a0', typeBar: '#014d62', pill: '#026995' },
  Steel: { banner: '#717b84', bannerEnd: '#5e6871', typeBar: '#41454a', pill: '#4e555d' },
}

function cardBarLabel(card: Card, pt: boolean): string {
  if (card.type === 'Character') {
    if (card.classifications.length) {
      return card.classifications.map((x) => (pt ? (CLASS_PT[x] ?? x) : x)).join(' · ')
    }
    return pt ? TYPE_PT.Character : 'Character'
  }
  if (card.type === 'Song') return pt ? 'Ação · Canção' : 'Action · Song'
  return pt ? TYPE_PT[card.type] : card.type
}

function OverlayRulesLine({
  line,
  pillBg,
  fullArt,
}: {
  line: string
  pillBg: string
  fullArt: boolean
}) {
  const [ability, rest] = splitAbility(line)
  const segs = rest.split(/(\([^)]*\))/g)
  const firstTextIdx = segs.findIndex((s) => s.trim().length > 0 && !s.startsWith('('))

  return (
    <span>
      {ability && (
        <span
          className="mr-[0.9cqw] inline-block align-baseline font-bold uppercase tracking-[0.02em] text-white"
          style={{
            background: fullArt ? 'rgba(255,255,255,0.16)' : pillBg,
            borderRadius: '0.65cqw',
            padding: '0.12cqw 0.95cqw',
            fontSize: '0.9em',
            lineHeight: 1.15,
          }}
        >
          {ability}
        </span>
      )}
      {segs.map((s, i) => {
        if (!s) return null
        if (s.startsWith('(')) {
          return (
            <span key={i} className="italic opacity-80">
              <Icons text={s} />
            </span>
          )
        }
        // Palavra-chave curta antes de "(...)" fica em negrito como na carta original
        const isLeadingKeyword =
          !ability &&
          i === firstTextIdx &&
          segs[i + 1]?.startsWith('(') &&
          s.trim().length > 0 &&
          s.trim().length <= 26
        return (
          <Fragment key={i}>
            {isLeadingKeyword ? (
              <strong className="font-bold">
                <Icons text={s} />
              </strong>
            ) : (
              <Icons text={s} />
            )}
          </Fragment>
        )
      })}
    </span>
  )
}

export function TranslationOverlay({ card }: { card: Card }) {
  const name = card.namePt ?? card.name
  const version = card.versionPt ?? card.version
  const isChar = !card.landscape && card.type === 'Character'
  const isLoc = card.landscape
  const hasLoreCol = (isChar || isLoc) && (card.lore ?? 0) > 0
  const isFloodborn = card.classifications.includes('Floodborn')
  const isFullArt = card.rarity === 'Enchanted' || card.rarity === 'Epic' || card.rarity === 'Iconic'

  const pal0 = CARD_INK_PALETTE[card.inks[0] ?? 'Amber']
  const pal1 = card.inks[1] ? CARD_INK_PALETTE[card.inks[1]] : null

  const bannerBg = isFullArt
    ? 'rgba(14, 12, 20, 0.82)'
    : pal1
      ? `linear-gradient(90deg, ${pal0.banner} 0%, ${pal0.banner} 44%, ${pal1.banner} 56%, ${pal1.banner} 100%)`
      : `linear-gradient(180deg, ${pal0.banner} 0%, ${pal0.bannerEnd} 100%)`

  const typeBarBg = isFullArt
    ? 'rgba(14, 12, 20, 0.84)'
    : isFloodborn
      ? '#0d0c10'
      : pal1
        ? `linear-gradient(90deg, ${pal0.typeBar} 0%, ${pal1.typeBar} 100%)`
        : pal0.typeBar

  const pillBg = pal0.pill

  // Só cobre o banner de nome se nome ou subtítulo realmente tiverem tradução diferente do inglês
  const showNamePatch =
    (!!card.namePt && card.namePt !== card.name) ||
    (!!card.versionPt && card.versionPt !== card.version)

  // Só cobre a faixa de tipo/classificação se o texto traduzido diferir do original (ex.: "Item" fica intacto)
  const barPt = cardBarLabel(card, true)
  const barEn = cardBarLabel(card, false)
  const showTypePatch = barPt.toLowerCase() !== barEn.toLowerCase()

  // Só cobre a caixa de texto se houver regras ou texto de ambientação traduzido
  const lines = card.pt.length ? card.pt : []
  const rulesLen = lines.join(' ').length
  const showFlavor =
    !!card.flavorPt &&
    (lines.length === 0 || (lines.length <= 2 && rulesLen + card.flavorPt.length < 165))
  const showTextBox = lines.length > 0 || showFlavor
  const isVanillaFlavorOnly = lines.length === 0 && showFlavor

  // Dimensionamento adaptativo da fonte para caber sem cortar dentro da caixa exata da carta
  const totalChars =
    rulesLen +
    (showFlavor ? card.flavorPt!.length * 0.9 + (lines.length > 0 ? 34 : 0) : 0) +
    Math.max(0, lines.length - 1) * 32
  const rulesFs = isLoc
    ? totalChars > 260
      ? 1.85
      : totalChars > 200
        ? 2.05
        : totalChars > 140
          ? 2.3
          : totalChars > 95
            ? 2.55
            : 2.8
    : totalChars > 410
      ? 2.25
      : totalChars > 340
        ? 2.5
        : totalChars > 270
          ? 2.75
          : totalChars > 205
            ? 3.05
            : totalChars > 155
              ? 3.35
              : totalChars > 110
                ? 3.65
                : 4.05

  const nameLen = name.length
  const nameFs = isLoc
    ? nameLen > 24
      ? 2.4
      : nameLen > 18
        ? 2.75
        : 3.2
    : isChar
      ? nameLen > 22
        ? 3.1
        : nameLen > 16
          ? 3.65
          : nameLen > 12
            ? 4.15
            : 4.7
      : nameLen > 30
        ? 3.1
        : nameLen > 22
          ? 3.6
          : 4.4

  const versionLen = version?.length ?? 0
  const versionFs = Math.min(
    nameFs * 0.6,
    isLoc
      ? versionLen > 24
        ? 1.75
        : 2.0
      : isChar
        ? versionLen > 32
          ? 2.05
          : versionLen > 24
            ? 2.35
            : 2.75
        : 2.6,
  )

  const barFs = isLoc
    ? 1.95
    : barPt.length > 42
      ? 1.85
      : barPt.length > 34
        ? 2.05
        : barPt.length > 26
          ? 2.25
          : 2.45

  return (
    <motion.div
      data-translation-overlay="1"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.2, 0.7, 0.3, 1] }}
      className="pointer-events-none absolute inset-0 z-[2] select-none"
    >
      {/* 1. Faixa do nome e subtítulo (preserva Força/Vontade em Personagens e Custo de Mover/Vontade em Locais) */}
      {showNamePatch && (
        <div
          data-tr-zone="name"
          className={`absolute flex flex-col justify-center overflow-hidden ${isChar ? 'items-start text-left' : 'items-center text-center'}`}
          style={{
            top: isLoc ? '50.4%' : '53.3%',
            height: isLoc ? '12.7%' : '10.0%',
            left: isLoc ? '14.2%' : '4.6%',
            right: isLoc ? '14.2%' : isChar ? '29.4%' : '4.6%',
            padding: isLoc ? '0.4cqw 1.4cqw' : isChar ? '0.4cqw 1.4cqw 0.4cqw 2.4cqw' : '0.4cqw 2.2cqw',
            background: bannerBg,
            borderRadius: isFullArt ? '1.1cqw' : '0.45cqw',
            backdropFilter: isFullArt ? 'blur(3px)' : undefined,
          }}
        >
          <div
            className="w-full truncate font-display font-bold uppercase tracking-[0.02em] text-white"
            style={{
              fontSize: `${nameFs}cqw`,
              lineHeight: 1.05,
              textShadow: '0 0.25cqw 0.6cqw rgb(0 0 0 / .42)',
            }}
          >
            {name}
          </div>
          {version && (
            <div
              className="mt-[0.25cqw] w-full truncate font-semibold text-white/95"
              style={{
                fontSize: `${versionFs.toFixed(2)}cqw`,
                lineHeight: 1.1,
                textShadow: '0 0.2cqw 0.45cqw rgb(0 0 0 / .38)',
              }}
            >
              {version}
            </div>
          )}
        </div>
      )}

      {/* 2. Barra de tipo / classificações (preserva o emblema da tinta à esquerda) */}
      {showTypePatch && (
        <div
          data-tr-zone="type"
          className="absolute flex items-center justify-center overflow-hidden text-center"
          style={{
            top: isLoc ? '63.6%' : '63.6%',
            height: isLoc ? '4.3%' : '3.2%',
            left: isLoc ? '9.5%' : '11.6%',
            right: isLoc ? '9.5%' : '11.6%',
            padding: '0 1.2cqw',
            background: typeBarBg,
            color: '#eee0c4',
            borderRadius: '0.35cqw',
            backdropFilter: isFullArt ? 'blur(3px)' : undefined,
          }}
        >
          <span
            className="truncate font-semibold tracking-[0.03em]"
            style={{ fontSize: `${barFs}cqw`, lineHeight: 1 }}
          >
            {barPt}
          </span>
        </div>
      )}

      {/* 3. Caixa de texto (regras e/ou ambientação) — preserva coluna de Lore e rodapé original da carta */}
      {showTextBox && (
        <div
          data-tr-zone="rules"
          className={`absolute flex flex-col overflow-hidden ${isVanillaFlavorOnly ? 'justify-center' : 'justify-start'}`}
          style={{
            top: isLoc ? '68.6%' : '67.2%',
            bottom: isLoc ? '10.6%' : '7.0%',
            left: isLoc ? '3.2%' : '4.5%',
            right: isLoc ? (hasLoreCol ? '11.2%' : '3.2%') : hasLoreCol ? '12.2%' : '4.5%',
            padding: isLoc ? '1.1cqw 1.8cqw' : '1.6cqw 2.2cqw',
            background: isFullArt
              ? 'rgba(14, 12, 20, 0.85)'
              : 'linear-gradient(180deg, #ecc888 0%, #e9c383 100%)',
            color: isFullArt ? '#f5efe2' : '#1b130a',
            borderRadius: isFullArt ? '1.2cqw' : '0.4cqw',
            border: isFullArt ? '0.25cqw solid rgb(232 199 124 / .35)' : undefined,
            backdropFilter: isFullArt ? 'blur(3px)' : undefined,
          }}
        >
          {lines.length > 0 && (
            <div
              className="space-y-[1.0cqw]"
              style={{
                fontSize: `${rulesFs}cqw`,
                lineHeight: isLoc ? 1.22 : 1.24,
              }}
            >
              {lines.map((l, i) => (
                <p key={i}>
                  <OverlayRulesLine line={l} pillBg={pillBg} fullArt={isFullArt} />
                </p>
              ))}
            </div>
          )}

          {showFlavor && (
            <p
              className={`whitespace-pre-line italic ${
                lines.length > 0
                  ? isFullArt
                    ? 'mt-[1.0cqw] border-t border-white/20 pt-[0.9cqw] text-white/80'
                    : 'mt-[1.0cqw] border-t border-[#5a411f]/25 pt-[0.9cqw] text-[#3c2b16]'
                  : isFullArt
                    ? 'text-center text-white/90'
                    : 'text-center text-[#362614]'
              }`}
              style={{
                fontSize: `${(isVanillaFlavorOnly ? rulesFs * 0.94 : rulesFs * 0.84).toFixed(2)}cqw`,
                lineHeight: 1.24,
              }}
            >
              {card.flavorPt}
            </p>
          )}
        </div>
      )}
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
