import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'

export const NAV = [
  { to: '/aprender', label: 'Aprender', icon: '🎓' },
  { to: '/regras', label: 'Regras', icon: '📜' },
  { to: '/tintas', label: 'Tintas', icon: '🎨' },
  { to: '/palavras-chave', label: 'Palavras-chave', icon: '✨' },
  { to: '/cartas', label: 'Cartas', icon: '🃏' },
  { to: '/produtos', label: 'Produtos', icon: '📦' },
  { to: '/glossario', label: 'Glossário', icon: '📖' },
]

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`group flex items-center gap-2.5 ${className}`} aria-label="Lorcana BR — início">
      <svg width="34" height="34" viewBox="0 0 64 64" className="drop-shadow-[0_0_10px_rgba(232,196,104,.5)] transition group-hover:rotate-[30deg]">
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3c9" />
            <stop offset="1" stopColor="#b8862e" />
          </linearGradient>
        </defs>
        <path d="M32 3 56 17v30L32 61 8 47V17z" fill="#0d1430" stroke="url(#lg)" strokeWidth="4" />
        <path d="M32 14 44 32 32 50 20 32z" fill="url(#lg)" />
        <path d="M32 22 38 32 32 42 26 32z" fill="#0d1430" />
      </svg>
      <span className="whitespace-nowrap font-display text-xl font-bold tracking-wide">
        <span className="text-gold-gradient">Lorcana</span> <span className="text-white/90">BR</span>
      </span>
    </Link>
  )
}

export function Layout() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
    if (!loc.hash) window.scrollTo({ top: 0 })
  }, [loc.pathname, loc.hash])

  return (
    <div className="relative min-h-screen">
      <div className="starfield" />
      <header className="sticky top-0 z-40 border-b border-gold-400/15 bg-night-900/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `relative rounded-full px-3.5 py-2 text-sm font-bold transition ${isActive ? 'text-gold-200' : 'text-white/70 hover:text-white'}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full border border-gold-400/40 bg-gold-300/10" />}
                    <span className="relative">{n.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <Link to="/aprender" className="btn-gold hidden !py-2 text-sm sm:inline-flex lg:hidden xl:inline-flex">
            Começar aula
          </Link>
          <button
            className="grid h-10 w-10 place-items-center rounded-full border border-gold-400/30 text-gold-100 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={open}
          >
            <span className="text-lg">{open ? '✕' : '☰'}</span>
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-gold-400/15 lg:hidden"
            >
              <div className="grid grid-cols-2 gap-2 p-4">
                {NAV.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl border px-3 py-3 font-bold ${isActive ? 'border-gold-300/60 bg-gold-300/10 text-gold-100' : 'border-white/10 text-white/80'}`
                    }
                  >
                    <span>{n.icon}</span> {n.label}
                  </NavLink>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10">
        <Outlet />
      </main>

      <footer className="relative z-10 mt-24 border-t border-gold-400/15 bg-night-950/60">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-white/50 md:grid-cols-[1fr_auto]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xl">
              Fansite não oficial, feito por fãs para fãs brasileiros. Disney Lorcana é marca da Disney e da Ravensburger. Imagens das cartas © Disney, via{' '}
              <a className="underline hover:text-gold-200" href="https://lorcast.com" target="_blank" rel="noreferrer">
                Lorcast
              </a>
              .
            </p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 md:flex-col">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className="hover:text-gold-200">
                {n.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}

export function PageHeader({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-6 pt-12 sm:pt-16">
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-extrabold uppercase tracking-[0.3em] text-gold-300/80">
        {kicker}
      </motion.p>
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="mt-2 font-display text-4xl font-bold leading-tight sm:text-6xl"
      >
        <span className="text-gold-gradient">{title}</span>
      </motion.h1>
      {sub && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }} className="mt-3 max-w-2xl text-lg text-white/70">
          {sub}
        </motion.p>
      )}
    </div>
  )
}
