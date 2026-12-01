import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CardImage } from '../components/CardView'
import { fc } from '../lib/cards'

const PAGES: [string, string, string][] = [
  ['/aprender', 'Aprender jogando', 'Uma partida de 5 turnos contra um oponente. Você toca nas cartas; o guia explica cada regra na hora em que ela aparece.'],
  ['/regras', 'Regras', 'O manual inteiro em 14 seções: turno, desafios, canções, locais, formatos.'],
  ['/tintas', 'Tintas', 'O que cada uma das seis cores faz e quais combinam.'],
  ['/palavras-chave', 'Palavras-chave', 'Guarda-costas, Evasivo, Shift e as outras, com uma carta de exemplo.'],
  ['/cartas', 'Cartas', 'Todas as cartas lançadas, com busca e tradução em cima da própria carta.'],
  ['/produtos', 'Produtos', 'Decks iniciais e kits: as 60 cartas de cada um e o que pode sair nos boosters.'],
  ['/glossario', 'Glossário', 'Os termos em inglês das cartas, traduzidos.'],
]

export default function Home() {
  const [pt, setPt] = useState(false)
  useEffect(() => {
    document.title = 'Lorcana BR'
  }, [])
  const demo = fc('stitch-surfer')

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="grid gap-12 pb-16 pt-12 sm:pt-20 md:grid-cols-[minmax(0,1fr)_300px] md:gap-16 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="max-w-2xl">
          <h1 className="text-[2.6rem] font-bold leading-[1.08] sm:text-[3.6rem]">Aprenda Disney Lorcana em português</h1>
          <p className="mt-5 text-xl text-ink-2">
            Regras explicadas sem pressa, uma partida guiada para aprender jogando e as cartas em inglês com a tradução impressa em cima delas.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/aprender" className="btn text-lg">
              Jogar a partida guiada
            </Link>
            <Link to="/regras" className="link text-lg">
              Prefiro ler as regras
            </Link>
          </div>
          <p className="mt-3 text-sm text-ink-3">A partida leva uns 10 minutos e funciona no celular.</p>
        </div>

        <figure className="max-w-[300px] md:max-w-none">
          <CardImage card={{ ...demo, imgSmall: demo.img }} translate={pt} onClick={() => setPt((v) => !v)} eager />
          <figcaption className="mt-3 flex items-baseline justify-between gap-3 text-sm text-ink-2">
            <span>{pt ? 'Tradução sobre a carta.' : 'Carta original, em inglês.'}</span>
            <button onClick={() => setPt((v) => !v)} className="link shrink-0 font-semibold text-ink">
              {pt ? 'Ver em inglês' : 'Traduzir'}
            </button>
          </figcaption>
        </figure>
      </section>

      <section className="border-t border-ink pt-6" aria-labelledby="sumario">
        <h2 id="sumario" className="text-2xl font-bold">
          Neste site
        </h2>
        <ul className="mt-4">
          {PAGES.map(([to, t, d]) => (
            <li key={to} className="border-b border-rule">
              <Link to={to} className="group grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-8">
                <span className="text-lg font-semibold underline decoration-transparent decoration-1 underline-offset-4 transition group-hover:decoration-ink">{t}</span>
                <span className="text-ink-2">{d}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-[13rem_1fr] md:gap-8">
        <h2 className="text-2xl font-bold">O jogo em um parágrafo</h2>
        <p className="max-w-2xl text-lg">
          Dois jogadores usam tinta mágica para trazer personagens da Disney para a mesa. A cada turno você coloca uma carta no tinteiro, paga cartas com essa tinta e
          manda personagens em missão para ganhar lore. Quem chegar a <span className="mark">20 de lore</span> primeiro vence. Personagens que saem em missão ficam
          exauridos, e personagens exauridos podem ser desafiados.
        </p>
      </section>
    </div>
  )
}
