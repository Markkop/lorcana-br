import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { fc, type CardType } from '../lib/cards'
import { HoloCard } from '../components/CardView'
import { KEYWORDS } from '../data/keywords'
import { CardBack, Confetti, DamageBadge, LoreGauge, Pill, Zone, useToast } from './kit'
import { GameIcon } from '../components/Icons'
import { Icons } from '../components/RichText'

/* ============ Tinta secando ============ */
export function DryingStage() {
  const [played, setPlayed] = useState(false)
  const [dry, setDry] = useState(false)
  const [ex, setEx] = useState(false)
  const [lore, setLore] = useState(0)
  const [toast, say] = useToast()
  const [shake, setShake] = useState(false)
  const c = fc('mickey-friend')

  const quest = () => {
    if (!dry) {
      setShake(true)
      setTimeout(() => setShake(false), 500)
      return say('A tinta ainda está secando! Espere o próximo turno.', 'bad')
    }
    if (ex) return say('Já está exaurido.', 'bad')
    setEx(true)
    setLore(lore + (c.lore ?? 0))
    say(`Missão cumprida! +${c.lore} lore`, 'ok')
  }

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      {toast}
      <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
        <Zone label="Em jogo" className="grid min-h-[300px] place-items-center">
          <AnimatePresence mode="wait">
            {!played ? (
              <motion.button key="p" exit={{ opacity: 0, scale: 0.8 }} className="btn-gold" onClick={() => setPlayed(true)}>
                ✦ Jogar Mickey Mouse (3)
              </motion.button>
            ) : (
              <motion.div
                key="c"
                initial={{ y: 120, opacity: 0, rotate: -10 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                className={`relative w-40 sm:w-48 ${shake ? 'shake' : ''}`}
              >
                <div className={dry ? '' : 'drying'}>
                  <HoloCard card={c} exerted={ex} onClick={quest} />
                </div>
                {!dry && (
                  <motion.div
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ repeat: Infinity, duration: 1.6 }}
                    className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-sapphire/60 bg-night-900 px-3 py-1 text-xs font-bold text-sky-200"
                  >
                    💧 tinta secando…
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Zone>
        <div className="flex flex-col items-center gap-3">
          <LoreGauge value={lore} size={120} />
          <button className="btn-ghost" disabled={!played} onClick={quest}>
            <GameIcon k="L" /> Sair em missão
          </button>
          <button
            className="btn-ghost"
            disabled={!played}
            onClick={() => {
              setDry(true)
              setEx(false)
              say('Novo turno: a tinta secou!', 'info')
            }}
          >
            ⟳ Próximo turno
          </button>
        </div>
      </div>
    </div>
  )
}

/* ============ Desafios ============ */
interface Unit {
  k: string
  dmg: number
  ex: boolean
  out: boolean
}
const startMine = (): Unit[] => ['pumbaa', 'robin-hood', 'gaston'].map((k) => ({ k, dmg: 0, ex: false, out: false }))
const startOpp = (): Unit[] => [
  { k: 'iago', dmg: 0, ex: true, out: false },
  { k: 'aurora-regal', dmg: 0, ex: true, out: false },
  { k: 'mickey-friend', dmg: 0, ex: false, out: false },
]

export function ChallengeStage() {
  const [mine, setMine] = useState(startMine)
  const [opp, setOpp] = useState(startOpp)
  const [att, setAtt] = useState<number | null>(null)
  const [log, setLog] = useState<string[]>([])
  const [shake, setShake] = useState<string | null>(null)
  const [toast, say] = useToast()

  const bad = (id: string, m: string) => {
    setShake(id)
    setTimeout(() => setShake(null), 500)
    say(m, 'bad')
  }

  const pickMine = (i: number) => {
    const u = mine[i]
    if (u.out) return
    if (u.ex) return bad('m' + i, 'Exaurido não pode desafiar.')
    setAtt(att === i ? null : i)
  }
  const pickOpp = (j: number) => {
    const t = opp[j]
    if (t.out) return
    if (att == null) return say('Primeiro escolha um personagem seu.', 'info')
    if (!t.ex) return bad('o' + j, 'Só dá para desafiar personagens EXAURIDOS!')
    const a = mine[att]
    const A = fc(a.k)
    const T = fc(t.k)
    const aDmg = a.dmg + (T.strength ?? 0)
    const tDmg = t.dmg + (A.strength ?? 0)
    const aOut = aDmg >= (A.willpower ?? 0)
    const tOut = tDmg >= (T.willpower ?? 0)
    setMine(mine.map((u, i) => (i === att ? { ...u, ex: true, dmg: aDmg } : u)))
    setOpp(opp.map((u, i) => (i === j ? { ...u, dmg: tDmg } : u)))
    setTimeout(() => {
      if (aOut) setMine((m) => m.map((u, i) => (i === att ? { ...u, out: true } : u)))
      if (tOut) setOpp((o) => o.map((u, i) => (i === j ? { ...u, out: true } : u)))
    }, 700)
    setLog([
      `${A.namePt ?? A.name} (${A.strength}) × ${T.namePt ?? T.name} (${T.strength}) → ${T.namePt ?? T.name} ${tOut ? 'é BANIDO' : `fica com ${tDmg} de dano`}; ${A.namePt ?? A.name} ${aOut ? 'é BANIDO' : `fica com ${aDmg} de dano`}.`,
      ...log,
    ])
    setAtt(null)
  }
  const reset = () => {
    setMine(startMine())
    setOpp(startOpp())
    setLog([])
    setAtt(null)
  }

  const row = (units: Unit[], side: 'm' | 'o', onPick: (i: number) => void) => (
    <div className="grid grid-cols-3 gap-3 sm:gap-6">
      {units.map((u, i) => {
        const c = fc(u.k)
        const selected = side === 'm' && att === i
        const target = side === 'o' && att != null && u.ex && !u.out
        return (
          <div key={u.k} className={`relative flex flex-col items-center gap-1.5 ${shake === side + i ? 'shake' : ''}`}>
            <motion.div animate={{ opacity: u.out ? 0.15 : 1, scale: u.out ? 0.8 : 1, filter: u.out ? 'grayscale(1)' : 'none' }} className="relative w-full max-w-[130px]">
              <div className={`rounded-[6%] transition ${selected ? 'ring-4 ring-gold-200 shadow-[0_0_30px_#f3d98b]' : target ? 'ring-2 ring-ruby/80 ring-offset-2 ring-offset-night-900' : ''}`}>
                <HoloCard card={c} exerted={u.ex} onClick={() => onPick(i)} />
              </div>
              {!u.out && <DamageBadge n={u.dmg} />}
            </motion.div>
            {u.out && (
              <motion.span
                initial={{ scale: 2, opacity: 0, rotate: -20 }}
                animate={{ scale: 1, opacity: 1, rotate: -12 }}
                className="absolute top-1/3 rounded-lg border-2 border-ruby bg-night-950/80 px-2 py-0.5 font-display text-sm font-bold text-red-300 sm:text-base"
              >
                BANIDO
              </motion.span>
            )}
            <Pill>
              <GameIcon k="S" /> {c.strength} <GameIcon k="W" /> {c.willpower}
            </Pill>
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="panel relative space-y-4 overflow-hidden p-4 sm:p-6">
      {toast}
      <Zone label="Oponente" tone="opp">
        {row(opp, 'o', pickOpp)}
      </Zone>
      <div className="text-center text-sm font-bold text-gold-100">
        {att == null ? '1️⃣ Escolha seu atacante' : '2️⃣ Agora escolha um alvo EXAURIDO (deitado)'}
      </div>
      <Zone label="Você" tone="you">
        {row(mine, 'm', pickMine)}
      </Zone>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-h-[48px] flex-1 space-y-1 text-sm">
          {log.slice(0, 2).map((l, i) => (
            <motion.p key={log.length - i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: i ? 0.5 : 1, x: 0 }} className="text-white/85">
              ⚔ {l}
            </motion.p>
          ))}
        </div>
        <button className="btn-ghost !py-1.5 text-sm" onClick={reset}>
          ⟳ Reiniciar
        </button>
      </div>
    </div>
  )
}

/* ============ Tipos de carta ============ */
const TYPES: { t: CardType; pt: string; k: string; pts: string[] }[] = [
  { t: 'Character', pt: 'Personagem', k: 'simba-heir', pts: ['Sai em missão por lore', 'Desafia e é desafiado', 'Precisa “secar” 1 turno'] },
  { t: 'Action', pt: 'Ação', k: 'fire-cannons', pts: ['Efeito imediato', 'Depois vai para o descarte', 'Pode ser jogada sem esperar'] },
  { t: 'Song', pt: 'Canção', k: 'friends-other-side', pts: ['É uma ação', 'Pague o custo… ou cante!', 'Exaura um personagem de custo ≥'] },
  { t: 'Item', pt: 'Item', k: 'dinglehopper', pts: ['Fica em jogo', 'Não pode ser desafiado', 'Usa {E} no mesmo turno'] },
  { t: 'Location', pt: 'Local', k: 'pride-lands', pts: ['Fica em jogo e dá lore no seu turno', 'Personagens se movem para ele', 'Pode ser desafiado a qualquer hora'] },
]

export function TypesStage() {
  const [cur, setCur] = useState(0)
  const [played, setPlayed] = useState(false)
  const t = TYPES[cur]
  const goes = t.t === 'Action' || t.t === 'Song'
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      <div className="flex flex-wrap justify-center gap-2">
        {TYPES.map((x, i) => (
          <button
            key={x.t}
            onClick={() => {
              setCur(i)
              setPlayed(false)
            }}
            className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${i === cur ? 'border-gold-300 bg-gold-300 text-night-950' : 'border-white/15 text-white/70 hover:text-white'}`}
          >
            {x.pt}
          </button>
        ))}
      </div>
      <div className="mt-6 grid items-center gap-6 sm:grid-cols-[1fr_1fr]">
        <div className="relative mx-auto grid h-[340px] w-full max-w-[320px] place-items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={t.t + played}
              initial={{ opacity: 0, y: 30 }}
              animate={played && goes ? { opacity: 0.25, x: 90, y: 60, scale: 0.4, rotate: 15 } : { opacity: 1, y: 0, x: 0, scale: 1 }}
              transition={{ duration: 0.6 }}
              className={t.t === 'Location' ? 'w-full' : 'w-52'}
            >
              <HoloCard card={fc(t.k)} exerted={played && t.t === 'Item'} />
            </motion.div>
          </AnimatePresence>
          {played && goes && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute bottom-2 right-0 w-16">
              <CardBack small />
              <p className="mt-1 text-center text-[10px] font-bold uppercase text-white/50">descarte</p>
            </motion.div>
          )}
        </div>
        <div>
          <h3 className="font-display text-3xl font-bold text-gold-100">{t.pt}</h3>
          <ul className="mt-3 space-y-2">
            {t.pts.map((p) => (
              <li key={p} className="flex gap-2 text-white/85">
                <span className="text-gold-300">✦</span>
                <Icons text={p} />
              </li>
            ))}
          </ul>
          {t.t !== 'Character' && t.t !== 'Location' && (
            <button className="btn-gold mt-5" onClick={() => setPlayed(!played)}>
              {played ? '⟳ De volta' : t.t === 'Item' ? 'Jogar e usar {E}'.replace('{E}', '⟳') : 'Jogar!'}
            </button>
          )}
          {played && (
            <p className="mt-3 text-sm text-white/70">
              {goes ? 'Efeito resolvido → direto para o descarte.' : 'O item fica em jogo e pode ser exaurido já neste turno.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============ Canções ============ */
const SINGERS = [
  { k: 'mickey-friend', dry: true, singer: 0 },
  { k: 'ariel-singer', dry: true, singer: 5 },
  { k: 'stitch-rockstar', dry: true, singer: 0 },
  { k: 'elsa-winter', dry: false, singer: 0 },
]
export function SongStage() {
  const song = fc('let-it-go')
  const [sung, setSung] = useState<number | null>(null)
  const [shake, setShake] = useState<number | null>(null)
  const [toast, say] = useToast()
  const trySing = (i: number) => {
    if (sung != null) return
    const s = SINGERS[i]
    const c = fc(s.k)
    const val = Math.max(c.cost, s.singer)
    if (!s.dry) {
      setShake(i)
      setTimeout(() => setShake(null), 500)
      return say('Recém-jogada: a tinta ainda está secando!', 'bad')
    }
    if (val < song.cost) {
      setShake(i)
      setTimeout(() => setShake(null), 500)
      return say(`Custo ${c.cost} é menor que ${song.cost}. Não consegue cantar.`, 'bad')
    }
    setSung(i)
    say(s.singer ? `Cantor 5! Conta como custo 5 — canção grátis!` : `Custo ${c.cost} ≥ ${song.cost} — canção grátis!`, 'ok')
  }
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      {toast}
      <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr]">
        <div className="relative mx-auto w-44">
          <motion.div animate={sung != null ? { scale: [1, 1.1, 1], rotate: [0, -3, 3, 0] } : {}} transition={{ duration: 0.8 }}>
            <HoloCard card={song} />
          </motion.div>
          <AnimatePresence>
            {sung != null && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-3 left-1/2 -translate-x-1/2 text-3xl">
                🎶
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-2 text-center text-sm font-bold text-gold-100">Canção · custo {song.cost}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white/70">Quem pode cantar “Livre Estou” de graça?</p>
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {SINGERS.map((s, i) => {
              const c = fc(s.k)
              return (
                <div key={s.k} className={`flex flex-col items-center gap-1.5 ${shake === i ? 'shake' : ''}`}>
                  <div className={`relative w-full ${!s.dry ? 'drying' : ''}`}>
                    <HoloCard card={c} exerted={sung === i} onClick={() => trySing(i)} />
                  </div>
                  <Pill>custo {c.cost}</Pill>
                  {s.singer > 0 && <Pill className="!bg-gold-300 !text-night-950">Cantor {s.singer}</Pill>}
                  {!s.dry && <Pill className="!bg-sapphire/80">💧 secando</Pill>}
                </div>
              )
            })}
          </div>
          {sung != null && (
            <button className="btn-ghost mt-4" onClick={() => setSung(null)}>
              ⟳ Tentar outro
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============ Locais ============ */
export function LocationStage() {
  const loc = fc('pride-lands')
  const [ink, setInk] = useState(4)
  const [here, setHere] = useState<string[]>([])
  const [lore, setLore] = useState(0)
  const [toast, say] = useToast()
  const chars = ['simba-heir', 'robin-hood']
  const move = (k: string) => {
    if (here.includes(k)) return
    if (ink < (loc.move ?? 0)) return say('Tinta insuficiente para mover.', 'bad')
    setInk(ink - (loc.move ?? 0))
    setHere([...here, k])
    say(`Pagou ${loc.move} ◈ — +2 de vontade enquanto estiver aqui!`, 'ok')
  }
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      {toast}
      <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
        <Zone label="Seu local" tone="neutral">
          <div className="flex flex-col items-center gap-3">
            <div className="w-full max-w-[340px]">
              <HoloCard card={loc} />
            </div>
            <div className="flex min-h-[110px] gap-3">
              <AnimatePresence>
                {here.map((k) => {
                  const c = fc(k)
                  return (
                    <motion.div key={k} layoutId={'loc-' + k} className="flex w-20 flex-col items-center gap-1">
                      <div className="w-full">
                        <HoloCard card={c} />
                      </div>
                      <Pill className="!bg-emerald/80">
                        <GameIcon k="W" /> {(c.willpower ?? 0) + 2}
                      </Pill>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>
        </Zone>
        <div className="flex flex-col items-center gap-3">
          <LoreGauge value={lore} size={110} />
          <span className="chip">◈ {ink} tintas</span>
          <button
            className="btn-ghost text-sm"
            onClick={() => {
              setLore(lore + (loc.lore ?? 0))
              setInk(4)
              say(`Início do turno: o local deu +${loc.lore} lore!`, 'ok')
            }}
          >
            ⟳ Início do turno
          </button>
        </div>
      </div>
      <Zone label="Seus personagens" className="mt-4">
        <div className="flex gap-4">
          {chars
            .filter((k) => !here.includes(k))
            .map((k) => (
              <motion.div key={k} layoutId={'loc-' + k} className="flex w-24 flex-col items-center gap-2">
                <div className="w-full">
                  <HoloCard card={fc(k)} />
                </div>
                <button className="w-full rounded-lg bg-gold-300 py-1 text-xs font-extrabold text-night-950" onClick={() => move(k)}>
                  Mover ({loc.move} ◈)
                </button>
              </motion.div>
            ))}
          {here.length === chars.length && <p className="py-6 text-sm text-white/50">Todos estão no local. Desafiar o local não causa dano de volta — ele não tem força!</p>}
        </div>
      </Zone>
    </div>
  )
}

/* ============ Palavras-chave (flip) ============ */
export function FlipKeyword({ kw }: { kw: (typeof KEYWORDS)[number] }) {
  const [f, setF] = useState(false)
  return (
    <button onClick={() => setF(!f)} className="group relative w-full [perspective:1000px]" style={{ aspectRatio: '674/940' }} aria-label={`${kw.pt}: virar`}>
      <motion.div animate={{ rotateY: f ? 180 : 0 }} transition={{ duration: 0.6, type: 'spring', stiffness: 120, damping: 16 }} className="absolute inset-0 [transform-style:preserve-3d]">
        <div className="absolute inset-0 [backface-visibility:hidden]">
          <HoloCard card={fc(kw.card)} onClick={null} tilt={false} />
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-night-950/85 px-2.5 py-1 text-xs font-extrabold text-gold-100 shadow-lg">
            {kw.emoji} {kw.pt.replace(/ \(.*\)/, '')}
          </span>
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[5%] border-2 border-gold-300/60 bg-[linear-gradient(160deg,#1c2852,#0a0f24)] p-3 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="text-3xl">{kw.emoji}</span>
          <span className="font-display text-lg font-bold leading-tight text-gold-100">{kw.pt}</span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">{kw.en}</span>
          <span className="text-xs leading-snug text-white/85 sm:text-sm">
            <Icons text={kw.short} />
          </span>
        </div>
      </motion.div>
    </button>
  )
}

export function KeywordsStage() {
  const pick = ['Bodyguard', 'Evasive', 'Ward', 'Rush', 'Challenger', 'Singer', 'Resist', 'Reckless']
  return (
    <div className="panel p-5 sm:p-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {pick.map((p) => (
          <FlipKeyword key={p} kw={KEYWORDS.find((k) => k.en === p)!} />
        ))}
      </div>
      <p className="mt-5 text-center text-sm text-white/60">
        Toque para virar ·{' '}
        <Link to="/palavras-chave" className="font-bold text-gold-300 underline">
          todas as {KEYWORDS.length} palavras-chave
        </Link>
      </p>
    </div>
  )
}

/* ============ Shift ============ */
export function ShiftStage() {
  const [shifted, setShifted] = useState(false)
  const [ex, setEx] = useState(false)
  const [lore, setLore] = useState(0)
  const [ink, setInk] = useState(4)
  const [toast, say] = useToast()
  const top = fc('stitch-rockstar')
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      {toast}
      <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto_1fr]">
        <Zone label="Em jogo desde o turno passado" className="grid min-h-[300px] place-items-center">
          <div className="relative w-36 sm:w-44">
            <HoloCard card={fc('stitch-newdog')} onClick={null} />
            <AnimatePresence>
              {shifted && (
                <motion.div
                  initial={{ x: 260, y: -40, rotate: 20, opacity: 0 }}
                  animate={{ x: 10, y: -14, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 15 }}
                  className="absolute inset-0"
                >
                  <HoloCard card={top} exerted={ex} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Zone>
        <div className="flex flex-col items-center gap-2">
          <span className="chip">◈ {ink} tintas</span>
          <LoreGauge value={lore} size={100} />
        </div>
        <div className="flex flex-col items-center gap-3">
          {!shifted ? (
            <>
              <div className="w-36 sm:w-40">
                <HoloCard card={top} />
              </div>
              <button className="btn-ghost w-full text-sm" onClick={() => say('Custo normal 6 — você só tem 4 tintas.', 'bad')}>
                Jogar normal (6 ◈)
              </button>
              <button
                className="btn-gold w-full text-sm"
                onClick={() => {
                  setShifted(true)
                  setInk(0)
                  say('Shift 4: jogado por cima do Stitch!', 'ok')
                }}
              >
                🦋 Shift sobre Stitch (4 ◈)
              </button>
            </>
          ) : (
            <>
              <p className="max-w-[220px] text-center text-sm text-white/80">O Stitch de baixo já estava seco — o Astro do Rock pode agir agora!</p>
              <button
                className="btn-gold"
                disabled={ex}
                onClick={() => {
                  setEx(true)
                  setLore(lore + (top.lore ?? 0))
                  say(`+${top.lore} lore no mesmo turno!`, 'ok')
                }}
              >
                <GameIcon k="L" /> Sair em missão
              </button>
              <button
                className="btn-ghost text-sm"
                onClick={() => {
                  setShifted(false)
                  setEx(false)
                  setLore(0)
                  setInk(4)
                }}
              >
                ⟳ Recomeçar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============ Quiz ============ */
const QUIZ = [
  { q: 'Quanto de lore você precisa para vencer?', a: ['15', '20', '25'], c: 1, why: '20 de lore — e quem precisa comprar com o deck vazio perde.' },
  { q: 'Pode desafiar um personagem que está pronto (em pé)?', a: ['Sim', 'Não, só exauridos'], c: 1, why: 'Só personagens exauridos podem ser desafiados.' },
  { q: 'Quantas cartas você coloca no tinteiro por turno?', a: ['1', '2', 'Quantas quiser'], c: 0, why: 'Uma por turno, e precisa ter o anel de tinta.' },
  { q: 'Personagem jogado neste turno pode sair em missão?', a: ['Sim', 'Não — tinta secando', 'Só pagando +1'], c: 1, why: 'Ele precisa esperar o próximo turno (a não ser com Shift sobre um personagem seco).' },
  { q: 'Pumba (3{S} / 5{W}) desafia Iago (1{S} / 4{W}). O que acontece?', a: ['Iago fica com 3 de dano, Pumba com 1', 'Iago é banido', 'Só Iago leva dano'], c: 0, why: 'Os dois causam dano ao mesmo tempo. 3 < 4, então Iago sobrevive.' },
  { q: 'Quantas tintas (cores) um deck pode ter?', a: ['Só 1', 'Até 2', 'Até 3'], c: 1, why: 'No máximo duas tintas por deck.' },
  { q: 'Ariel (custo 3, Cantor 5) pode cantar uma canção de custo 5 de graça?', a: ['Sim', 'Não'], c: 0, why: 'Cantor 5 faz ela contar como custo 5 para cantar.' },
]

export function QuizStage() {
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const done = i >= QUIZ.length
  const q = QUIZ[Math.min(i, QUIZ.length - 1)]
  const answer = (j: number) => {
    if (pick != null) return
    setPick(j)
    if (j === q.c) setScore(score + 1)
  }
  return (
    <div className="panel relative overflow-hidden p-5 sm:p-8">
      <Confetti on={done && score >= 5} />
      {!done ? (
        <>
          <div className="flex items-center justify-between text-sm font-bold text-white/50">
            <span>
              Pergunta {i + 1}/{QUIZ.length}
            </span>
            <span className="text-gold-200">
              ✦ {score} {score === 1 ? 'acerto' : 'acertos'}
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h3 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
                <Icons text={q.q} />
              </h3>
              <div className="mt-5 grid gap-3">
                {q.a.map((a, j) => {
                  const state = pick == null ? '' : j === q.c ? 'border-emerald bg-emerald/20' : j === pick ? 'border-ruby bg-ruby/20 shake' : 'opacity-50'
                  return (
                    <button key={a} onClick={() => answer(j)} className={`rounded-2xl border border-white/15 bg-night-900/60 px-5 py-4 text-left text-lg font-bold transition hover:border-gold-300/60 ${state}`}>
                      <Icons text={a} />
                    </button>
                  )
                })}
              </div>
              {pick != null && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <p className={pick === q.c ? 'text-emerald-300' : 'text-red-300'}>
                    {pick === q.c ? '✔ Isso aí! ' : '✘ Quase! '}
                    <span className="text-white/80">
                      <Icons text={q.why} />
                    </span>
                  </p>
                  <button
                    className="btn-gold"
                    onClick={() => {
                      setI(i + 1)
                      setPick(null)
                    }}
                  >
                    {i === QUIZ.length - 1 ? 'Ver resultado' : 'Próxima'}
                  </button>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </>
      ) : (
        <div className="py-8 text-center">
          <div className="text-6xl">{score >= 6 ? '🏆' : score >= 4 ? '✨' : '📚'}</div>
          <h3 className="mt-3 font-display text-4xl font-bold text-gold-gradient">
            {score}/{QUIZ.length}
          </h3>
          <p className="mt-2 text-white/75">{score >= 6 ? 'Você é um Iluminador de verdade!' : score >= 4 ? 'Muito bem! Já dá pra jogar.' : 'Vale revisar a aula — sem pressa!'}</p>
          <button
            className="btn-ghost mt-5"
            onClick={() => {
              setI(0)
              setScore(0)
              setPick(null)
            }}
          >
            ⟳ Refazer
          </button>
        </div>
      )}
    </div>
  )
}

/* ============ Final ============ */
export function FinalStage() {
  const tips = [
    ['🧪', 'Tinte com sabedoria', 'Cartas repetidas ou caras demais no início viram ótimas tintas.'],
    ['🛡️', 'Missão nem sempre é melhor', 'Sair em missão deixa o personagem exposto. Às vezes, segurar é o certo.'],
    ['⚖️', 'Corrida × controle', 'Equilibre ganhar lore e remover as ameaças do oponente.'],
    ['🎁', 'Comece por um Starter Deck', 'Decks prontos de 2 tintas para jogar na hora.'],
  ]
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {tips.map(([e, t, d], i) => (
          <motion.div key={t} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="panel p-5 text-left">
            <div className="text-3xl">{e}</div>
            <h3 className="mt-2 font-display text-xl font-bold text-gold-100">{t}</h3>
            <p className="mt-1 text-white/70">{d}</p>
          </motion.div>
        ))}
      </div>
      <div className="panel flex flex-wrap items-center justify-center gap-3 p-5">
        <Link to="/regras" className="btn-gold">
          📜 Regras completas
        </Link>
        <Link to="/cartas" className="btn-ghost">
          🃏 Explorar cartas
        </Link>
        <Link to="/palavras-chave" className="btn-ghost">
          ✨ Palavras-chave
        </Link>
        <Link to="/glossario" className="btn-ghost">
          📖 Glossário
        </Link>
      </div>
    </div>
  )
}
