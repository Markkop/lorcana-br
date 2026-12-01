import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'

export const NAV = [
  { to: '/aprender', label: 'Aprender jogando' },
  { to: '/regras', label: 'Regras' },
  { to: '/tintas', label: 'Tintas' },
  { to: '/palavras-chave', label: 'Palavras-chave' },
  { to: '/cartas', label: 'Cartas' },
  { to: '/produtos', label: 'Produtos' },
  { to: '/glossario', label: 'Glossário' },
]

/** Hexágono de tinta com uma gota: o custo de toda carta do jogo */
export function InkMark({ size = 26, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={className}>
      <path d="M32 4 56 18v28L32 60 8 46V18z" fill="var(--color-night-3)" stroke="var(--color-gold)" strokeWidth="3.5" />
      <path d="M32 11 50 21.5v21L32 53 14 42.5v-21z" fill="none" stroke="var(--color-gold)" strokeOpacity=".35" strokeWidth="1.5" />
      <path d="M32 19c6.5 7.5 9.5 11.6 9.5 15.6a9.5 9.5 0 0 1-19 0c0-4 3-8.1 9.5-15.6z" fill="var(--color-gold-2)" />
    </svg>
  )
}

export function Wordmark() {
  return (
    <Link to="/" className="group flex items-center gap-2.5 whitespace-nowrap" aria-label="Lorcana BR, fansite não oficial, página inicial">
      <InkMark className="transition-transform duration-300 group-hover:rotate-[60deg]" />
      <span className="flex flex-col leading-tight">
        <span className="font-display text-[1.1rem] font-bold tracking-[0.06em] text-gold-2">
          Lorcana <span className="text-fg">BR</span>
        </span>
        <span className="text-[13px] text-fg-2">Fansite não oficial</span>
      </span>
    </Link>
  )
}

/** Filete dourado com o hexágono na ponta */
export function Flourish({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 text-gold ${className}`} aria-hidden>
      <svg width="12" height="14" viewBox="0 0 14 16" className="shrink-0">
        <path d="M7 1 13 4.5v7L7 15 1 11.5v-7z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M7 5.2 9.4 8 7 10.8 4.6 8z" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-r from-gold/70 via-gilt to-transparent" />
    </div>
  )
}

export function Layout() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
    if (!loc.hash) {
      window.scrollTo({ top: 0 })
      return
    }
    // A página é carregada sob demanda: tenta achar a seção algumas vezes
    // e repete a rolagem enquanto imagens acima dela ainda mudam a altura.
    const id = decodeURIComponent(loc.hash.slice(1))
    let tries = 0
    let lastTop = -1
    const t = setInterval(() => {
      const el = document.getElementById(id)
      tries++
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY
        if (top !== lastTop) {
          el.scrollIntoView({ behavior: 'auto' })
          lastTop = top
        } else if (tries > 4) clearInterval(t)
      }
      if (tries > 30) clearInterval(t)
    }, 100)
    const stop = () => clearInterval(t)
    window.addEventListener('wheel', stop, { once: true, passive: true })
    window.addEventListener('touchstart', stop, { once: true, passive: true })
    return () => {
      clearInterval(t)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
  }, [loc.pathname, loc.hash])

  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])

  const navCls = ({ isActive }: { isActive: boolean }) => `relative whitespace-nowrap py-1 transition-colors ${isActive ? 'text-gold-2' : 'text-fg-2 hover:text-fg'}`

  return (
    <div className="min-h-screen [--site-nav-height:4rem]">
      <header className="sticky top-0 z-40 border-b border-gilt/70 bg-night/95">
        <div className="mx-auto flex h-(--site-nav-height) max-w-6xl items-center gap-8 px-4 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-5 text-[0.94rem] lg:flex" aria-label="Principal">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={navCls}>
                {({ isActive }) => (
                  <>
                    {n.label}
                    {isActive && (
                      <motion.span layoutId="nav-underline" transition={{ duration: 0.25, ease: [0.2, 0.7, 0.3, 1] }} className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-gold" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <button className="btn-line ml-auto !px-3 !py-1.5 text-sm lg:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu">
            {open ? 'Fechar' : 'Menu'}
          </button>
        </div>
        {open && (
          <nav id="menu" className="border-t border-line lg:hidden" aria-label="Principal">
            <ul className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
              {NAV.map((n) => (
                <li key={n.to} className="border-b border-line last:border-0">
                  <NavLink to={n.to} className={({ isActive }) => `flex items-center gap-3 py-3 text-lg ${isActive ? 'font-semibold text-gold-2' : 'text-fg-2'}`}>
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main>
        <Suspense fallback={<p role="status" className="mx-auto max-w-6xl px-4 py-20 text-fg-3 sm:px-6">Carregando…</p>}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="mt-28 border-t border-gilt/70 bg-night/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-[0.92rem] text-fg-2 sm:px-6 md:grid-cols-[1fr_auto]">
          <div className="max-w-xl">
            <Wordmark />
            <p className="mt-4">
              Este site usa marcas e/ou obras protegidas por direitos autorais associadas a <i>Disney Lorcana TCG</i>, conforme a{' '}
              <a className="link" href="https://cdn.ravensburger.com/lorcana/community-code-en">
                Política do Código da Comunidade da Ravensburger
              </a>
              . É expressamente proibido cobrar pelo uso ou acesso a este conteúdo. A Disney e a Ravensburger não publicam, endossam nem aprovam especificamente este site. Para saber mais, visite o{' '}
              <a className="link" href="https://www.disneylorcana.com/en-US/">
                site oficial de <i>Disney Lorcana TCG</i>
              </a>
              .
            </p>
            <p className="mt-3">
              Imagens das cartas © Disney. Dados e imagens via{' '}
              <a className="link" href="https://lorcast.com" target="_blank" rel="noreferrer">
                Lorcast
              </a>
              . As traduções são feitas pelo fansite.
            </p>
            <p className="mt-3">
              <a className="link" href="https://github.com/Markkop/lorcana-br/issues/new">
                Contato público sobre direitos autorais no GitHub
              </a>
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-1 md:grid-cols-1">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="link">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  )
}

/** Cabeçalho de página: o título diz o que a página é, uma linha explica. */
export function PageHeader({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.2, 0.7, 0.3, 1] }}
        className="max-w-3xl text-[2.2rem] sm:text-[3.1rem]"
      >
        {title}
      </motion.h1>
      <Flourish className="mt-4 max-w-md" />
      {sub && <p className="mt-4 max-w-2xl text-lg text-fg-2">{sub}</p>}
      {children}
    </div>
  )
}
