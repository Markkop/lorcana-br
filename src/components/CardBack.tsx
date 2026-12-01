import { motion } from 'motion/react'

/** Verso da carta: objeto físico marrom-bronze com moldura dourada como o verso real */
export function CardBack({ className = '', exerted = false }: { className?: string; exerted?: boolean; small?: boolean }) {
  return (
    <motion.div
      animate={{ rotate: exerted ? 90 : 0, scale: exerted ? 0.86 : 1 }}
      transition={{ duration: 0.25, ease: [0.2, 0.7, 0.3, 1] }}
      className={`relative overflow-hidden rounded-[7%/5%] border border-[#4a2e14] shadow-[inset_0_1px_0_rgb(255_232_186/.28),0_2px_4px_rgb(0_0_0/.7)] ${className}`}
      style={{
        aspectRatio: '674 / 940',
        background:
          'radial-gradient(75% 60% at 50% 42%, #86572d 0%, #5e391b 58%, #3c220e 100%)',
      }}
    >
      {/* Moldura interna dupla */}
      <div className="absolute inset-[7%] rounded-[4%] border border-[#dfb976]/60 shadow-[inset_0_0_0_1px_rgb(38_20_8/.5)]" />
      <div className="absolute inset-[11.5%] rounded-[3%] border border-[#dfb976]/25" />
      {/* Emblema central de tinta */}
      <svg viewBox="0 0 64 64" className="absolute left-1/2 top-1/2 w-[54%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_1px_2px_rgb(0_0_0/.6)]" aria-hidden>
        <path d="M32 4 56 18v28L32 60 8 46V18z" fill="rgb(24 14 7 / 0.45)" stroke="#e4c27f" strokeWidth="2.8" />
        <path d="M32 10 51 21v22L32 54 13 43V21z" fill="none" stroke="#e4c27f" strokeOpacity="0.4" strokeWidth="1.2" />
        <path d="M32 18c6 7 9 11 9 15a9 9 0 0 1-18 0c0-4 3-8 9-15z" fill="#edd196" />
      </svg>
    </motion.div>
  )
}
