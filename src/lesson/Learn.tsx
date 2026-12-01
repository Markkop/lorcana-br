import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { SLIDES } from './slides'
import { Logo } from '../components/Layout'
import { Arrow } from '../components/Icons'
import { Icons } from '../components/RichText'

export default function Learn() {
  const { step } = useParams()
  const nav = useNavigate()
  const idx = Math.max(0, SLIDES.findIndex((s) => s.id === step))
  const slide = SLIDES[idx]
  const chapters = useMemo(() => [...new Set(SLIDES.map((s) => s.chapter))], [])

  const go = (i: number) => {
    if (i < 0 || i >= SLIDES.length) return
    nav(`/aprender/slides/${SLIDES[i].id}`)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'ArrowRight') go(idx + 1)
      if (e.key === 'ArrowLeft') go(idx - 1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  useEffect(() => {
    window.scrollTo({ top: 0 })
    document.title = `${slide.title} · Aula · Lorcana BR`
  }, [slide])

  const S = slide.Stage

  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="starfield" />
      {/* Barra superior */}
      <header className="sticky top-0 z-40 border-b border-gold-400/15 bg-night-900/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
          <Logo className="hidden sm:flex" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-white/50">
              <span className="truncate">
                <span className="text-gold-300">{slide.chapter}</span> · {idx + 1}/{SLIDES.length}
              </span>
            </div>
            <div className="mt-1.5 flex gap-1">
              {SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => go(i)}
                  title={s.title}
                  aria-label={`Ir para: ${s.title}`}
                  className={`h-1.5 flex-1 rounded-full transition ${i < idx ? 'bg-gold-400/80' : i === idx ? 'bg-gold-200 shadow-[0_0_10px_#f3d98b]' : 'bg-white/10 hover:bg-white/25'}`}
                />
              ))}
            </div>
          </div>
          <Link to="/" className="btn-ghost !px-3 !py-1.5 text-sm">
            Sair
          </Link>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 sm:pb-28 sm:pt-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className={`grid flex-1 items-start gap-5 sm:gap-8 ${slide.wide ? '' : 'lg:grid-cols-[minmax(0,380px)_1fr]'}`}
          >
            <section className={slide.wide ? 'mx-auto max-w-3xl text-center' : 'lg:sticky lg:top-24'}>
              <div className={`flex items-center gap-3 ${slide.wide ? 'justify-center' : ''}`}>
                <span className="text-3xl sm:text-4xl">{slide.emoji}</span>
                <span className="chip">{slide.chapter}</span>
              </div>
              <h1 className="mt-2 font-display text-[1.7rem] font-bold leading-tight sm:mt-3 sm:text-5xl">
                <span className="text-gold-gradient">{slide.title}</span>
              </h1>
              <p className="mt-2 text-base leading-relaxed text-white/80 sm:mt-3 sm:text-lg">
                <Icons text={slide.lead} />
              </p>
              {slide.points && (
                <ul className={`mt-3 space-y-1.5 text-[15px] sm:mt-5 sm:space-y-2.5 sm:text-base ${slide.wide ? 'mx-auto inline-block text-left' : ''}`}>
                  {slide.points.map((p, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.07 }}
                      className="flex gap-3 text-white/80"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold-300" />
                      <span>
                        <Icons text={p} />
                      </span>
                    </motion.li>
                  ))}
                </ul>
              )}
              {slide.try && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-xl sm:mt-6 border border-gold-300/30 bg-gold-300/10 px-3 py-2 text-sm font-bold text-gold-100">
                  👉 {slide.try}
                </p>
              )}
            </section>
            <section className="min-w-0">
              <S />
            </section>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Navegação inferior */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-gold-400/15 bg-night-900/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20">
          <button className="btn-ghost" onClick={() => go(idx - 1)} disabled={idx === 0}>
            <Arrow dir="left" /> <span className="hidden sm:inline">Anterior</span>
          </button>
          <span className="font-display text-sm font-bold text-white/50 md:hidden">
            {idx + 1} / {SLIDES.length}
          </span>
          <div className="hidden min-w-0 flex-1 justify-center gap-2 md:flex">
            {chapters.map((c) => {
              const first = SLIDES.findIndex((s) => s.chapter === c)
              const active = slide.chapter === c
              return (
                <button
                  key={c}
                  onClick={() => go(first)}
                  className={`truncate rounded-full px-3 py-1 text-xs font-bold transition ${active ? 'bg-gold-300/15 text-gold-100 ring-1 ring-gold-300/40' : 'text-white/40 hover:text-white/80'}`}
                >
                  {c}
                </button>
              )
            })}
          </div>
          {idx < SLIDES.length - 1 ? (
            <button className="btn-gold" onClick={() => go(idx + 1)}>
              <span>Próximo</span> <Arrow />
            </button>
          ) : (
            <Link to="/regras" className="btn-gold">
              Regras completas <Arrow />
            </Link>
          )}
        </div>
      </nav>
    </div>
  )
}
