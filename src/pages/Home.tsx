import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'motion/react'
import { fc } from '../lib/cards'
import { HoloCard } from '../components/CardView'
import { INKS } from '../data/inks'
import { GameIcon, Arrow } from '../components/Icons'

const FAN = ['elsa-winter', 'mickey-tailor', 'stitch-rockstar', 'maleficent-dragon', 'aurora-guardian']

export default function Home() {
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 600], [0, 120])
  const [demo, setDemo] = useState(false)

  return (
    <div>
      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 overflow-x-clip px-4 pb-20 pt-10 sm:pt-16 lg:grid-cols-[1fr_1fr]">
        <div className="relative z-10">
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="chip">
            ✦ Fansite brasileiro de Disney Lorcana
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="mt-5 font-display text-[2.15rem] font-bold min-[420px]:text-4xl leading-[1.08] sm:text-6xl xl:text-[4.2rem]"
          >
            Desperte o <span className="shimmer-text">Iluminador</span> em você.
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-5 max-w-xl text-lg text-white/75">
            Aprenda a jogar o card game da Disney com uma aula interativa, regras ilustradas e um tradutor de cartas — tudo em português.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/aprender" className="btn-gold text-lg">
              Começar a aula <Arrow />
            </Link>
            <Link to="/regras" className="btn-ghost text-lg">
              Ver as regras
            </Link>
          </motion.div>
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
            {[
              ['20', 'L', 'de lore vence'],
              ['60', '', 'cartas no deck'],
              ['2', 'I', 'tintas por deck'],
            ].map(([n, k, l], i) => (
              <motion.div
                key={l}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="panel px-3 py-3 text-center"
              >
                <div className="flex items-center justify-center gap-1 font-display text-2xl font-bold text-gold-100 min-[420px]:text-3xl">
                  {n} {k && <GameIcon k={k} size="0.7em" />}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/50 min-[420px]:text-xs">{l}</div>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div style={{ y }} className="relative h-[280px] [--half:56px] [--spread:34px] min-[420px]:h-[330px] min-[420px]:[--half:70px] min-[420px]:[--spread:52px] sm:h-[460px] sm:[--half:95px] sm:[--spread:74px]">
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(232,196,104,.25),transparent_60%)] blur-2xl" />
          {FAN.map((k, i) => {
            const off = i - 2
            return (
              <motion.div
                key={k}
                initial={{ opacity: 0, y: 80, rotate: 0 }}
                animate={{ opacity: 1, y: Math.abs(off) * 18, rotate: off * 7.5 }}
                transition={{ delay: 0.2 + i * 0.08, type: 'spring', stiffness: 90, damping: 14 }}
                whileHover={{ y: Math.abs(off) * 18 - 30, scale: 1.06, zIndex: 20 }}
                className="absolute left-1/2 top-6 w-[112px] min-[420px]:w-[140px] sm:w-[190px]"
                style={{ marginLeft: `calc(var(--half) * -1 + ${off} * var(--spread))`, zIndex: 10 - Math.abs(off), transformOrigin: '50% 120%' }}
              >
                <HoloCard card={fc(k)} eager />
              </motion.div>
            )
          })}
        </motion.div>
      </section>

      {/* CAMINHOS */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { to: '/aprender', t: 'Aprenda jogando', d: 'Uma partida guiada de verdade: o guia mostra o que tocar e você joga.', e: '🎓', big: true },
            { to: '/regras', t: 'Regras completas', d: 'Turno, desafios, locais, canções e tudo mais.', e: '📜' },
            { to: '/tintas', t: 'As 6 tintas', d: 'Descubra a personalidade de cada cor.', e: '🎨' },
            { to: '/palavras-chave', t: 'Palavras-chave', d: 'Guarda-costas, Evasivo, Shift… em cartas que viram.', e: '✨' },
            { to: '/cartas', t: 'Cartas + tradutor', d: 'Mais de 3.500 cartas com tradução sobre a carta.', e: '🃏' },
            { to: '/produtos', t: 'O que vem na caixa', d: 'Decks iniciais e kits: cartas garantidas e aleatórias.', e: '📦' },
            { to: '/glossario', t: 'Glossário EN → PT', d: 'Os termos em inglês que você vai ler nas cartas.', e: '📖' },
          ].map((c, i) => (
            <motion.div key={c.to} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className={c.big ? 'md:col-span-2' : ''}>
              <Link
                to={c.to}
                className={`panel group flex h-full flex-col p-6 transition hover:-translate-y-1 hover:border-gold-300/60 ${c.big ? 'bg-[linear-gradient(135deg,rgba(216,172,71,.18),rgba(28,40,82,.8))]' : ''}`}
              >
                <span className="text-4xl">{c.e}</span>
                <h3 className="mt-3 font-display text-2xl font-bold text-gold-100">{c.t}</h3>
                <p className="mt-1 flex-1 text-white/65">{c.d}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-gold-300 transition group-hover:gap-2">
                  Abrir <Arrow size={16} />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TINTAS */}
      <section className="mx-auto mt-24 max-w-7xl px-4">
        <h2 className="text-center font-display text-3xl font-bold sm:text-5xl">
          Seis tintas. <span className="text-gold-gradient">Infinitas histórias.</span>
        </h2>
        <div className="mt-10 grid grid-cols-3 gap-4 sm:grid-cols-6">
          {INKS.map((ink, i) => (
            <motion.div key={ink.id} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
              <Link to={`/tintas#${ink.id}`} className="group flex flex-col items-center gap-2">
                <span
                  className="grid h-20 w-20 place-items-center rounded-full transition group-hover:scale-110 sm:h-24 sm:w-24"
                  style={{
                    background: `radial-gradient(circle at 35% 30%, #fff8, ${ink.color} 40%, #000a 100%)`,
                    boxShadow: `0 0 40px ${ink.glow}`,
                  }}
                >
                  <svg viewBox="0 0 24 24" className="h-9 w-9 text-white/90 drop-shadow">
                    <path fill="currentColor" d="M12 2c3.5 4.6 6 8 6 11.2A6 6 0 0 1 6 13.2C6 10 8.5 6.6 12 2z" />
                  </svg>
                </span>
                <span className="font-display font-bold">{ink.pt}</span>
                <span className="-mt-2 text-xs text-white/50">{ink.motto}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TRADUTOR DEMO */}
      <section className="mx-auto mt-24 max-w-7xl px-4">
        <div className="panel grid items-center gap-10 overflow-hidden p-6 sm:p-10 md:grid-cols-[1fr_320px]">
          <div>
            <span className="chip">Tradutor interativo</span>
            <h2 className="mt-4 font-display text-3xl font-bold sm:text-5xl">
              Cartas em inglês? <span className="text-gold-gradient">Sem problema.</span>
            </h2>
            <p className="mt-4 max-w-xl text-lg text-white/70">
              As cartas de Lorcana no Brasil vêm em inglês. Toque em qualquer carta do site para ver a tradução aparecer em cima dela — com ícones, palavras-chave explicadas e o texto original lado a lado.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn-gold" onClick={() => setDemo((v) => !v)}>
                {demo ? 'Ver original' : 'Traduzir esta carta'}
              </button>
              <Link to="/cartas" className="btn-ghost">
                Explorar todas
              </Link>
            </div>
          </div>
          <div onMouseEnter={() => setDemo(true)} onMouseLeave={() => setDemo(false)}>
            <HoloCard card={fc('ariel-singer')} translate={demo} onClick={() => setDemo((v) => !v)} />
          </div>
        </div>
      </section>
    </div>
  )
}
