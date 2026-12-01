import type { SVGProps } from 'react'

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

/** Ícone de custo hexagonal (com anel dourado se for tintável) */
export function CostBadge({ cost, inkable = true, size = 44 }: { cost: number | string; inkable?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={`Custo ${cost}${inkable ? ', tintável' : ''}`}>
      <defs>
        <linearGradient id="cb-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2c4" />
          <stop offset="0.5" stopColor="#e2b95a" />
          <stop offset="1" stopColor="#9c6e22" />
        </linearGradient>
      </defs>
      {inkable && <circle cx="24" cy="24" r="22" fill="none" stroke="url(#cb-g)" strokeWidth="3" strokeDasharray="5 3" />}
      <path d="M24 6 39.6 15v18L24 42 8.4 33V15z" fill="#141c3c" stroke="url(#cb-g)" strokeWidth="2.5" />
      <text x="24" y="31" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fbecc0" fontFamily="Cinzel, serif">
        {cost}
      </text>
    </svg>
  )
}

export const ICON_COLORS = {
  S: '#f0a43a',
  W: '#8fb5e8',
  L: '#e8c468',
  I: '#d8ac47',
  E: '#e9e6f5',
}

export function GameIcon({ k, size, className }: { k: string; size?: number | string; className?: string }) {
  const style = { color: ICON_COLORS[k as keyof typeof ICON_COLORS], verticalAlign: '-0.15em', display: 'inline-block' }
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

export function Arrow({ dir = 'right', size = 20 }: { dir?: 'left' | 'right'; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {dir === 'right' ? <path d="M5 12h14M13 6l6 6-6 6" /> : <path d="M19 12H5M11 6l-6 6 6 6" />}
    </svg>
  )
}
