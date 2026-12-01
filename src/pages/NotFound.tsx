import { Link } from 'react-router-dom'
import { fc } from '../lib/cards'
import { HoloCard } from '../components/CardView'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center">
      <div className="w-44">
        <HoloCard card={fc('genie-job')} exerted />
      </div>
      <h1 className="mt-10 font-display text-5xl font-bold text-gold-gradient">Puf! Sumiu.</h1>
      <p className="mt-3 text-lg text-white/70">O Gênio mandou esta página de volta para a mão de alguém.</p>
      <Link to="/" className="btn-gold mt-8">
        Voltar ao início
      </Link>
    </div>
  )
}
