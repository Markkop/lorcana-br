import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  useEffect(() => {
    document.title = 'Página não encontrada · Lorcana BR · Fansite não oficial'
  }, [])
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h1 className="text-[2.35rem] font-bold sm:text-[3.3rem]">Página não encontrada</h1>
      <p className="mt-3 max-w-xl text-lg text-fg-2">O endereço pode ter mudado. As páginas do site estão no menu acima, ou volte para o início.</p>
      <Link to="/" className="btn mt-8">
        Ir para o início
      </Link>
    </div>
  )
}
