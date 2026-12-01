import { useId } from 'react'
import { motion } from 'motion/react'

export type DieSize = 'sm' | 'md' | 'lg'

/** Divide um total de dano em dados reais de 6 faces (ex.: 8 -> [6, 2]) */
export function splitDamageDice(total: number): number[] {
  if (total <= 0) return []
  const out: number[] = []
  let rem = total
  while (rem > 6) {
    out.push(6)
    rem -= 6
  }
  out.push(rem)
  return out
}

const SIZE_PX: Record<DieSize, string> = {
  sm: 'h-[30px] w-[30px] sm:h-[34px] sm:w-[34px]',
  md: 'h-[38px] w-[38px]',
  lg: 'h-[48px] w-[48px] sm:h-[54px] sm:w-[54px]',
}

/**
 * Dado físico 3D de dano no estilo Lorcana (cubo rubi chanfrado com faces laterais,
 * pontos gravados nas laterais e algarismo dourado entalhado no topo).
 */
export function DamageDie({
  value,
  size = 'sm',
  animateRoll = true,
  tilt = 0,
}: {
  value: number
  size?: DieSize
  animateRoll?: boolean
  tilt?: number
}) {
  const uid = useId()
  const topGrad = `die-top-${uid}`
  const leftGrad = `die-left-${uid}`
  const rightGrad = `die-right-${uid}`
  const goldGrad = `die-gold-${uid}`

  return (
    <motion.div
      key={animateRoll ? `v-${value}` : 'static'}
      initial={
        animateRoll
          ? { y: -22, scale: 1.32, rotate: tilt - 34, opacity: 0.65 }
          : { y: 0, scale: 1, rotate: tilt, opacity: 1 }
      }
      animate={
        animateRoll
          ? {
              y: [-22, 2, -3, 0],
              scale: [1.32, 0.95, 1.04, 1],
              rotate: [tilt - 34, tilt + 8, tilt - 2, tilt],
              opacity: [0.65, 1, 1, 1],
            }
          : { y: 0, scale: 1, rotate: tilt, opacity: 1 }
      }
      transition={{ duration: 0.44, times: [0, 0.56, 0.8, 1], ease: [0.22, 0.82, 0.3, 1] }}
      className={`relative shrink-0 select-none ${SIZE_PX[size]}`}
      style={{ filter: 'drop-shadow(0 5px 6px rgb(0 0 0 / 0.88))' }}
    >
      <svg viewBox="0 0 56 56" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={topGrad} x1="16%" y1="6%" x2="84%" y2="94%">
            <stop offset="0%" stopColor="#f05064" />
            <stop offset="46%" stopColor="#ba1d34" />
            <stop offset="100%" stopColor="#770d1e" />
          </linearGradient>
          <linearGradient id={leftGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6c0e1e" />
            <stop offset="100%" stopColor="#34040d" />
          </linearGradient>
          <linearGradient id={rightGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#97182d" />
            <stop offset="100%" stopColor="#4c0915" />
          </linearGradient>
          <linearGradient id={goldGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff6d6" />
            <stop offset="52%" stopColor="#e8c36b" />
            <stop offset="100%" stopColor="#b07c22" />
          </linearGradient>
        </defs>

        {/* Sombra de contato sobre a carta */}
        <ellipse cx="28" cy="49.8" rx="19.5" ry="4.6" fill="rgb(0 0 0 / 0.62)" />

        {/* Face lateral esquerda (espessura 3D) */}
        <path
          d="M7 22.2 L26.5 34.4 Q28 35.3 28 37 L28 47.4 Q28 48.8 26.5 48 L8.8 37 Q7 35.8 7 33.5 Z"
          fill={`url(#${leftGrad})`}
          stroke="#28030a"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Face lateral direita (espessura 3D) */}
        <path
          d="M49 22.2 L29.5 34.4 Q28 35.3 28 37 L28 47.4 Q28 48.8 29.5 48 L47.2 37 Q49 35.8 49 33.5 Z"
          fill={`url(#${rightGrad})`}
          stroke="#28030a"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Aresta frontal chanfrada com brilho sutil */}
        <line x1="28" y1="34.2" x2="28" y2="47.4" stroke="#f0c878" strokeOpacity="0.34" strokeWidth="1" />

        {/* Pips dourados gravados nas faces laterais do dado */}
        <circle cx="13.5" cy="32.4" r="1.55" fill="#2b040a" />
        <circle cx="13.5" cy="32.4" r="1.25" fill="#e2bc62" opacity="0.82" />
        <circle cx="21.2" cy="37.8" r="1.55" fill="#2b040a" />
        <circle cx="21.2" cy="37.8" r="1.25" fill="#e2bc62" opacity="0.82" />

        <circle cx="34.8" cy="38.2" r="1.5" fill="#2b040a" />
        <circle cx="34.8" cy="38.2" r="1.2" fill="#f2d282" opacity="0.88" />
        <circle cx="38.8" cy="35.6" r="1.5" fill="#2b040a" />
        <circle cx="38.8" cy="35.6" r="1.2" fill="#f2d282" opacity="0.88" />
        <circle cx="42.8" cy="33.0" r="1.5" fill="#2b040a" />
        <circle cx="42.8" cy="33.0" r="1.2" fill="#f2d282" opacity="0.88" />

        {/* Face superior chanfrada em perspectiva */}
        <path
          d="M28 5.0 Q29.8 5.0 31.3 5.9 L47.6 16.0 Q49.6 17.2 49.6 19.2 Q49.6 21.1 47.6 22.3 L31.3 32.4 Q29.8 33.3 28 33.3 Q26.2 33.3 24.7 32.4 L8.4 22.3 Q6.4 21.1 6.4 19.2 Q6.4 17.2 8.4 16.0 L24.7 5.9 Q26.2 5.0 28 5.0 Z"
          fill={`url(#${topGrad})`}
          stroke={`url(#${goldGrad})`}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Filete especular interno no topo do dado */}
        <path
          d="M28 8.0 L45.3 19.1 L28 30.2 L10.7 19.1 Z"
          fill="none"
          stroke="#ffd8de"
          strokeOpacity="0.32"
          strokeWidth="0.95"
        />

        {/* Algarismo dourado entalhado na face superior em perspectiva isométrica */}
        <g transform="translate(28 19.8) scale(1 0.74)">
          <text
            x="0"
            y="1.5"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-serif)"
            fontWeight="800"
            fontSize="18.5"
            fill="#28030a"
            opacity="0.78"
          >
            {value}
          </text>
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-serif)"
            fontWeight="800"
            fontSize="18.5"
            fill={`url(#${goldGrad})`}
          >
            {value}
          </text>
        </g>
      </svg>
    </motion.div>
  )
}

/** Conjunto de dados 3D de dano (1 dado até 6; múltiplos d6 para dano maior que 6) */
export function DamageDice({
  value,
  size = 'sm',
  animateRoll = true,
  className = '',
}: {
  value: number
  size?: DieSize
  animateRoll?: boolean
  className?: string
}) {
  const dice = splitDamageDice(value)
  if (dice.length === 0) return null

  return (
    <div
      data-damage-dice={value}
      aria-label={`${value} de dano`}
      title={`${value} de dano`}
      className={`pointer-events-none flex items-center -space-x-2 ${className}`}
    >
      {dice.map((v, i) => (
        <DamageDie
          key={i}
          value={v}
          size={size}
          animateRoll={animateRoll}
          tilt={dice.length > 1 ? (i % 2 === 0 ? -7 : 8) : -4}
        />
      ))}
    </div>
  )
}
