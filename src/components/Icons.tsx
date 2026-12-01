import { Fragment, type ReactNode, type SVGProps } from 'react'
import { INK_BY_ID, type InkId } from '../data/inks'

type P = SVGProps<SVGSVGElement> & { size?: number | string }

const base = (size: P['size']) => ({ width: size ?? '1em', height: size ?? '1em', viewBox: '0 0 24 24' })

/** Força {S} */
export function StrengthIcon({ size, ...p }: P) {
  return (
    <svg {...base(size)} {...p} aria-label="Força">
      <path
        fill="currentColor"
        d="M12 1.5 14.2 8l6.8-.6-5 4.6 3.6 6.2-6.4-2.6L12 22.5l-1.2-6.9-6.4 2.6L8 12 3 7.4l6.8.6z"
      />
    </svg>
  )
}

/** Força de vontade {W} */
export function WillpowerIcon({ size, ...p }: P) {
  return (
    <svg {...base(size)} {...p} aria-label="Vontade">
      <path fill="currentColor" d="M12 1.8 21 5v6.4c0 5.6-3.9 9.6-9 11-5.1-1.4-9-5.4-9-11V5z" />
      <path fill="rgba(0,0,0,.25)" d="M12 4.2v16c3.9-1.3 6.6-4.6 6.6-8.8V6.6z" />
    </svg>
  )
}

/** Lore {L} */
export function LoreIcon({ size, ...p }: P) {
  return (
    <svg {...base(size)} {...p} aria-label="Lore">
      <path fill="currentColor" d="M12 1.5 19 12l-7 10.5L5 12z" />
      <path fill="rgba(255,255,255,.35)" d="M12 1.5 19 12h-7z" />
      <path fill="rgba(0,0,0,.2)" d="M12 22.5 5 12h7z" />
    </svg>
  )
}

/** Tinta {I} */
export function InkIcon({ size, ...p }: P) {
  return (
    <svg {...base(size)} {...p} aria-label="Tinta">
      <path fill="currentColor" d="M12 1.5 21.1 6.75v10.5L12 22.5l-9.1-5.25V6.75z" />
      <path fill="rgba(0,0,0,.3)" d="M12 6.5c2 2.6 3.4 4.6 3.4 6.4a3.4 3.4 0 0 1-6.8 0c0-1.8 1.4-3.8 3.4-6.4z" />
    </svg>
  )
}

/** Exaurir {E} */
export function ExertIcon({ size, ...p }: P) {
  return (
    <svg {...base(size)} {...p} aria-label="Exaurir">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        d="M6 18.5A8 8 0 1 1 18.6 16"
      />
      <path fill="currentColor" d="M21.5 13.2 18.9 19l-5.3-3.4z" />
    </svg>
  )
}

/** Ícone colorido oficial de cada uma das 6 tintas de Lorcana */
export function InkColorIcon({
  ink,
  size = '1.08em',
  className = '',
  standalone = false,
}: {
  ink: InkId
  size?: number | string
  className?: string
  standalone?: boolean
}) {
  const info = INK_BY_ID[ink]
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    'data-ink-icon': ink,
    style: { verticalAlign: '-0.18em', display: 'inline-block' },
    className: `shrink-0 ${className}`,
    ...(standalone ? { role: 'img', 'aria-label': info.pt } : { 'aria-hidden': true as const }),
  }

  switch (ink) {
    case 'Amber':
      // Sol radiante dourado com gema central
      return (
        <svg {...common}>
          <path
            d="M12 1.2 14.3 5.5 19.1 4.4 18 9.2 22.4 12 18 14.8 19.1 19.6 14.3 18.5 12 22.8 9.7 18.5 4.9 19.6 6 14.8 1.6 12 6 9.2 4.9 4.4 9.7 5.5 Z"
            fill="#f4b223"
            stroke="#593503"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="4.8" fill="#a86806" />
          <path d="M12 8.1 14.8 12 12 15.9 9.2 12 Z" fill="#ffe799" />
        </svg>
      )
    case 'Amethyst':
      // Estrela arcana de 4 pontas com faceta luminosa
      return (
        <svg {...common}>
          <path
            d="M12 1.4 15.1 8.9 22.6 12 15.1 15.1 12 22.6 8.9 15.1 1.4 12 8.9 8.9 Z"
            fill="#a755c2"
            stroke="#2f0d3d"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M12 1.4 15.1 8.9 12 12 8.9 8.9 Z" fill="#d99cf0" fillOpacity="0.65" />
          <path d="M12 12 15.1 15.1 12 22.6 8.9 15.1 Z" fill="#5e1f78" fillOpacity="0.55" />
          <circle cx="12" cy="12" r="2.1" fill="#f6e0ff" />
        </svg>
      )
    case 'Emerald':
      // Gema esmeralda facetada com folha estilizada
      return (
        <svg {...common}>
          <path
            d="M12 1.5 20.4 6.5 20.4 17.5 12 22.5 3.6 17.5 3.6 6.5 Z"
            fill="#28a74e"
            stroke="#0b3b1b"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M12 1.5 20.4 6.5 12 12 3.6 6.5 Z" fill="#6ee79a" fillOpacity="0.48" />
          <path d="M12 12 20.4 17.5 12 22.5 Z" fill="#125929" fillOpacity="0.55" />
          <path
            d="M12 6.4 C15.2 8.5 16 12 12 17.2 C8 12 8.8 8.5 12 6.4 Z"
            fill="#d4fce2"
            fillOpacity="0.9"
          />
        </svg>
      )
    case 'Ruby':
      // Chama rubi vibrante com brasa central
      return (
        <svg {...common}>
          <path
            d="M12.6 1.5 C16.4 5.5 20.2 9.4 20.2 14.3 C20.2 19 16.5 22.4 12 22.4 C7.5 22.4 3.8 19 3.8 14.3 C3.8 11.4 5.2 8.8 7.2 6.7 C7.1 8.8 8.2 9.9 9.2 10.3 C8.8 6.8 10.2 3.8 12.6 1.5 Z"
            fill="#dc143c"
            stroke="#4d0413"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 10.2 C14.5 12.5 15.6 14.5 15.6 16.5 C15.6 18.7 14 20.2 12 20.2 C10 20.2 8.4 18.7 8.4 16.5 C8.4 14.8 9.6 12.7 12.2 10.2 Z"
            fill="#ff9eb0"
          />
        </svg>
      )
    case 'Sapphire':
      // Gota de safira lapidada com brilho cristalino
      return (
        <svg {...common}>
          <path
            d="M12 1.6 C12 1.6 19.6 10.2 19.6 14.8 C19.6 19.2 16.2 22.4 12 22.4 C7.8 22.4 4.4 19.2 4.4 14.8 C4.4 10.2 12 1.6 12 1.6 Z"
            fill="#0a95db"
            stroke="#043352"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M12 1.6 C12 1.6 19.6 10.2 19.6 14.8 C19.6 19.2 16.2 22.4 12 22.4 Z" fill="#055e94" fillOpacity="0.45" />
          <path d="M12 9.4 15.2 14.8 12 19.2 8.8 14.8 Z" fill="#c2ecff" />
        </svg>
      )
    case 'Steel':
      // Escudo metálico forjado com vinco central
      return (
        <svg {...common}>
          <path
            d="M12 1.8 20.6 5.2 V12.1 C20.6 17.3 16.9 20.8 12 22.4 C7.1 20.8 3.4 17.3 3.4 12.1 V5.2 Z"
            fill="#a4b1c2"
            stroke="#1e293b"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M12 2.4 20 5.6 V12.1 C20 16.8 16.6 20.1 12 21.7 Z" fill="#64748b" fillOpacity="0.6" />
          <path d="M12 5.4 16.8 7.4 V11.9 C16.8 15 14.7 17.3 12 18.4 C9.3 17.3 7.2 15 7.2 11.9 V7.4 Z" fill="#e2e8f0" fillOpacity="0.55" />
          <line x1="12" y1="3" x2="12" y2="21.4" stroke="#1e293b" strokeOpacity="0.45" strokeWidth="1" />
        </svg>
      )
  }
}

const INK_NAME_TO_ID: Record<string, InkId> = {
  Âmbar: 'Amber',
  Ametista: 'Amethyst',
  Esmeralda: 'Emerald',
  Rubi: 'Ruby',
  Safira: 'Sapphire',
  Aço: 'Steel',
}
const INK_NAME_RE = /(?<![\p{L}\p{N}_])(Âmbar|Ametista|Esmeralda|Rubi|Safira|Aço)(?![\p{L}\p{N}_])/gu

/** Renderiza texto inserindo automaticamente o ícone colorido ao lado de cada nome de tinta */
export function InkInlineText({ text, iconSize = '1.05em' }: { text: string; iconSize?: number | string }) {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(INK_NAME_RE)) {
    const idx = m.index ?? 0
    const word = m[1]
    const inkId = INK_NAME_TO_ID[word]
    if (!inkId) continue
    if (idx > last) out.push(<Fragment key={`t-${idx}`}>{text.slice(last, idx)}</Fragment>)
    out.push(
      <span key={`i-${idx}`} className="whitespace-nowrap">
        <InkColorIcon ink={inkId} size={iconSize} className="mr-[0.26em]" />
        {word}
      </span>,
    )
    last = idx + word.length
  }
  if (last < text.length) out.push(<Fragment key="end">{text.slice(last)}</Fragment>)
  return <>{out}</>
}

/** Custo: hexágono com o número; anel tracejado se a carta for tintável */
export function CostBadge({ cost, inkable = true, size = 40 }: { cost: number | string; inkable?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={`Custo ${cost}${inkable ? ', tintável' : ''}`} className="shrink-0">
      {inkable && <circle cx="24" cy="24" r="22" fill="none" stroke="var(--color-gold)" strokeWidth="1.5" strokeDasharray="3 3" />}
      <path d="M24 7 38.7 15.5v17L24 41 9.3 32.5v-17z" fill="var(--color-night-3)" stroke="var(--color-gold)" strokeWidth="2" />
      <text x="24" y="30.5" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--color-gold-2)" fontFamily="Cinzel, Literata, Georgia, serif">
        {cost}
      </text>
    </svg>
  )
}

/** Símbolos do jogo, sempre na cor do texto */
export function GameIcon({ k, size, className }: { k: string; size?: number | string; className?: string }) {
  const style = { verticalAlign: '-0.14em', display: 'inline-block' }
  switch (k) {
    case 'S':
      return <StrengthIcon size={size} style={style} className={className} />
    case 'W':
      return <WillpowerIcon size={size} style={style} className={className} />
    case 'L':
      return <LoreIcon size={size} style={style} className={className} />
    case 'I':
    case 'IW':
      return <InkIcon size={size} style={style} className={className} />
    case 'E':
      return <ExertIcon size={size} style={style} className={className} />
    default:
      return <span>{k}</span>
  }
}
