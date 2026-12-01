import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Flourish } from '../components/Layout'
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
    document.title = 'Lorcana BR · Fansite não oficial'
  }, [])
  const demo = fc('stitch-surfer')

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="grid items-center gap-14 pb-20 pt-12 sm:pt-20 md:grid-cols-[minmax(0,1fr)_320px] md:gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="max-w-2xl">
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.3, 1] }}
            className="text-[2.5rem] leading-[1.05] sm:text-[3.5rem]"
          >
            Aprenda <i>Disney Lorcana</i> em português
          </motion.h1>
          <Flourish className="mt-6 max-w-sm" />
          <p className="mt-6 text-xl text-fg-2">
            Regras explicadas sem pressa, uma partida guiada para aprender jogando e as cartas em inglês com a tradução impressa em cima delas.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/aprender" className="btn text-lg">
              Jogar a partida guiada
            </Link>
            <Link to="/regras" className="link text-lg">
              Prefiro ler as regras
            </Link>
          </div>
          <p className="mt-3 text-sm text-fg-3">A partida leva uns 10 minutos e funciona no celular.</p>
        </div>

        <figure className="mx-auto w-full max-w-[300px] md:max-w-none">
          <div className="relative px-[18%] sm:px-[14%]">
            {/* duas cartas atrás, abertas em leque como na mão */}
            <motion.div
              initial={{ rotate: 0, x: 0, opacity: 0 }}
              animate={{ rotate: -9, x: '-24%', opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.1, ease: [0.2, 0.7, 0.3, 1] }}
              className="absolute inset-x-[18%] top-[3%] sm:inset-x-[14%] origin-bottom"
            >
              <CardImage card={fc('elsa-winter')} className="brightness-[.8]" />
            </motion.div>
            <motion.div
              initial={{ rotate: 0, x: 0, opacity: 0 }}
              animate={{ rotate: 9, x: '24%', opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.1, ease: [0.2, 0.7, 0.3, 1] }}
              className="absolute inset-x-[18%] top-[3%] sm:inset-x-[14%] origin-bottom"
            >
              <CardImage card={fc('ariel-singer')} className="brightness-[.8]" />
            </motion.div>
            <div className="relative">
              <CardImage card={{ ...demo, imgSmall: demo.img }} translate={pt} onClick={() => setPt((v) => !v)} eager />
            </div>
          </div>
          <figcaption className="mt-5 flex items-baseline justify-between gap-3 px-[18%] sm:px-[14%] text-sm text-fg-2">
            <span>{pt ? 'Tradução sobre a carta.' : 'Carta original, em inglês.'}</span>
            <button onClick={() => setPt((v) => !v)} className="link shrink-0 font-semibold text-gold-2">
              {pt ? 'Ver em inglês' : 'Traduzir'}
            </button>
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="sumario">
        <h2 id="sumario" className="text-[1.75rem]">
          Neste site
        </h2>
        <Flourish className="mt-3" />
        <ul className="mt-2">
          {PAGES.map(([to, t, d]) => (
            <li key={to} className="border-b border-line">
              <Link to={to} className="group grid gap-1 py-5 sm:grid-cols-[14rem_1fr_auto] sm:items-baseline sm:gap-8">
                <span className="font-display text-[1.2rem] font-bold text-gold-2 transition-colors group-hover:text-gold">{t}</span>
                <span className="text-fg-2 transition-colors group-hover:text-fg">{d}</span>
                <span aria-hidden className="hidden text-gold opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-1 group-hover:opacity-100 sm:block">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="plate mt-16 grid gap-6 p-6 sm:p-9 md:grid-cols-[13rem_1fr] md:gap-10">
        <h2 className="text-[1.6rem]">O jogo em um parágrafo</h2>
        <p className="max-w-2xl text-lg">
          Dois jogadores usam tinta mágica para trazer personagens da Disney para a mesa. A cada turno você coloca uma carta no tinteiro, paga cartas com essa tinta e
          manda personagens em missão para ganhar lore. Quem chegar a <span className="mark">20 de lore</span> primeiro vence. Personagens que saem em missão ficam
          exauridos, e personagens exauridos podem ser desafiados.
        </p>
      </section>
    </div>
  )
}
