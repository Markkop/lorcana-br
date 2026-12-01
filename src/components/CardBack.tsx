import { motion } from 'motion/react'

/** Verso da carta: um objeto do jogo, por isso a única peça marrom do site */
export function CardBack({ className = '', exerted = false }: { className?: string; exerted?: boolean; small?: boolean }) {
  return (
    <motion.div
      animate={{ rotate: exerted ? 90 : 0, scale: exerted ? 0.86 : 1 }}
      transition={{ duration: 0.25, ease: [0.2, 0.7, 0.3, 1] }}
      className={`relative overflow-hidden rounded-[8%/6%] border border-[#5a3a1c] bg-[#6b4423] shadow-[0_1px_2px_rgb(29_27_34/.3)] ${className}`}
      style={{ aspectRatio: '674 / 940' }}
    >
      <div className="absolute inset-[8%] rounded-[5%] border border-[#d9b67a]/50" />
      <svg viewBox="0 0 64 64" className="absolute left-1/2 top-1/2 w-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden>
        <path d="M32 6 54 19v26L32 58 10 45V19z" fill="none" stroke="#d9b67a" strokeWidth="3" />
        <path d="M32 18c6 7 9 11 9 15a9 9 0 0 1-18 0c0-4 3-8 9-15z" fill="#d9b67a" />
      </svg>
    </motion.div>
  )
}
