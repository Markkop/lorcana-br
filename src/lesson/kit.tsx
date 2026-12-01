import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { GameIcon } from '../components/Icons'

/** Verso de carta (estilo Lorcana) */
export function CardBack({ className = '', exerted = false, small = false }: { className?: string; exerted?: boolean; small?: boolean }) {
  return (
    <motion.div
      animate={{ rotate: exerted ? 90 : 0, scale: exerted ? 0.88 : 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      className={`relative overflow-hidden rounded-[8%/6%] border-2 border-[#c9a45a]/70 shadow-lg ${className}`}
      style={{
        aspectRatio: '674 / 940',
        background:
          'radial-gradient(circle at 50% 50%, #7a4b25 0%, #4a2b15 45%, #2a170b 100%), repeating-conic-gradient(from 0deg, #0000 0 10deg, #fff1 10deg 20deg)',
      }}
    >
      <div className="absolute inset-[7%] rounded-[6%] border border-[#e8c468]/40" />
      <svg viewBox="0 0 64 64" className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${small ? 'w-1/2' : 'w-[55%]'} opacity-90`}>
        <path d="M32 4 56 18v28L32 60 8 46V18z" fill="none" stroke="#e8c468" strokeWidth="2.5" />
        <path d="M32 14 44 32 32 50 20 32z" fill="#e8c468" opacity=".85" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="#e8c468" strokeWidth="1" strokeDasharray="2 3" opacity=".6" />
      </svg>
    </motion.div>
  )
}

/** Contador de lore circular */
export function LoreGauge({ value, max = 20, size = 150, label = 'lore' }: { value: number; max?: number; size?: number; label?: string }) {
  const r = 42
  const c = 2 * Math.PI * r
  const pct = Math.min(1, value / max)
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="rgba(10,15,36,.8)" stroke="rgba(232,196,104,.15)" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="url(#lg-gauge)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ type: 'spring', stiffness: 80, damping: 15 }}
        />
        <defs>
          <linearGradient id="lg-gauge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3c9" />
            <stop offset="1" stopColor="#d8ac47" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <motion.div key={value} initial={{ scale: 1.4, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-4xl font-bold text-gold-100">
            {value}
          </motion.div>
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-widest text-gold-300/80">
            <GameIcon k="L" size="1em" /> {label}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Mensagem temporária */
export function useToast(): [ReactNode, (msg: string, kind?: 'ok' | 'bad' | 'info') => void] {
  const [t, setT] = useState<{ msg: string; kind: string; id: number } | null>(null)
  useEffect(() => {
    if (!t) return
    const h = setTimeout(() => setT(null), 2600)
    return () => clearTimeout(h)
  }, [t])
  const node = (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center px-2">
      <AnimatePresence>
        {t && (
          <motion.div
            key={t.id}
            initial={{ y: -12, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -8, opacity: 0 }}
            className={`rounded-full border px-4 py-2 text-sm font-bold shadow-xl backdrop-blur ${
              t.kind === 'bad'
                ? 'border-ruby/60 bg-[#3a0614]/90 text-red-100'
                : t.kind === 'ok'
                  ? 'border-emerald/60 bg-[#06301a]/90 text-emerald-100'
                  : 'border-gold-300/50 bg-night-800/90 text-gold-100'
            }`}
          >
            {t.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
  return [node, (msg, kind = 'info') => setT({ msg, kind, id: Date.now() })]
}

/** Contador de dano sobre a carta */
export function DamageBadge({ n }: { n: number }) {
  if (!n) return null
  return (
    <motion.div
      key={n}
      initial={{ scale: 2, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="absolute -right-2 -top-2 z-20 grid h-9 w-9 place-items-center rounded-full border-2 border-white/80 bg-ruby font-display text-lg font-bold text-white shadow-[0_0_16px_rgba(211,8,47,.8)]"
    >
      {n}
    </motion.div>
  )
}

/** Zona do tabuleiro com rótulo */
export function Zone({ label, children, className = '', tone = 'you' }: { label: string; children: ReactNode; className?: string; tone?: 'you' | 'opp' | 'neutral' }) {
  return (
    <div
      className={`relative rounded-2xl border border-dashed p-3 pt-6 ${
        tone === 'opp' ? 'border-ruby/30 bg-ruby/5' : tone === 'you' ? 'border-sapphire/30 bg-sapphire/5' : 'border-gold-300/25 bg-gold-300/5'
      } ${className}`}
    >
      <span className="absolute left-3 top-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/45">{label}</span>
      {children}
    </div>
  )
}

export function Pill({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full bg-night-950/80 px-2 py-0.5 text-[11px] font-bold text-white ${className}`}>{children}</span>
}

export function Confetti({ on }: { on: boolean }) {
  if (!on) return null
  const colors = ['#f4b223', '#9a4fa8', '#2a9d4a', '#d3082f', '#0a8fd0', '#9aa6b6', '#fff3c9']
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {Array.from({ length: 60 }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute h-2.5 w-1.5 rounded-sm"
          style={{ left: `${(i * 37) % 100}%`, top: -10, background: colors[i % colors.length] }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: 600, rotate: 360 + i * 20, opacity: 0, x: ((i % 7) - 3) * 30 }}
          transition={{ duration: 1.8 + (i % 5) * 0.3, ease: 'easeOut', delay: (i % 10) * 0.04 }}
        />
      ))}
    </div>
  )
}
