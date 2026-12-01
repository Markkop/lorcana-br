import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

export const NAV = [
  { to: '/aprender', label: 'Aprender jogando' },
  { to: '/regras', label: 'Regras' },
  { to: '/tintas', label: 'Tintas' },
  { to: '/palavras-chave', label: 'Palavras-chave' },
  { to: '/cartas', label: 'Cartas' },
  { to: '/produtos', label: 'Produtos' },
  { to: '/glossario', label: 'Glossário' },
]

export function Wordmark() {
  return (
    <Link to="/" className="whitespace-nowrap text-[1.15rem] font-bold tracking-tight" aria-label="Lorcana BR, página inicial">
      Lorcana BR
    </Link>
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

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap py-1 transition-colors ${isActive ? 'font-semibold text-ink underline decoration-2 underline-offset-[6px]' : 'text-ink-2 hover:text-ink'}`

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-rule bg-paper/95 backdrop-blur-[2px]">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-4 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-5 text-[0.94rem] lg:flex" aria-label="Principal">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={navCls}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <button className="ml-auto rounded border border-rule px-3 py-1.5 text-sm lg:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu">
            {open ? 'Fechar' : 'Menu'}
          </button>
        </div>
        {open && (
          <nav id="menu" className="border-t border-rule lg:hidden" aria-label="Principal">
            <ul className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
              {NAV.map((n) => (
                <li key={n.to} className="border-b border-rule last:border-0">
                  <NavLink to={n.to} className={({ isActive }) => `block py-3 text-lg ${isActive ? 'font-semibold' : 'text-ink-2'}`}>
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="mt-28 border-t border-rule">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-[0.92rem] text-ink-2 sm:px-6 md:grid-cols-[1fr_auto]">
          <div className="max-w-xl">
            <p className="font-bold text-ink">Lorcana BR</p>
            <p className="mt-2">
              Fansite não oficial, feito por fãs brasileiros. Disney Lorcana é marca da Disney e da Ravensburger. Imagens das cartas © Disney, via{' '}
              <a className="link" href="https://lorcast.com" target="_blank" rel="noreferrer">
                Lorcast
              </a>
              . Traduções sem revisão podem ter erros.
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
export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-12 sm:px-6 sm:pt-16">
      <h1 className="max-w-3xl text-[2.35rem] font-bold sm:text-[3.3rem]">{title}</h1>
      {sub && <p className="mt-3 max-w-2xl text-lg text-ink-2">{sub}</p>}
      {children}
    </div>
  )
}
