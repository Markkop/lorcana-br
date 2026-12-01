import { createContext, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { type Card, CLASS_PT, RARITY_PT, TYPE_PT } from '../lib/cards'
import { INK_BY_ID, type InkId } from '../data/inks'
import { KEYWORDS, type Keyword } from '../data/keywords'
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
  overlay,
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
  overlay?: ReactNode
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
          {overlay}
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
          className="inline-block align-baseline font-bold uppercase tracking-[0.02em] text-white"
          style={{
            background: fullArt ? 'rgba(255,255,255,0.16)' : pillBg,
            marginRight: '0.3em',
            borderRadius: '0.22em',
            padding: '0.04em 0.3em',
            fontSize: '0.88em',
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

function FlavorDivider({ fullArt }: { fullArt: boolean }) {
  const lineColor = fullArt ? 'rgba(244, 211, 126, 0.55)' : 'rgba(116, 82, 34, 0.65)'
  const gemColor = fullArt ? 'rgba(244, 211, 126, 0.82)' : '#745222'
  return (
    <div
      data-tr-flavor-divider="1"
      aria-hidden="true"
      className="flex w-full items-center justify-center"
      style={{
        gap: '0.36em',
        marginTop: '0.32em',
        marginBottom: '0.28em',
        padding: '0 4%',
      }}
    >
      <span
        className="flex-1"
        style={{ height: '0.09em', minHeight: '1px', background: `linear-gradient(90deg, transparent 0%, ${lineColor} 100%)` }}
      />
      <svg
        viewBox="0 0 28 10"
        className="shrink-0 overflow-visible"
        style={{ width: '1.75em', height: '0.52em' }}
      >
        <circle cx="3" cy="5" r="1.35" fill={gemColor} opacity="0.8" />
        <polygon points="14,0.8 18.6,5 14,9.2 9.4,5" fill={gemColor} />
        <circle cx="25" cy="5" r="1.35" fill={gemColor} opacity="0.8" />
      </svg>
      <span
        className="flex-1"
        style={{ height: '0.09em', minHeight: '1px', background: `linear-gradient(90deg, ${lineColor} 0%, transparent 100%)` }}
      />
    </div>
  )
}

interface RulesFitJob {
  el: HTMLDivElement
  cacheKey: string
  minFs: number
  maxFs: number
  force: boolean
}

const fittedRulesFsCache = new Map<string, number>()
const pendingRulesFits = new Map<HTMLDivElement, RulesFitJob>()
let fitFlushScheduled = false

function flushRulesFits() {
  fitFlushScheduled = false
  const jobs = Array.from(pendingRulesFits.values())
  pendingRulesFits.clear()
  if (!jobs.length) return

  // Fase 1: mede dimensões e separa candidatos com cache válido (1 reflow para todo o lote)
  const measured = jobs
    .map((job) => {
      const w = job.el.clientWidth
      const h = job.el.clientHeight
      const bucket = w >= 240 ? 'L' : 'S'
      return { ...job, w, h, fullKey: `${job.cacheKey}|${bucket}` }
    })
    .filter((j) => j.w >= 10 && j.h >= 10)

  if (!measured.length) return

  const cachedCandidates: typeof measured = []
  const needSearch: typeof measured = []

  for (const j of measured) {
    const cached = fittedRulesFsCache.get(j.fullKey)
    if (!j.force && cached !== undefined) {
      j.el.style.setProperty('--tr-fs', `${cached}cqw`)
      cachedCandidates.push(j)
    } else {
      needSearch.push(j)
    }
  }

  for (const j of cachedCandidates) {
    if (j.el.scrollHeight > j.el.clientHeight) {
      needSearch.push(j)
    }
  }

  if (!needSearch.length) return

  // Fase 2: testa maxFs em lote para resolver cartas curtas em 1 único reflow
  for (const j of needSearch) {
    j.el.style.setProperty('--tr-fs', `${j.maxFs}cqw`)
  }

  const active: Array<(typeof needSearch)[number] & { lo: number; hi: number; best: number }> = []
  for (const j of needSearch) {
    if (j.el.scrollHeight <= j.el.clientHeight) {
      fittedRulesFsCache.set(j.fullKey, j.maxFs)
    } else {
      active.push({ ...j, lo: j.minFs, hi: j.maxFs, best: j.minFs })
    }
  }

  // Fase 3: busca binária sincronizada em lote (8 reflows totais mesmo com 96 cartas)
  for (let iter = 0; iter < 8 && active.length > 0; iter++) {
    for (const a of active) {
      const mid = (a.lo + a.hi) / 2
      a.el.style.setProperty('--tr-fs', `${mid.toFixed(3)}cqw`)
    }
    for (const a of active) {
      const mid = (a.lo + a.hi) / 2
      if (a.el.scrollHeight <= a.el.clientHeight) {
        a.best = mid
        a.lo = mid
      } else {
        a.hi = mid
      }
    }
  }

  // Fase 4: grava tamanho final com folga subpixel de 1,5% para evitar cortes entre DPRs
  for (const a of active) {
    const finalFs = Math.max(a.minFs, +(a.best * 0.985).toFixed(3))
    a.el.style.setProperty('--tr-fs', `${finalFs}cqw`)
    fittedRulesFsCache.set(a.fullKey, finalFs)
  }
}

function scheduleRulesFit(job: RulesFitJob) {
  const prev = pendingRulesFits.get(job.el)
  pendingRulesFits.set(job.el, prev ? { ...job, force: prev.force || job.force } : job)
  if (!fitFlushScheduled) {
    fitFlushScheduled = true
    queueMicrotask(flushRulesFits)
  }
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

  // Sempre mostra regras e texto de ambientação traduzido (com divisor) quando existirem na carta
  const lines = card.pt.length ? card.pt : []
  const flavorText = card.flavorPt ?? card.flavorEn
  const showFlavor = !!flavorText
  const showTextBox = lines.length > 0 || showFlavor
  const isVanillaFlavorOnly = lines.length === 0 && showFlavor
  const hasRulesAndFlavor = lines.length > 0 && showFlavor

  // Limites generosos de fonte em cqw; busca binária em lote maximiza o tamanho sem cortar
  const minFs = isLoc ? 1.65 : 2.0
  const maxFs = isLoc ? (isVanillaFlavorOnly ? 4.35 : 4.05) : isVanillaFlavorOnly ? 5.9 : 5.45
  const cacheKey = `${card.id}|${isLoc ? 1 : 0}|${hasLoreCol ? 1 : 0}`
  const initialFs =
    fittedRulesFsCache.get(`${cacheKey}|L`) ??
    fittedRulesFsCache.get(`${cacheKey}|S`) ??
    (isLoc ? 2.6 : 3.6)

  const rulesBoxRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = rulesBoxRef.current
    if (!showTextBox || !el) return

    let lastW = 0
    const enqueue = (force = false) => {
      const w = el.clientWidth
      if (w < 10) return
      if (!force && Math.abs(w - lastW) < 2) return
      lastW = w
      scheduleRulesFit({ el, cacheKey, minFs, maxFs, force })
    }

    enqueue(false)

    let cancelled = false
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => {
        if (!cancelled) enqueue(true)
      })
    }

    const ro = new ResizeObserver(() => enqueue(false))
    ro.observe(el)
    return () => {
      cancelled = true
      pendingRulesFits.delete(el)
      ro.disconnect()
    }
  }, [cacheKey, minFs, maxFs, showTextBox])

  const nameLen = name.length
  const nameFs = isLoc
    ? nameLen > 24
      ? 2.55
      : nameLen > 18
        ? 3.0
        : nameLen > 12
          ? 3.45
          : 3.85
    : isChar
      ? nameLen > 22
        ? 3.2
        : nameLen > 16
          ? 3.8
          : nameLen > 11
            ? 4.45
            : 5.15
      : nameLen > 28
        ? 3.4
        : nameLen > 21
          ? 4.1
          : nameLen > 14
            ? 4.85
            : 5.6

  const versionLen = version?.length ?? 0
  const versionFs = Math.min(
    nameFs * 0.62,
    isLoc
      ? versionLen > 24
        ? 1.9
        : 2.25
      : isChar
        ? versionLen > 32
          ? 2.15
          : versionLen > 24
            ? 2.5
            : 2.95
        : 2.8,
  )

  const barFs = isLoc
    ? 2.2
    : barPt.length > 42
      ? 1.9
      : barPt.length > 34
        ? 2.15
        : barPt.length > 26
          ? 2.45
          : 2.75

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

      {/* 3. Caixa de texto (regras + divisor + ambientação) — autoajustada para preencher bem o espaço */}
      {showTextBox && (
        <div
          ref={rulesBoxRef}
          data-tr-zone="rules"
          className="absolute flex flex-col justify-center overflow-hidden"
          style={
            {
              '--tr-fs': `${initialFs}cqw`,
              fontSize: 'var(--tr-fs)',
              top: isLoc ? '68.6%' : '67.2%',
              bottom: isLoc ? '10.6%' : '7.0%',
              left: isLoc ? '3.2%' : '4.5%',
              right: isLoc ? (hasLoreCol ? '11.2%' : '3.2%') : hasLoreCol ? '12.2%' : '4.5%',
              padding: isLoc ? '1.05cqw 1.65cqw' : '1.4cqw 2.0cqw',
              background: isFullArt
                ? 'rgba(14, 12, 20, 0.85)'
                : 'linear-gradient(180deg, #ecc888 0%, #e9c383 100%)',
              color: isFullArt ? '#f5efe2' : '#1b130a',
              borderRadius: isFullArt ? '1.2cqw' : '0.4cqw',
              border: isFullArt ? '0.25cqw solid rgb(232 199 124 / .35)' : undefined,
              backdropFilter: isFullArt ? 'blur(3px)' : undefined,
            } as CSSProperties
          }
        >
          {lines.length > 0 && (
            <div
              className="space-y-[0.34em]"
              style={{
                lineHeight: isLoc ? 1.18 : 1.2,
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
            <div data-tr-flavor="1">
              {hasRulesAndFlavor && <FlavorDivider fullArt={isFullArt} />}
              <p
                className={`whitespace-pre-line italic ${
                  hasRulesAndFlavor
                    ? isFullArt
                      ? 'text-white/84'
                      : 'text-[#3a2813]'
                    : isFullArt
                      ? 'text-center text-white/92'
                      : 'text-center text-[#362614]'
                }`}
                style={{
                  fontSize: isVanillaFlavorOnly ? '0.96em' : '0.88em',
                  lineHeight: 1.18,
                }}
              >
                {flavorText}
              </p>
            </div>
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

type HotspotId = 'cost' | 'name' | 'strength' | 'move' | 'willpower' | 'ink' | 'type' | 'rules' | 'lore' | 'footer'

interface CardHotspot {
  id: HotspotId
  label: string
  style: CSSProperties
  tagPos?: 'top' | 'bottom'
  tagAlign?: 'left' | 'center' | 'right'
  title: string
  badge?: ReactNode
  summary: ReactNode
  extra?: ReactNode
}

const ORIGIN_INFO: Record<string, { label: string; desc: string }> = {
  Storyborn: {
    label: 'Nascido da História (Storyborn)',
    desc: 'Personagem fiel à sua versão original nos filmes da Disney.',
  },
  Dreamborn: {
    label: 'Nascido do Sonho (Dreamborn)',
    desc: 'Versão reimaginada pela tinta mágica de Lorcana.',
  },
  Floodborn: {
    label: 'Nascido da Enchente (Floodborn)',
    desc: 'Versão transformada pela Enchente; costuma ter Transmutar (Shift) para entrar sobre outro personagem de mesmo nome.',
  },
}

const TYPE_EXPLAIN: Record<Card['type'], string> = {
  Character: 'Fica na mesa. Depois de secar, pode sair em missão, desafiar, cantar canções e usar habilidades.',
  Action: 'Resolve seu efeito imediatamente ao ser jogada e vai direto para a pilha de descarte.',
  Song: 'É uma Ação especial: além de pagar o custo em tinta, você pode exaurir um personagem seco de custo igual ou maior para cantá-la de graça.',
  Item: 'Fica na mesa gerando efeitos contínuos ou ativáveis. Não pode ser desafiado em combate.',
  Location: 'Fica na mesa, gera lore no início do seu turno e pode receber personagens. Pode ser desafiado mesmo pronto e não causa dano de volta.',
}

function detectCardKeywords(card: Card): Keyword[] {
  const enText = card.en.join('\n')
  if (!enText) return []
  return KEYWORDS.filter((kw) => new RegExp(`\\b${kw.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(enText))
}

function buildCardHotspots(card: Card, pt: boolean): CardHotspot[] {
  const isChar = !card.landscape && card.type === 'Character'
  const isLoc = card.landscape
  const hasLoreCol = (isChar || isLoc) && (card.lore ?? 0) > 0
  const isFullArt = card.rarity === 'Enchanted' || card.rarity === 'Epic' || card.rarity === 'Iconic'
  const kws = detectCardKeywords(card)
  const originKey = card.classifications.find((c) => ORIGIN_INFO[c])
  const otherClasses = card.classifications.filter((c) => !ORIGIN_INFO[c])
  const hasTranslatedName =
    (!!card.namePt && card.namePt !== card.name) || (!!card.versionPt && card.versionPt !== card.version)

  const zones: CardHotspot[] = []

  // 1. Custo & anel de tinteiro
  zones.push({
    id: 'cost',
    label: 'Custo',
    tagPos: 'bottom',
    tagAlign: isLoc ? 'right' : 'left',
    style: isLoc
      ? { top: '2.6%', right: '2.0%', width: '12.4%', height: '18.0%', borderRadius: '9999px' }
      : { top: '2.0%', left: '2.8%', width: '16.0%', height: '12.0%', borderRadius: '9999px' },
    title: 'Custo de tinta',
    badge: (
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-flex items-center gap-0.5 font-bold tabular-nums text-gold-2">
          {card.cost} <GameIcon k="I" size={12} />
        </span>
        <span
          className={`rounded border px-1.5 py-0.5 text-[0.7rem] font-semibold ${
            card.inkwell ? 'border-gold/50 bg-gold/12 text-gold-2' : 'border-line bg-night-2 text-fg-3'
          }`}
        >
          {card.inkwell ? 'Tintável' : 'Não tintável'}
        </span>
      </span>
    ),
    summary: (
      <>
        Você exaure <b>{card.cost}</b> {card.cost === 1 ? 'carta' : 'cartas'} do tinteiro <GameIcon k="I" /> para jogar esta carta.{' '}
        {card.inkwell
          ? 'O anel dourado em volta do número indica que ela também pode ir para o tinteiro (1 vez por turno).'
          : 'Sem o anel dourado ao redor do número, ela não pode ser colocada no tinteiro — só jogada pelo custo.'}
      </>
    ),
    extra:
      card.type === 'Song' ? (
        <p className="text-[0.82rem] text-gold-2/90">
          Por ser uma <b>Canção</b>, qualquer personagem seco seu com custo <b>{card.cost} ou mais</b> pode ser exaurido para cantá-la sem pagar tinta.
        </p>
      ) : undefined,
  })

  // 2. Nome e versão
  zones.push({
    id: 'name',
    label: 'Nome',
    style: isLoc
      ? { top: '50.0%', left: '14.2%', right: '14.2%', height: '13.2%', borderRadius: '0.45rem' }
      : { top: '53.0%', left: '4.2%', right: isChar ? '29.2%' : '4.2%', height: '10.2%', borderRadius: '0.45rem' },
    title: card.version ? 'Nome e versão' : 'Nome da carta',
    summary: card.version ? (
      <>
        Cada deck pode ter até <b>4 cópias</b> do mesmo nome completo (nome + versão). Outras versões do mesmo personagem contam separadamente — e <b>Transmutar (Shift)</b> verifica só o nome principal.
      </>
    ) : (
      <>
        Cada deck pode ter até <b>4 cópias</b> de uma carta com o mesmo nome.
      </>
    ),
    extra: hasTranslatedName ? (
      <p className="text-[0.82rem] text-fg-3">
        {pt ? 'Original (EN)' : 'Em português'}:{' '}
        <span className="text-fg-2">
          {pt
            ? `${card.name}${card.version ? ` — ${card.version}` : ''}`
            : `${card.namePt ?? card.name}${card.versionPt || card.version ? ` — ${card.versionPt ?? card.version}` : ''}`}
        </span>
      </p>
    ) : undefined,
  })

  // 3. Força (Personagens)
  if (card.strength != null && isChar) {
    zones.push({
      id: 'strength',
      label: 'Força',
      style: { top: '52.0%', left: '71.2%', width: '12.6%', height: '11.8%', borderRadius: '9999px' },
      title: 'Força',
      badge: (
        <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gold-2">
          {card.strength} <GameIcon k="S" size={13} />
        </span>
      ),
      summary: (
        <>
          Causa <b>{card.strength} de dano</b> em desafios — tanto quando ataca quanto ao revidar quando é desafiado.
        </>
      ),
    })
  }

  // 4. Custo de movimento (Locais)
  if (card.move != null && isLoc) {
    zones.push({
      id: 'move',
      label: 'Mover',
      tagAlign: 'left',
      style: { top: '50.0%', left: '4.4%', width: '9.4%', height: '13.2%', borderRadius: '9999px' },
      title: 'Custo de movimento',
      badge: (
        <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gold-2">
          {card.move} <GameIcon k="I" size={12} />
        </span>
      ),
      summary: (
        <>
          Pague <b>{card.move}</b> <GameIcon k="I" /> na sua fase principal para mover um dos seus personagens para este local. Personagens que entraram neste turno já podem se mover.
        </>
      ),
    })
  }

  // 5. Vontade (Personagens e Locais)
  if (card.willpower != null) {
    zones.push({
      id: 'willpower',
      label: 'Vontade',
      tagAlign: 'right',
      style: isLoc
        ? { top: '50.0%', right: '4.0%', width: '9.8%', height: '13.2%', borderRadius: '9999px' }
        : { top: '52.0%', left: '84.2%', width: '12.2%', height: '11.8%', borderRadius: '9999px' },
      title: 'Vontade',
      badge: (
        <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gold-2">
          {card.willpower} <GameIcon k="W" size={13} />
        </span>
      ),
      summary: isLoc ? (
        <>
          Aguenta até <b>{card.willpower} de dano</b> antes de ser banido. O dano acumula entre turnos; locais podem ser desafiados mesmo prontos e não causam dano de volta.
        </>
      ) : (
        <>
          Quando o dano acumulado chega a <b>{card.willpower}</b>, o personagem é banido e vai para o descarte. O dano permanece de um turno para o outro.
        </>
      ),
    })
  }

  // 6. Emblema da tinta
  zones.push({
    id: 'ink',
    label: 'Tinta',
    tagAlign: 'left',
    style: isLoc
      ? { top: '63.6%', left: '3.0%', width: '6.0%', height: '4.6%', borderRadius: '9999px' }
      : { top: '63.6%', left: '4.6%', width: '6.8%', height: '3.5%', borderRadius: '9999px' },
    title: card.inks.length > 1 ? 'Tintas da carta (dupla)' : 'Tinta da carta',
    badge: (
      <span className="inline-flex items-center gap-2">
        {card.inks.map((id) => (
          <span key={id} className="inline-flex items-center gap-1 text-[0.78rem] font-semibold text-fg">
            <InkColorIcon ink={id} size={14} />
            {INK_BY_ID[id].pt}
          </span>
        ))}
      </span>
    ),
    summary: (
      <div className="space-y-1.5">
        {card.inks.map((id) => (
          <p key={id}>
            <b className="text-fg">{INK_BY_ID[id].pt}:</b> {INK_BY_ID[id].vibe}
          </p>
        ))}
      </div>
    ),
    extra: (
      <p className="text-[0.8rem] text-fg-3">
        {card.inks.length > 1
          ? 'Carta de duas tintas: só pode entrar em decks que usem exatamente essas duas cores.'
          : 'Cada deck pode combinar no máximo 2 tintas diferentes.'}
      </p>
    ),
  })

  // 7. Tipo e classificações
  zones.push({
    id: 'type',
    label: card.classifications.length ? 'Classificações' : 'Tipo',
    style: isLoc
      ? { top: '63.6%', left: '9.4%', right: '3.8%', height: '4.6%', borderRadius: '0.35rem' }
      : { top: '63.6%', left: '11.8%', right: '4.6%', height: '3.5%', borderRadius: '0.35rem' },
    title: card.classifications.length ? 'Tipo e classificações' : 'Tipo da carta',
    badge: <span className="text-[0.78rem] font-semibold text-gold-2">{TYPE_PT[card.type]}</span>,
    summary: TYPE_EXPLAIN[card.type],
    extra: (originKey || otherClasses.length > 0) && (
      <div className="space-y-1.5 text-[0.82rem] text-fg-2">
        {originKey && (
          <p>
            <b className="text-fg">{ORIGIN_INFO[originKey].label}:</b> {ORIGIN_INFO[originKey].desc}
          </p>
        )}
        {otherClasses.length > 0 && (
          <p className="text-fg-3">
            Outras cartas podem citar{' '}
            <span className="text-fg-2">{otherClasses.map((c) => CLASS_PT[c] ?? c).join(', ')}</span> em habilidades e bônus.
          </p>
        )}
      </div>
    ),
  })

  // 8. Caixa de texto (habilidades e ambientação)
  const oppositeLines = pt ? card.en : card.pt.length ? card.pt : []
  const showOppositeLines =
    oppositeLines.length > 0 &&
    oppositeLines.some((line, idx) => line !== (pt ? card.pt[idx] : card.en[idx]))
  const oppositeFlavor = pt ? card.flavorEn : card.flavorPt
  const showOppositeFlavor =
    !!oppositeFlavor && oppositeFlavor !== (pt ? card.flavorPt : card.flavorEn)

  zones.push({
    id: 'rules',
    label: card.en.length ? 'Habilidades' : 'Texto',
    style: isLoc
      ? { top: '68.6%', bottom: '10.6%', left: '3.2%', right: hasLoreCol ? '11.6%' : '3.2%', borderRadius: '0.45rem' }
      : { top: '67.4%', bottom: '7.2%', left: '4.5%', right: hasLoreCol ? '12.6%' : '4.5%', borderRadius: '0.45rem' },
    title: card.en.length ? 'Caixa de habilidades' : 'Carta baunilha',
    summary:
      card.en.length === 0 ? (
        'Sem habilidades especiais — uma carta "baunilha", focada apenas nos números. O texto em itálico é ambientação e não afeta o jogo.'
      ) : kws.length > 0 ? (
        'Contém palavras-chave com regras próprias resumidas abaixo:'
      ) : (
        'Mostra os efeitos e condições desta carta em partida. Textos em itálico entre parênteses são lembretes da regra.'
      ),
    extra: (
      <div className="space-y-2.5">
        {kws.length > 0 && (
          <div className="space-y-2">
            {kws.map((kw) => (
              <div key={kw.en} className="rounded border border-gilt/45 bg-night-2/85 px-2.5 py-2">
                <p className="text-[0.82rem] font-semibold text-gold-2">
                  {kw.pt} <span className="font-normal text-fg-3">({kw.en})</span>
                </p>
                <p className="mt-0.5 text-[0.8rem] leading-snug text-fg-2">{kw.short}</p>
              </div>
            ))}
          </div>
        )}
        {showOppositeLines && (
          <div className="space-y-1.5 border-t border-line pt-2 text-[0.82rem]">
            <p className="label">{pt ? 'Texto original (EN)' : 'Tradução (PT-BR)'}</p>
            {oppositeLines.map((line, idx) => (
              <p key={idx} className="leading-snug text-fg-2">
                <RulesLine line={line} plain={pt} />
              </p>
            ))}
          </div>
        )}
        {showOppositeFlavor && (
          <p className="border-l-2 border-gold/35 pl-2.5 text-[0.78rem] italic text-fg-3 whitespace-pre-line">
            {oppositeFlavor}
          </p>
        )}
      </div>
    ),
  })

  // 9. Lore (Personagens e Locais com lore > 0)
  if (hasLoreCol) {
    zones.push({
      id: 'lore',
      label: 'Lore',
      tagAlign: 'right',
      style: isLoc
        ? { top: '68.6%', bottom: '10.6%', right: '3.0%', width: '8.2%', borderRadius: '0.45rem' }
        : { top: '67.4%', bottom: '7.2%', right: '4.2%', width: '8.0%', borderRadius: '0.45rem' },
      title: 'Lore',
      badge: (
        <span className="inline-flex items-center gap-1 font-bold tabular-nums text-gold-2">
          {card.lore} <GameIcon k="L" size={13} />
        </span>
      ),
      summary: isLoc ? (
        <>
          Gera <b>{card.lore} de lore</b> <GameIcon k="L" /> automaticamente no <b>início de cada turno seu</b> enquanto estiver na mesa. O primeiro a chegar a 20 vence.
        </>
      ) : (
        <>
          Exaurir este personagem seco para <b>sair em missão</b> garante <b>{card.lore} de lore</b> <GameIcon k="L" /> rumo aos 20 necessários para vencer.
        </>
      ),
    })
  }

  // 10. Rodapé (raridade, coleção e artista)
  zones.push({
    id: 'footer',
    label: 'Raridade',
    style: isLoc
      ? { bottom: '1.4%', left: '3.5%', right: '3.5%', height: '8.6%', borderRadius: '0.4rem' }
      : { bottom: '1.2%', left: '4.5%', right: '4.5%', height: '5.5%', borderRadius: '0.4rem' },
    title: 'Raridade e coleção',
    badge: <span className="text-[0.78rem] font-semibold text-gold-2">{RARITY_PT[card.rarity] ?? card.rarity}</span>,
    summary: (
      <>
        O símbolo central indica a raridade (<b>{RARITY_PT[card.rarity] ?? card.rarity}</b>), junto do número da carta (<b>nº {card.num}</b>) na coleção <b>{card.setName ?? card.set}</b> e o crédito de ilustração.
      </>
    ),
    extra: isFullArt ? (
      <p className="text-[0.8rem] text-gold-2/90">
        Versão especial com arte estendida: joga exatamente igual à carta padrão nas regras.
      </p>
    ) : undefined,
  })

  return zones
}

function CardModal({ card, startPt, onClose }: { card: Card; startPt: boolean; onClose: () => void }) {
  const [pt, setPt] = useState(startPt)
  const [hovered, setHovered] = useState<HotspotId | null>(null)
  const [pinned, setPinned] = useState<HotspotId | null>(null)
  const [showGuides, setShowGuides] = useState(true)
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

  const big = useMemo(() => ({ ...card, imgSmall: card.img }), [card])
  const hotspots = useMemo(() => buildCardHotspots(card, pt), [card, pt])
  const activeId = hovered ?? pinned
  const activeSpot = hotspots.find((h) => h.id === activeId) ?? null

  const hotspotOverlay = (
    <div
      data-card-hotspots="1"
      className="absolute inset-0 z-[4]"
      onMouseLeave={() => setHovered(null)}
    >
      {hotspots.map((spot) => {
        const isActive = activeId === spot.id
        const isDimmed = activeId !== null && !isActive
        const alignCls =
          spot.tagAlign === 'left'
            ? 'left-0'
            : spot.tagAlign === 'right'
              ? 'right-0'
              : 'left-1/2 -translate-x-1/2'
        return (
          <button
            key={spot.id}
            type="button"
            data-hotspot={spot.id}
            aria-label={`${spot.title}: ver detalhes`}
            aria-pressed={pinned === spot.id}
            onMouseEnter={() => setHovered(spot.id)}
            onFocus={() => setHovered(spot.id)}
            onBlur={() => setHovered((cur) => (cur === spot.id ? null : cur))}
            onClick={(e) => {
              e.stopPropagation()
              setPinned((cur) => (cur === spot.id ? null : spot.id))
            }}
            className="group absolute cursor-pointer transition-all duration-150 focus:outline-none"
            style={{
              ...spot.style,
              border: isActive
                ? '2px solid #f4d37e'
                : showGuides
                  ? '1.5px dashed rgba(232, 199, 124, 0.45)'
                  : '1.5px solid transparent',
              background: isActive
                ? 'rgba(244, 211, 126, 0.18)'
                : showGuides && !isDimmed
                  ? 'rgba(232, 199, 124, 0.04)'
                  : 'transparent',
              boxShadow: isActive
                ? '0 0 0 2px rgba(244, 211, 126, 0.25), 0 0 16px rgba(244, 211, 126, 0.45)'
                : undefined,
              opacity: isDimmed ? (showGuides ? 0.28 : 0) : 1,
              zIndex: isActive ? 6 : 4,
            }}
          >
            {isActive && (
              <span
                data-hotspot-tag={spot.id}
                className={`pointer-events-none absolute whitespace-nowrap rounded bg-night/95 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] text-gold-2 shadow-md ring-1 ring-gold/70 ${alignCls} ${
                  spot.tagPos === 'bottom' ? 'top-full mt-1' : 'bottom-full mb-1'
                }`}
              >
                {spot.label}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/75 p-3 sm:p-5 md:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={card.namePt ?? card.name}
    >
      <motion.div
        initial={{ y: 12, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 8, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}
        ref={panel}
        onClick={(e) => e.stopPropagation()}
        className={`plate relative w-full !bg-night p-4 sm:p-5 ${card.landscape ? 'max-w-[880px]' : 'max-w-[780px]'}`}
      >
        {/* Barra superior compacta com dados que não ficam legíveis na carta */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8rem] text-fg-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg-2">
              {card.inks.map((i) => (
                <span key={i} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <InkColorIcon ink={i} size="1.15em" />
                  {INK_BY_ID[i].pt}
                </span>
              ))}
            </span>
            <span aria-hidden="true">·</span>
            <span>{card.setName ?? `Coleção ${card.set}`}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">nº {card.num}</span>
            <span aria-hidden="true">·</span>
            <span className="rounded border border-gilt/50 bg-night-2 px-1.5 py-0.5 text-[0.72rem] font-semibold text-gold-2">
              {RARITY_PT[card.rarity] ?? card.rarity}
            </span>
          </div>
          <button ref={closeBtn} onClick={onClose} className="btn-line !px-3 !py-1 text-xs">
            Fechar
          </button>
        </div>

        <div
          className={`grid gap-5 md:items-stretch ${
            card.landscape
              ? 'md:min-h-[380px] md:grid-cols-[minmax(0,450px)_1fr]'
              : 'md:grid-cols-[minmax(0,335px)_1fr]'
          }`}
        >
          {/* Carta com áreas interativas de destaque */}
          <div className="mx-auto flex w-full max-w-[335px] flex-col gap-2.5 md:mx-0 md:max-w-none">
            <CardImage
              card={big}
              translate={pt}
              onClick={null}
              overlay={hotspotOverlay}
              className="w-full"
              eager
            />
            <div className="flex items-center gap-2">
              <div
                className="flex flex-1 rounded border border-gilt text-xs font-semibold"
                role="group"
                aria-label="Idioma da carta"
              >
                <button
                  type="button"
                  onClick={() => setPt(false)}
                  aria-pressed={!pt}
                  className={`flex-1 px-2.5 py-1.5 transition-colors ${!pt ? 'bg-gold text-night' : 'text-fg-2 hover:text-fg'}`}
                >
                  Original (EN)
                </button>
                <button
                  type="button"
                  onClick={() => setPt(true)}
                  aria-pressed={pt}
                  className={`flex-1 px-2.5 py-1.5 transition-colors ${pt ? 'bg-gold text-night' : 'text-fg-2 hover:text-fg'}`}
                >
                  Tradução (PT)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                aria-pressed={showGuides}
                title="Mostrar ou ocultar contornos das áreas na carta"
                className={`rounded border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  showGuides
                    ? 'border-gilt/70 bg-gold/10 text-gold-2'
                    : 'border-line text-fg-3 hover:border-fg-3 hover:text-fg'
                }`}
              >
                Áreas
              </button>
            </div>
          </div>

          {/* Painel contextual com altura fixa à coluna da carta — nunca desloca chips nem a carta no hover */}
          <div className="relative min-w-0">
            <div className="flex flex-col gap-3 md:absolute md:inset-0">
              {/* Seleção rápida fixa no topo, sincronizada com as áreas da carta */}
              <div className="shrink-0">
                <p className="label mb-1.5">Partes desta carta</p>
                <div className="flex flex-wrap gap-1.5" onMouseLeave={() => setHovered(null)}>
                  {hotspots.map((spot) => {
                    const isActive = activeId === spot.id
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        data-hotspot-chip={spot.id}
                        aria-pressed={pinned === spot.id}
                        onMouseEnter={() => setHovered(spot.id)}
                        onFocus={() => setHovered(spot.id)}
                        onBlur={() => setHovered((cur) => (cur === spot.id ? null : cur))}
                        onClick={() => setPinned((cur) => (cur === spot.id ? null : spot.id))}
                        className={`rounded border px-2 py-1 text-xs font-semibold transition-colors ${
                          isActive
                            ? 'border-gold bg-gold/18 text-gold-2'
                            : 'border-line bg-night-2/60 text-fg-2 hover:border-gilt/70 hover:text-fg'
                        }`}
                      >
                        {spot.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Detalhes da área em foco (rola internamente se houver muito conteúdo) */}
              <div
                data-hotspot-inspector="1"
                className={`min-h-[168px] flex-1 overflow-y-auto overscroll-contain rounded-md border p-3.5 transition-colors ${
                  activeSpot
                    ? 'border-gilt/75 bg-night-2/85'
                    : 'border-line/80 bg-night-2/45'
                }`}
              >
                {activeSpot ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-gold-2">{activeSpot.title}</h3>
                      <div className="flex items-center gap-2">
                        {activeSpot.badge}
                        {pinned === activeSpot.id && (
                          <button
                            type="button"
                            onClick={() => setPinned(null)}
                            aria-label="Desafixar área"
                            className="rounded border border-line px-1.5 py-0.5 text-[0.7rem] text-fg-3 hover:border-fg-3 hover:text-fg"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[0.88rem] leading-relaxed text-fg-2">{activeSpot.summary}</div>
                    {activeSpot.extra}
                  </div>
                ) : (
                  <div className="flex h-full min-h-[136px] flex-col justify-center gap-1.5 text-fg-2">
                    <p className="text-[0.88rem] font-medium text-fg">
                      Passe o mouse sobre qualquer área destacada da carta
                    </p>
                    <p className="text-[0.8rem] text-fg-3">
                      Veja o que cada número, símbolo ou seção significa — ou toque em uma parte acima para fixar.
                    </p>
                  </div>
                )}
              </div>

              {/* Metadados compactos que não estão evidentes na carta */}
              <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-xs text-fg-3">
                {!!card.illustrators?.length && (
                  <span>
                    Ilustração: <span className="text-fg-2">{card.illustrators.join(', ')}</span>
                  </span>
                )}
                <span>
                  {card.reviewed
                    ? 'Tradução revisada à mão'
                    : 'Tradução automática com glossário'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export { Icons, CostBadge }
