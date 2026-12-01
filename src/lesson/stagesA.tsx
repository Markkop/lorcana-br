import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { fc } from '../lib/cards'
import { HoloCard } from '../components/CardView'
import { INKS, type InkId } from '../data/inks'
import { CardBack, Confetti, LoreGauge, Pill, Zone, useToast } from './kit'
import { CostBadge, GameIcon } from '../components/Icons'

/* ============ 1. Introdução ============ */
export function IntroStage() {
  const keys = ['stitch-newdog', 'moana', 'mickey-friend']
  const [shown, setShown] = useState<boolean[]>([false, false, false])
  const colors = ['#f4b223', '#0a8fd0', '#9a4fa8']
  const all = shown.every(Boolean)
  return (
    <div className="panel relative overflow-hidden p-6 sm:p-10">
      <div className="grid grid-cols-3 gap-3 sm:gap-6">
        {keys.map((k, i) => (
          <button
            key={k}
            onClick={() => setShown((s) => s.map((v, j) => (j === i ? true : v)))}
            className="group relative"
            aria-label="Revelar glimmer"
          >
            <div className="relative">
              <motion.div
                initial={false}
                animate={{ clipPath: shown[i] ? 'circle(150% at 50% 50%)' : 'circle(0% at 50% 50%)' }}
                transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <HoloCard card={fc(k)} onClick={null} eager />
              </motion.div>
              <AnimatePresence>
                {!shown[i] && (
                  <motion.div exit={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.6 }} className="absolute inset-0 grid place-items-center">
                    <motion.div
                      animate={{ scale: [1, 1.08, 1], rotate: [0, 6, 0] }}
                      transition={{ repeat: Infinity, duration: 2.4, delay: i * 0.3 }}
                      className="h-3/5 w-4/5 rounded-[45%_55%_60%_40%/50%_40%_60%_50%] opacity-90 blur-[1px]"
                      style={{ background: `radial-gradient(circle at 35% 35%, #fff9, ${colors[i]} 45%, #0008)`, boxShadow: `0 0 50px ${colors[i]}` }}
                    />
                    <span className="absolute bottom-4 rounded-full bg-night-950/70 px-3 py-1 text-xs font-bold text-gold-100 opacity-80 group-hover:opacity-100">
                      toque ✦
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </button>
        ))}
      </div>
      <motion.p animate={{ opacity: all ? 1 : 0.5 }} className="mt-6 text-center font-display text-xl text-gold-100">
        {all ? '✨ Você trouxe 3 glimmers à vida!' : 'Toque nas manchas de tinta para dar vida aos glimmers'}
      </motion.p>
    </div>
  )
}

/* ============ 2. Objetivo ============ */
export function GoalStage() {
  const cast = ['mickey-friend', 'aurora-regal', 'moana']
  const [ex, setEx] = useState<boolean[]>([false, false, false])
  const [lore, setLore] = useState(0)
  const [turn, setTurn] = useState(1)
  const [toast, say] = useToast()
  const win = lore >= 20

  const quest = (i: number) => {
    if (win) return
    if (ex[i]) return say('Já está exaurido. Espere o próximo turno!', 'bad')
    const l = fc(cast[i]).lore ?? 0
    setEx((e) => e.map((v, j) => (j === i ? true : v)))
    setLore((x) => Math.min(20, x + l))
    say(`+${l} de lore!`, 'ok')
  }
  const reset = () => {
    setEx([false, false, false])
    setLore(0)
    setTurn(1)
  }

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      {toast}
      <Confetti on={win} />
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <div className="flex flex-col items-center gap-2">
          <LoreGauge value={lore} />
          <span className="text-sm font-bold text-white/50">Turno {turn}</span>
        </div>
        <div className="grid flex-1 grid-cols-3 gap-3 sm:gap-5">
          {cast.map((k, i) => (
            <div key={k} className="flex flex-col items-center gap-2">
              <div className="w-full">
                <HoloCard card={fc(k)} exerted={ex[i]} onClick={() => quest(i)} />
              </div>
              <Pill>
                <GameIcon k="L" /> {fc(k).lore} lore
              </Pill>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {win ? (
          <>
            <span className="font-display text-2xl font-bold text-gold-gradient">🏆 Vitória em {turn} turnos!</span>
            <button className="btn-ghost" onClick={reset}>
              Jogar de novo
            </button>
          </>
        ) : (
          <button
            className="btn-ghost"
            onClick={() => {
              setEx([false, false, false])
              setTurn((t) => t + 1)
            }}
          >
            ⟳ Próximo turno (preparar tudo)
          </button>
        )}
      </div>
    </div>
  )
}

/* ============ 3. Deck ============ */
export function DeckStage() {
  const [sel, setSel] = useState<InkId[]>(['Amber'])
  const [copies, setCopies] = useState(1)
  const [shake, setShake] = useState<string | null>(null)
  const [toast, say] = useToast()
  const bump = (id: string) => {
    setShake(id)
    setTimeout(() => setShake(null), 500)
  }
  const pick = (id: InkId) => {
    if (sel.includes(id)) return setSel(sel.filter((x) => x !== id))
    if (sel.length >= 2) {
      bump(id)
      return say('Máximo de 2 tintas por deck!', 'bad')
    }
    setSel([...sel, id])
  }
  const add = () => {
    if (copies >= 4) {
      bump('copy')
      return say('Máximo de 4 cópias da mesma carta!', 'bad')
    }
    setCopies(copies + 1)
  }
  const inks = sel.map((s) => INKS.find((i) => i.id === s)!)
  const grad = inks.length === 2 ? `linear-gradient(135deg, ${inks[0].color}, ${inks[1].color})` : inks[0] ? inks[0].color : '#333'

  return (
    <div className="panel relative grid gap-6 overflow-hidden p-5 sm:p-8 md:grid-cols-2">
      {toast}
      <div>
        <h3 className="font-display text-lg font-bold text-gold-100">1. Escolha até 2 tintas</h3>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {INKS.map((ink) => {
            const on = sel.includes(ink.id)
            return (
              <button
                key={ink.id}
                onClick={() => pick(ink.id)}
                className={`flex flex-col items-center gap-1 rounded-2xl border p-3 transition ${on ? 'border-white/60 bg-white/10' : 'border-white/10 hover:border-white/30'} ${shake === ink.id ? 'shake' : ''}`}
              >
                <span
                  className="h-10 w-10 rounded-full transition"
                  style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${ink.color} 45%, #000a)`, boxShadow: on ? `0 0 24px ${ink.glow}` : 'none', opacity: on ? 1 : 0.6 }}
                />
                <span className="text-sm font-bold">{ink.pt}</span>
              </button>
            )
          })}
        </div>
        <div className="mt-6 flex items-center gap-4">
          <div className="relative h-28 w-20">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="absolute inset-0 rounded-lg border border-white/20" style={{ background: grad, transform: `translate(${i * 3}px, ${-i * 3}px)`, opacity: 0.5 + i * 0.1 }} />
            ))}
            <div className="absolute inset-0 grid translate-x-3 -translate-y-3 place-items-center font-display text-3xl font-bold text-white drop-shadow-lg">60</div>
          </div>
          <div>
            <p className="font-display text-xl font-bold">{inks.length ? `Deck ${inks.map((i) => i.pt).join(' / ')}` : 'Escolha uma tinta'}</p>
            <p className="text-sm text-white/60">Mínimo de 60 cartas. Sem máximo — mas 60 é o ideal.</p>
          </div>
        </div>
      </div>
      <div>
        <h3 className="font-display text-lg font-bold text-gold-100">2. Até 4 cópias de cada carta</h3>
        <div className={`relative mt-4 h-56 ${shake === 'copy' ? 'shake' : ''}`}>
          {Array.from({ length: copies }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: -30, rotate: -10 }}
              animate={{ opacity: 1, y: 0, rotate: (i - 1.5) * 6 }}
              className="absolute top-0 w-32"
              style={{ left: `calc(50% - 64px + ${(i - (copies - 1) / 2) * 44}px)`, zIndex: i }}
            >
              <HoloCard card={fc('stitch-newdog')} onClick={null} tilt={false} />
            </motion.div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-3">
          <button className="btn-ghost" onClick={() => setCopies(Math.max(1, copies - 1))}>
            −
          </button>
          <span className="font-display text-2xl font-bold">{copies}/4</span>
          <button className="btn-gold" onClick={add}>
            + cópia
          </button>
        </div>
      </div>
    </div>
  )
}

/* ============ 4. As 6 tintas ============ */
export function InksStage() {
  const [cur, setCur] = useState(0)
  const ink = INKS[cur]
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      <motion.div
        key={ink.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(600px 300px at 80% 0%, ${ink.glow}, transparent 70%)` }}
      />
      <div className="relative flex flex-wrap justify-center gap-2">
        {INKS.map((x, i) => (
          <button
            key={x.id}
            onClick={() => setCur(i)}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold transition ${i === cur ? 'border-white/70 bg-white/15' : 'border-white/10 text-white/60 hover:text-white'}`}
          >
            <span className="h-3 w-3 rounded-full" style={{ background: x.color, boxShadow: `0 0 10px ${x.color}` }} />
            {x.pt}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={ink.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="relative mt-6">
          <div className="text-center">
            <h3 className="font-display text-4xl font-bold" style={{ color: ink.color, textShadow: `0 0 30px ${ink.glow}` }}>
              {ink.pt}
            </h3>
            <p className="text-sm uppercase tracking-widest text-white/50">“{ink.nick}” · {ink.motto}</p>
            <p className="mt-2 text-white/80">{ink.vibe}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {ink.traits.map((t) => (
                <span key={t} className="chip" style={{ borderColor: ink.color + '88' }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="mx-auto mt-6 grid max-w-2xl grid-cols-4 gap-2 sm:gap-4">
            {ink.cards.map((k) => (
              <HoloCard key={k} card={fc(k)} />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      <p className="relative mt-5 text-center text-sm text-white/50">
        Toque numa carta para ler a tradução ·{' '}
        <Link to="/tintas" className="font-bold text-gold-300 underline">
          ver as 6 tintas em detalhe
        </Link>
      </p>
    </div>
  )
}

/* ============ 5. Anatomia ============ */
const SPOTS = [
  { x: 7, y: 7, t: 'Custo', d: 'Quanto de tinta você paga para jogar a carta.' },
  { x: 14, y: 3, t: 'Anel de tinta', d: 'O anel dourado em volta do custo indica que a carta é tintável: pode ir para o tinteiro.' },
  { x: 25, y: 53, t: 'Nome e versão', d: 'Um personagem pode ter várias versões. Shift usa o nome!' },
  { x: 67, y: 57.5, t: 'Força {S}', d: 'O dano que ele causa ao desafiar ou ser desafiado.' },
  { x: 89, y: 57.5, t: 'Vontade {W}', d: 'Quanto dano aguenta. Dano ≥ vontade = banido.' },
  { x: 4.5, y: 65, t: 'Símbolo da tinta', d: 'A cor da carta: aqui, Âmbar.' },
  { x: 76, y: 65, t: 'Classificações', d: 'Storyborn, Herói, Alienígena… Algumas habilidades citam esses tipos.' },
  { x: 3.5, y: 73, t: 'Habilidade', d: 'Em MAIÚSCULAS o nome; depois, o efeito.' },
  { x: 3.5, y: 84, t: 'Texto de ambientação', d: 'Só história — não tem efeito no jogo.' },
  { x: 95, y: 77, t: 'Lore {L}', d: 'Quanto de lore você ganha quando ele sai em missão.' },
  { x: 50, y: 96, t: 'Raridade', d: 'Comum, Incomum, Rara, Super Rara, Lendária, Épica, Encantada, Icônica.' },
  { x: 25, y: 97, t: 'Coleção e número', d: '21/204, idioma e número da coleção.' },
]

export function AnatomyStage() {
  const [cur, setCur] = useState<number | null>(0)
  const [tr, setTr] = useState(false)
  const c = fc('stitch-surfer')
  const s = cur != null ? SPOTS[cur] : null
  return (
    <div className="panel grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,360px)_1fr]">
      <div className="relative mx-auto w-full max-w-[360px]">
        <HoloCard card={c} translate={tr} onClick={null} tilt={false} eager />
        {!tr &&
          SPOTS.map((p, i) => (
            <button
              key={i}
              onClick={() => setCur(i)}
              className={`absolute z-10 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-xs font-extrabold transition ${
                cur === i ? 'scale-125 border-white bg-gold-300 text-night-950 shadow-[0_0_20px_#f3d98b]' : 'border-gold-200 bg-night-900/85 text-gold-100 hover:scale-110'
              }`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-label={p.t}
            >
              {i + 1}
              {cur !== i && <span className="absolute inset-0 animate-ping rounded-full border border-gold-200/60" />}
            </button>
          ))}
      </div>
      <div className="flex flex-col">
        <AnimatePresence mode="wait">
          {s && !tr && (
            <motion.div key={cur} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl border border-gold-300/40 bg-night-900/70 p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-300">#{(cur ?? 0) + 1}</p>
              <h3 className="mt-1 font-display text-2xl font-bold">
                <IconsInline text={s.t} />
              </h3>
              <p className="mt-2 text-white/80">{s.d}</p>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SPOTS.map((p, i) => (
            <button
              key={i}
              onClick={() => {
                setTr(false)
                setCur(i)
              }}
              className={`rounded-xl border px-3 py-2 text-left text-sm font-bold transition ${cur === i && !tr ? 'border-gold-300/70 bg-gold-300/10 text-gold-100' : 'border-white/10 text-white/60 hover:text-white'}`}
            >
              <span className="mr-1 text-gold-300">{i + 1}.</span> <IconsInline text={p.t} />
            </button>
          ))}
        </div>
        <button className="btn-gold mt-5 self-start" onClick={() => setTr((v) => !v)}>
          {tr ? 'Ver original' : 'Traduzir a carta'}
        </button>
      </div>
    </div>
  )
}

function IconsInline({ text }: { text: string }) {
  const parts = text.split(/(\{[A-Z]\})/g)
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\{([A-Z])\}$/)
        return m ? <GameIcon key={i} k={m[1]} /> : <span key={i}>{p}</span>
      })}
    </>
  )
}

/* ============ 6. Tinteiro ============ */
interface InkCard {
  key: string
  ex: boolean
  id: number
}
export function InkwellStage() {
  const start = ['stitch-newdog', 'lilo-wish', 'pumbaa', 'be-prepared', 'mickey-friend', 'aurora-regal']
  const [hand, setHand] = useState(start.map((k, i) => ({ key: k, id: i })))
  const [well, setWell] = useState<InkCard[]>([])
  const [board, setBoard] = useState<string[]>([])
  const [inked, setInked] = useState(false)
  const [turn, setTurn] = useState(1)
  const [shake, setShake] = useState<number | null>(null)
  const [toast, say] = useToast()
  const ready = well.filter((w) => !w.ex).length

  const toInk = (id: number) => {
    const c = hand.find((h) => h.id === id)!
    if (!fc(c.key).inkwell) {
      setShake(id)
      setTimeout(() => setShake(null), 500)
      return say('Sem o anel dourado — não pode virar tinta!', 'bad')
    }
    if (inked) return say('Só 1 carta no tinteiro por turno.', 'bad')
    setHand(hand.filter((h) => h.id !== id))
    setWell([...well, { key: c.key, ex: false, id }])
    setInked(true)
    say('Nova tinta no tinteiro! ◈', 'ok')
  }
  const play = (id: number) => {
    const c = hand.find((h) => h.id === id)!
    const cost = fc(c.key).cost
    if (cost > ready) {
      setShake(id)
      setTimeout(() => setShake(null), 500)
      return say(`Precisa de ${cost} tinta(s) prontas — você tem ${ready}.`, 'bad')
    }
    let n = cost
    setWell(well.map((w) => (!w.ex && n > 0 ? (n--, { ...w, ex: true }) : w)))
    setHand(hand.filter((h) => h.id !== id))
    setBoard([...board, c.key])
    say(`Pagou ${cost} — personagem em jogo!`, 'ok')
  }
  const next = () => {
    setWell(well.map((w) => ({ ...w, ex: false })))
    setInked(false)
    setTurn(turn + 1)
  }

  return (
    <div className="panel relative space-y-4 overflow-hidden p-4 sm:p-6">
      {toast}
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <Zone label="Em jogo" className="min-h-[150px]">
          <div className="flex flex-wrap gap-2">
            {board.length === 0 && <p className="py-8 text-sm text-white/40">Nada em jogo ainda.</p>}
            {board.map((k, i) => (
              <motion.div key={k + i} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-20 sm:w-24">
                <HoloCard card={fc(k)} />
              </motion.div>
            ))}
          </div>
        </Zone>
        <div className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-gold-300/25 bg-night-900/60 px-6 py-3">
          <span className="text-xs font-bold uppercase tracking-widest text-white/50">Turno {turn}</span>
          <span className="font-display text-4xl font-bold text-gold-100">
            {ready}
            <span className="text-xl text-white/40">/{well.length}</span>
          </span>
          <span className="text-xs text-white/60">tintas prontas</span>
          <button className="btn-ghost mt-2 !px-3 !py-1.5 text-sm" onClick={next}>
            ⟳ Próximo turno
          </button>
        </div>
      </div>
      <Zone label={`Tinteiro ${inked ? '· já usou este turno' : '· 1 por turno'}`} tone="neutral" className="min-h-[110px]">
        <div className="flex flex-wrap gap-3 py-1">
          {well.length === 0 && <p className="py-6 text-sm text-white/40">Vazio. Coloque uma carta tintável aqui.</p>}
          {well.map((w) => (
            <motion.div key={w.id} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-12 sm:w-14">
              <CardBack exerted={w.ex} small />
            </motion.div>
          ))}
        </div>
      </Zone>
      <Zone label="Sua mão">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <AnimatePresence>
            {hand.map((h) => {
              const c = fc(h.key)
              return (
                <motion.div key={h.id} layout exit={{ y: 60, opacity: 0 }} className={`flex flex-col gap-1.5 ${shake === h.id ? 'shake' : ''}`}>
                  <HoloCard card={c} />
                  <div className="flex gap-1">
                    <button onClick={() => toInk(h.id)} className="flex-1 rounded-lg border border-gold-300/40 bg-night-800 py-1 text-[11px] font-bold text-gold-100 hover:bg-night-700">
                      ◈ Tinta
                    </button>
                    <button onClick={() => play(h.id)} className="flex flex-1 items-center justify-center gap-0.5 rounded-lg bg-gold-300 py-1 text-[11px] font-extrabold text-night-950 hover:bg-gold-200">
                      Jogar {c.cost}
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </Zone>
    </div>
  )
}

/* ============ 7. Preparação + mulligan ============ */
const POOL = ['stitch-newdog', 'lilo-wish', 'pumbaa', 'mickey-friend', 'aurora-regal', 'moana', 'ariel-singer', 'simba-cub', 'hercules', 'robin-hood', 'heihei', 'cinderella', 'goofy-musketeer', 'be-prepared', 'hakuna-matata', 'dinglehopper', 'rapunzel-healing', 'elsa-winter', 'maleficent-dragon', 'genie-job']
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)

export function SetupStage() {
  const [dice, setDice] = useState<[number, number] | null>(null)
  const [rolling, setRolling] = useState(false)
  const [deck, setDeck] = useState<string[]>(() => shuffle(POOL))
  const [hand, setHand] = useState<{ k: string; id: number }[]>([])
  const [sel, setSel] = useState<number[]>([])
  const [done, setDone] = useState(false)
  const [uid, setUid] = useState(100)

  const roll = () => {
    setRolling(true)
    let n = 0
    const h = setInterval(() => {
      setDice([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)])
      if (++n > 10) {
        clearInterval(h)
        let a = 1 + Math.floor(Math.random() * 6)
        let b = 1 + Math.floor(Math.random() * 6)
        while (a === b) b = 1 + Math.floor(Math.random() * 6)
        setDice([a, b])
        setRolling(false)
      }
    }, 70)
  }
  const draw7 = () => {
    setHand(deck.slice(0, 7).map((k, i) => ({ k, id: i })))
    setDeck(deck.slice(7))
    setSel([])
    setDone(false)
  }
  const mulligan = () => {
    const keep = hand.filter((h) => !sel.includes(h.id))
    const back = hand.filter((h) => sel.includes(h.id)).map((h) => h.k)
    const fresh = deck.slice(0, back.length).map((k, i) => ({ k, id: uid + i }))
    setUid(uid + back.length)
    setDeck([...deck.slice(back.length), ...back])
    setHand([...keep, ...fresh])
    setSel([])
    setDone(true)
  }
  const restart = () => {
    setDice(null)
    setDeck(shuffle(POOL))
    setHand([])
    setSel([])
    setDone(false)
  }

  const step = !dice || rolling ? 1 : hand.length === 0 ? 2 : done ? 4 : 3
  const youStart = dice && dice[0] > dice[1]

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      <div className="mb-5 flex flex-wrap gap-2">
        {['Quem começa?', 'Compre 7', 'Mulligan', 'Pronto!'].map((t, i) => (
          <span key={t} className={`chip ${step === i + 1 ? '!bg-gold-300 !text-night-950' : step > i + 1 ? 'opacity-70' : 'opacity-40'}`}>
            {i + 1}. {t}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-8">
        {(['Você', 'Oponente'] as const).map((who, i) => (
          <div key={who} className="flex flex-col items-center gap-2">
            <motion.div
              animate={rolling ? { rotate: [0, 90, 180, 270, 360] } : { rotate: 0 }}
              transition={{ duration: 0.5, repeat: rolling ? Infinity : 0 }}
              className={`grid h-16 w-16 place-items-center rounded-2xl border-2 font-display text-3xl font-bold ${
                dice && !rolling && dice[i] === Math.max(...dice) ? 'border-gold-200 bg-gold-300 text-night-950 shadow-[0_0_24px_#f3d98b]' : 'border-white/30 bg-night-800 text-white'
              }`}
            >
              {dice ? dice[i] : '?'}
            </motion.div>
            <span className="text-sm font-bold text-white/70">{who}</span>
          </div>
        ))}
        <div className="flex flex-col gap-2">
          <button className="btn-gold" onClick={roll} disabled={rolling}>
            🎲 Rolar dado
          </button>
          <button className="btn-ghost" onClick={draw7} disabled={!dice || rolling || hand.length > 0}>
            Comprar 7 cartas
          </button>
        </div>
      </div>
      {dice && !rolling && (
        <p className="mt-3 text-center text-sm text-white/70">
          {youStart ? 'Você venceu! Você escolhe quem começa — e quem começa não compra no 1º turno.' : 'O oponente venceu e escolhe quem começa.'}
        </p>
      )}

      {hand.length > 0 && (
        <div className="mt-6">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            <AnimatePresence mode="popLayout">
              {hand.map((h, i) => (
                <motion.div
                  key={h.id}
                  layout
                  initial={{ y: -60, opacity: 0, rotate: -8 }}
                  animate={{ y: sel.includes(h.id) ? -14 : 0, opacity: 1, rotate: 0 }}
                  exit={{ y: 80, opacity: 0, scale: 0.7 }}
                  transition={{ delay: i * 0.04 }}
                  className="relative"
                >
                  <HoloCard
                    card={fc(h.k)}
                    onClick={done ? undefined : () => setSel((s) => (s.includes(h.id) ? s.filter((x) => x !== h.id) : [...s, h.id]))}
                    dim={sel.includes(h.id)}
                  />
                  {sel.includes(h.id) && <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-xs font-extrabold text-ruby drop-shadow">↓ fundo</span>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {!done ? (
              <>
                <span className="text-sm text-white/60">Toque nas cartas que quer trocar ({sel.length})</span>
                <button className="btn-gold" onClick={mulligan}>
                  {sel.length ? `Trocar ${sel.length} carta(s)` : 'Manter a mão'}
                </button>
              </>
            ) : (
              <>
                <span className="font-bold text-emerald-300">✔ Mão pronta! As trocadas foram para o fundo e o deck foi embaralhado.</span>
                <button className="btn-ghost" onClick={restart}>
                  Recomeçar
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ============ 8. Estrutura do turno ============ */
const PHASES = [
  { n: 'Preparar', d: 'Desvire todas as suas cartas exauridas.', e: '⟳' },
  { n: 'Começo', d: 'Efeitos de “no início do seu turno” e lore dos seus locais.', e: '✦' },
  { n: 'Comprar', d: 'Compre 1 carta (quem começa pula no 1º turno).', e: '🂠' },
  { n: 'Fase principal', d: 'Faça o que quiser, na ordem que quiser:', e: '★' },
  { n: 'Fim', d: 'Efeitos de “no fim do turno”. Passe a vez.', e: '⏭' },
]
const ACTIONS = ['◈ 1 tinta no tinteiro', '🃏 Jogar cartas', '{L} Sair em missão', '{S} Desafiar', '🎤 Cantar canções', '🏰 Mover para locais', '{E} Usar habilidades']

export function TurnStage() {
  const [p, setP] = useState(-1)
  const exerted = p < 0
  const handN = p >= 2 ? 4 : 3
  const lore = p >= 1 ? 6 : 5
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      <div className="grid gap-2 sm:grid-cols-5">
        {PHASES.map((ph, i) => (
          <button
            key={ph.n}
            onClick={() => setP(i)}
            className={`relative rounded-2xl border p-3 text-left transition ${i === p ? 'border-gold-300 bg-gold-300/15' : i < p ? 'border-gold-300/30 bg-night-800/60' : 'border-white/10 bg-night-900/40'}`}
          >
            <div className="flex items-center gap-2">
              <span className={`grid h-7 w-7 place-items-center rounded-full text-sm ${i <= p ? 'bg-gold-300 text-night-950' : 'bg-white/10'}`}>{i + 1}</span>
              <span className="font-display font-bold">{ph.n}</span>
            </div>
            <p className="mt-1.5 text-xs leading-snug text-white/60">{ph.d}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto]">
        <Zone label="Seu campo" className="min-h-[190px]">
          <div className="flex items-center gap-2 sm:gap-3">
            {['mickey-friend', 'moana'].map((k) => (
              <div key={k} className="w-16 min-[420px]:w-20 sm:w-24">
                <HoloCard card={fc(k)} exerted={exerted} onClick={null} />
              </div>
            ))}
            <div className="relative w-28 min-[420px]:w-36 sm:w-40">
              <HoloCard card={fc('mcduck-manor')} onClick={null} />
              <AnimatePresence>
                {p === 1 && (
                  <motion.span
                    initial={{ y: 0, opacity: 0 }}
                    animate={{ y: -30, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-gold-300 px-2 py-0.5 text-sm font-extrabold text-night-950"
                  >
                    +1 lore
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <div className="ml-auto hidden gap-1 sm:flex">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-10">
                  <CardBack exerted={exerted} small />
                </div>
              ))}
            </div>
          </div>
        </Zone>
        <div className="flex gap-3 sm:flex-col">
          <div className="flex-1 rounded-2xl border border-white/10 bg-night-900/60 px-5 py-3 text-center">
            <div className="font-display text-3xl font-bold text-gold-100">{lore}</div>
            <div className="text-xs font-bold uppercase text-white/50">lore</div>
          </div>
          <div className="flex-1 rounded-2xl border border-white/10 bg-night-900/60 px-5 py-3 text-center">
            <motion.div key={handN} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="font-display text-3xl font-bold text-gold-100">
              {handN}
            </motion.div>
            <div className="text-xs font-bold uppercase text-white/50">na mão</div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {p === 3 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 flex flex-wrap gap-2">
            {ACTIONS.map((a, i) => (
              <motion.span key={a} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="chip !text-sm">
                <IconsInline text={a} />
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 flex justify-center gap-3">
        {p < PHASES.length - 1 ? (
          <button className="btn-gold" onClick={() => setP(p + 1)}>
            {p < 0 ? 'Começar o turno' : `Avançar → ${PHASES[p + 1].n}`}
          </button>
        ) : (
          <button className="btn-ghost" onClick={() => setP(-1)}>
            ⟳ Ver de novo
          </button>
        )}
      </div>
    </div>
  )
}

export { CostBadge }
