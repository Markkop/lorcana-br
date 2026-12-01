import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { HoloCard } from '../components/CardView'
import { Icons } from '../components/RichText'
import { GameIcon } from '../components/Icons'
import { CardBack, Confetti } from '../lesson/kit'
import { TYPE_PT } from '../lib/cards'
import { actionsFor, apply, card, has, initial, inZone, PHASES, readyInk, singerValue, whyNot, type GS, type Inst, type Op, type Owner } from './engine'
import { CHAPTERS, expectOps, STEPS, type Expect } from './script'

/* ------------------------------------------------------------------ */
/* Estado: reconstrução determinística                                 */
/* ------------------------------------------------------------------ */
const expandOps = (ops: Op[]): Op[] => ops.flatMap((o) => (o.op === 'draw' && (o.n ?? 1) > 1 ? Array.from({ length: o.n! }, () => ({ op: 'draw', who: o.who }) as Op) : [o]))

function replay(i: number, withAuto: boolean): GS {
  let s = initial()
  for (let k = 0; k < i; k++) for (const o of [...(STEPS[k].auto ?? []), ...expectOps(STEPS[k].expect)]) s = apply(s, o)
  if (withAuto && STEPS[i]) for (const o of STEPS[i].auto ?? []) s = apply(s, o)
  return s
}

const DELAY: Record<Op['op'], number> = { turn: 650, phase: 380, draw: 170, ink: 600, play: 700, quest: 950, challenge: 950, cleanup: 800, sing: 950, shift: 850, move: 850, lore: 750 }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Fx = { id: number; kind: 'lore' | 'dmg' | 'lunge'; uid: string; n?: number; dir?: number }
type Targeting = { kind: 'challenge' | 'sing' | 'shift' | 'move'; uid: string; stage: 'target' | 'singer' | 'base' | 'loc'; singer?: string }

/* ------------------------------------------------------------------ */
export default function Tutorial() {
  const [idx, setIdx] = useState(0)
  const [s, setS] = useState<GS>(() => replay(0, true))
  const [busy, setBusy] = useState(false)
  const [fx, setFx] = useState<Fx[]>([])
  const [sheet, setSheet] = useState<string | null>(null)
  const [tg, setTg] = useState<Targeting | null>(null)
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'bad' | 'info'; id: number } | null>(null)
  const [shake, setShake] = useState<string | null>(null)
  const [won, setWon] = useState(false)
  const token = useRef(0)
  const sRef = useRef(s)
  sRef.current = s

  const step = STEPS[idx]
  useEffect(() => {
    document.title = 'Aprender jogando · Lorcana BR'
  }, [])

  const say = useCallback((msg: string, kind: 'ok' | 'bad' | 'info' = 'info') => setToast({ msg, kind, id: Date.now() }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  /** Executa operações com animação */
  const run = useCallback(async (ops: Op[]) => {
    const my = ++token.current
    setBusy(true)
    for (const o of expandOps(ops)) {
      if (token.current !== my) return false
      const before = sRef.current
      let after: GS
      try {
        after = apply(before, o)
      } catch (err) {
        console.error('Passo inválido', o, err)
        continue
      }
      const id = Date.now() + Math.random()
      const add: Fx[] = []
      if (o.op === 'quest') add.push({ id, kind: 'lore', uid: o.uid, n: card(before, o.uid).lore ?? 0 })
      if (o.op === 'challenge') {
        add.push({ id, kind: 'lunge', uid: o.a, dir: before.cards[o.a].owner === 'me' ? -1 : 1 })
        add.push({ id: id + 0.1, kind: 'dmg', uid: o.b, n: after.cards[o.b].dmg - before.cards[o.b].dmg })
        const back = after.cards[o.a].dmg - before.cards[o.a].dmg
        if (back) add.push({ id: id + 0.2, kind: 'dmg', uid: o.a, n: back })
      }
      sRef.current = after
      setS(after)
      if (add.length) {
        setFx((f) => [...f, ...add])
        setTimeout(() => setFx((f) => f.filter((x) => !add.includes(x))), 1300)
      }
      await sleep(DELAY[o.op])
    }
    if (token.current === my) setBusy(false)
    return token.current === my
  }, [])

  /** Entrar em um passo (com animação) */
  const enter = useCallback(
    async (i: number) => {
      setIdx(i)
      setSheet(null)
      setTg(null)
      if (i >= STEPS.length) {
        setWon(true)
        return
      }
      if (STEPS[i].auto?.length) await run(STEPS[i].auto!)
    },
    [run],
  )

  /** Pular para um passo (sem animação) */
  const jump = (i: number) => {
    token.current++
    setBusy(false)
    setWon(false)
    setSheet(null)
    setTg(null)
    setFx([])
    const ns = replay(i, true)
    sRef.current = ns
    setS(ns)
    setIdx(i)
  }

  /** Conclui o passo atual executando a ação esperada */
  const complete = useCallback(
    async (e: Expect) => {
      setSheet(null)
      setTg(null)
      const ok = await run(expectOps(e))
      if (!ok) return
      const w = STEPS[idx].win
      if (w) say(w, 'ok')
      enter(idx + 1)
    },
    [idx, run, enter, say],
  )

  const e = step?.expect
  const expectsCard = e && 'uid' in e ? e.uid : null

  /* ---------- ações do jogador ---------- */
  const onAction = (kind: string, uid: string) => {
    if (busy || !e) return
    const reason = whyNot(s, kind, uid)
    const isExpected = e.kind === kind && 'uid' in e && e.uid === uid
    if (isExpected && e.kind === 'quest' && e.fail) {
      setSheet(null)
      setShake(uid)
      setTimeout(() => setShake(null), 600)
      say(reason ?? 'Não pode agora.', 'bad')
      setTimeout(() => enter(idx + 1), 900)
      return
    }
    if (reason) return say(reason, 'bad')
    if (!isExpected) return say('Boa ideia! Mas agora siga o guia 👆', 'info')
    if (e.kind === 'challenge') setTg({ kind: 'challenge', uid, stage: 'target' })
    else if (e.kind === 'sing') setTg({ kind: 'sing', uid, stage: 'singer' })
    else if (e.kind === 'shift') setTg({ kind: 'shift', uid, stage: 'base' })
    else if (e.kind === 'move') setTg({ kind: 'move', uid, stage: 'loc' })
    else return complete(e)
    setSheet(null)
  }

  const tgExpected = (): string | null => {
    if (!tg || !e) return null
    if (e.kind === 'challenge') return e.target
    if (e.kind === 'sing') return tg.stage === 'singer' ? e.singer : e.target
    if (e.kind === 'shift') return e.base
    if (e.kind === 'move') return e.loc
    return null
  }

  const onTarget = (uid: string) => {
    if (!tg || !e) return
    const want = tgExpected()
    if (uid !== want) {
      const c = card(s, uid)
      if (tg.kind === 'challenge' && s.cards[uid].owner === 'opp' && !s.cards[uid].exerted) return say(`${c.namePt ?? c.name} está pronto (em pé): só personagens exauridos podem ser desafiados.`, 'bad')
      if (tg.stage === 'singer' && singerValue(c) < card(s, tg.uid).cost) return say(`Custo ${c.cost} é menor que o da canção.`, 'bad')
      return say('Escolha a carta destacada.', 'info')
    }
    if (e.kind === 'sing' && tg.stage === 'singer') return setTg({ ...tg, stage: 'target', singer: uid })
    complete(e)
  }

  const onTapCard = (uid: string) => {
    if (busy) return
    if (tg) return onTarget(uid)
    setSheet(uid)
  }

  const onPass = () => {
    if (busy || !e) return
    if (s.active !== 'me') return
    if (e.kind === 'pass') return complete(e)
    say('Ainda não! Siga o guia 👆', 'info')
  }

  const doForMe = () => {
    if (!e || busy) return
    if (e.kind === 'quest' && e.fail) return onAction('quest', e.uid)
    complete(e)
  }

  /* ---------- destaques ---------- */
  const hl = useMemo(() => {
    const set = new Set(step?.hl ?? [])
    const t = tgExpected()
    if (tg) {
      set.clear()
      if (t) set.add(t)
    }
    return set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, tg, e])
  const dimming = hl.size > 0 && !busy

  const ctx: BoardCtx = { s, hl, dimming, fx, shake, tapCard: onTapCard, hint: !tg && !sheet && !busy ? expectsCard : null, targeting: !!tg }

  return (
    <div data-step={idx} data-busy={busy ? 1 : 0} data-expect={JSON.stringify(e ?? null)} className="fixed inset-0 flex flex-col overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_40%,#1d2a5e,#0b1028_70%)] text-white">
      <TopBar idx={idx} jump={jump} />
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <Coach s={s} idx={idx} busy={busy} next={() => enter(idx + 1)} back={() => idx > 0 && jump(idx - 1)} doForMe={doForMe} tg={tg} cancelTg={() => setTg(null)} />
        <LayoutGroup>
          <Board ctx={ctx} onPass={onPass} passHl={hl.has('pass')} />
        </LayoutGroup>
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className={`pointer-events-none absolute left-1/2 top-[46%] z-40 w-[min(90vw,420px)] -translate-x-1/2 rounded-2xl border px-4 py-3 text-center text-sm font-bold shadow-2xl backdrop-blur-md lg:left-[calc(50%-170px)] ${
                toast.kind === 'bad' ? 'border-ruby/60 bg-[#3a0d1c]/95 text-red-100' : toast.kind === 'ok' ? 'border-emerald/60 bg-[#0d3320]/95 text-emerald-100' : 'border-gold-300/50 bg-night-900/95 text-gold-100'
              }`}
            >
              {toast.kind === 'bad' ? '🚫 ' : toast.kind === 'ok' ? '✨ ' : ''}
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>{sheet && <Sheet s={s} uid={sheet} close={() => setSheet(null)} onAction={onAction} expected={e} />}</AnimatePresence>
      <AnimatePresence>{won && <Victory s={s} restart={() => jump(0)} />}</AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Barra superior                                                       */
/* ------------------------------------------------------------------ */
function TopBar({ idx, jump }: { idx: number; jump: (i: number) => void }) {
  const chapter = STEPS[Math.min(idx, STEPS.length - 1)].chapter
  return (
    <header className="z-30 border-b border-gold-400/15 bg-night-950/70 backdrop-blur-xl">
      <div className="flex h-12 items-center gap-3 px-3 sm:px-4">
        <Link to="/" className="font-display text-sm font-bold text-gold-200">
          ✕<span className="hidden sm:inline"> Sair</span>
        </Link>
        <nav className="scrollbar-thin flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {CHAPTERS.map((c) => {
            const first = STEPS.findIndex((x) => x.chapter === c)
            const active = c === chapter
            const done = STEPS.findIndex((x) => x.chapter === chapter) > first
            return (
              <button
                key={c}
                onClick={() => jump(first)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition sm:text-xs ${active ? 'bg-gold-300 text-night-950' : done ? 'text-gold-200/80 hover:bg-white/5' : 'text-white/40 hover:bg-white/5'}`}
              >
                {c}
              </button>
            )
          })}
        </nav>
        <Link to="/aprender/slides" className="hidden shrink-0 text-xs font-bold text-white/50 hover:text-white sm:block">
          Modo slides
        </Link>
      </div>
      <div className="h-1 bg-white/5">
        <motion.div className="h-full bg-gradient-to-r from-gold-400 to-gold-200" animate={{ width: `${(Math.min(idx, STEPS.length) / STEPS.length) * 100}%` }} />
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Guia                                                                 */
/* ------------------------------------------------------------------ */
function Coach({ s, idx, busy, next, back, doForMe, tg, cancelTg }: { s: GS; idx: number; busy: boolean; next: () => void; back: () => void; doForMe: () => void; tg: Targeting | null; cancelTg: () => void }) {
  const step = STEPS[idx]
  if (!step) return null
  const e = step.expect
  const tgText = tg && (tg.stage === 'target' ? (tg.kind === 'sing' ? 'Agora escolha o alvo da canção.' : 'Escolha o alvo do desafio.') : tg.stage === 'singer' ? 'Quem vai cantar?' : tg.stage === 'base' ? 'Por cima de quem?' : 'Para qual local?')
  return (
    <aside className="relative z-20 order-first shrink-0 border-b border-gold-400/15 bg-night-950/60 px-3 py-2.5 backdrop-blur-md sm:px-4 lg:order-last lg:flex lg:w-[340px] lg:flex-col lg:border-b-0 lg:border-l lg:py-6">
      <div className="flex items-start gap-3 lg:flex-col">
        <div className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl border border-gold-300/40 bg-gradient-to-br from-gold-300/30 to-transparent lg:grid">
          <GameIcon k="L" size={26} />
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={idx + (tg ? tg.stage : '')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="min-w-0 flex-1">
            <p className="hidden text-[11px] font-extrabold uppercase tracking-[0.25em] text-gold-300/80 lg:block">
              {step.chapter} · passo {idx + 1}/{STEPS.length}
            </p>
            <p className="text-[15px] font-bold leading-snug text-white sm:text-base lg:mt-2 lg:text-xl lg:leading-snug">
              <Icons text={tgText ?? step.say} />
            </p>
            {step.note && !tg && (
              <p className="mt-1 text-[13px] leading-snug text-white/60 lg:mt-3 lg:text-sm">
                <Icons text={step.note} />
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-2 flex items-center gap-2 lg:mt-6">
        <button onClick={back} disabled={idx === 0} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 text-white/60 disabled:opacity-30" aria-label="Passo anterior">
          ←
        </button>
        {busy ? (
          <span className="flex items-center gap-2 text-sm font-bold text-white/50">
            <span className="h-2 w-2 animate-ping rounded-full bg-gold-300" /> acontecendo…
          </span>
        ) : e.kind === 'next' ? (
          <button onClick={next} className="btn-gold !px-5 !py-2 text-sm">
            {e.label ?? 'Continuar'} →
          </button>
        ) : tg ? (
          <button onClick={cancelTg} className="btn-ghost !py-2 text-sm">
            Cancelar
          </button>
        ) : (
          <>
            <span className="flex items-center gap-1.5 text-sm font-bold text-gold-200">
              <motion.span animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1 }}>
                👆
              </motion.span>
              Sua vez
            </span>
            <button onClick={doForMe} className="ml-auto text-xs font-bold text-white/40 underline decoration-white/20 hover:text-white/70">
              fazer por mim
            </button>
          </>
        )}
      </div>
      {/* Diário da partida (desktop) */}
      <div className="mt-6 hidden min-h-0 flex-1 flex-col lg:flex">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-white/35">Diário da partida</p>
        <ul className="scrollbar-thin mt-2 flex min-h-0 flex-1 flex-col-reverse gap-1 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {[...s.log].reverse().slice(0, 14).map((l, k) => (
              <motion.li
                key={s.log.length - k}
                layout
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: k > 9 ? 0.35 : 1, x: 0 }}
                className={`rounded-lg px-2.5 py-1.5 text-[13px] leading-snug ${l.who === 'me' ? 'bg-sapphire/15 text-sky-100' : l.who === 'opp' ? 'bg-ruby/15 text-red-100' : 'mt-1 text-[11px] font-extrabold uppercase tracking-widest text-gold-200/80'}`}
              >
                {l.t}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </aside>
  )
}

/* ------------------------------------------------------------------ */
/* Tabuleiro                                                            */
/* ------------------------------------------------------------------ */
type BoardCtx = { s: GS; hl: Set<string>; dimming: boolean; fx: Fx[]; shake: string | null; tapCard: (uid: string) => void; hint: string | null; targeting: boolean }

function Board({ ctx, onPass, passHl }: { ctx: BoardCtx; onPass: () => void; passHl: boolean }) {
  const { s } = ctx
  return (
    <div className="relative flex min-h-0 flex-1 flex-col justify-between gap-1 overflow-hidden px-2 pb-1 pt-1 [--cw:min(17.5vw,8.3dvh)] sm:px-4 md:[--cw:min(10vw,8.6dvh)] lg:[--cw:min(7.4vw,11.2dvh)]">
      {/* textura do tapete */}
      <div className="pointer-events-none absolute inset-x-2 inset-y-1 rounded-[28px] border border-white/5 bg-[radial-gradient(ellipse_at_center,rgba(232,196,104,.06),transparent_70%)] sm:inset-x-4" />

      {/* OPONENTE */}
      <Zone id="opp-area" ctx={ctx} className="flex flex-col gap-1">
        <OppHand s={s} />
        <StatsRow owner="opp" ctx={ctx} />
        <PlayRow owner="opp" ctx={ctx} />
      </Zone>

      {/* Fases */}
      <PhaseBar s={s} ctx={ctx} onPass={onPass} passHl={passHl} />

      {/* VOCÊ */}
      <Zone id="me-area" ctx={ctx} className="flex flex-col gap-1">
        <PlayRow owner="me" ctx={ctx} />
        <StatsRow owner="me" ctx={ctx} />
      </Zone>
      <Hand ctx={ctx} />
    </div>
  )
}

function Zone({ id, ctx, className = '', children, style }: { id: string; ctx: BoardCtx; className?: string; children: ReactNode; style?: CSSProperties }) {
  const on = ctx.hl.has(id)
  return (
    <div className={`relative rounded-2xl transition ${on ? 'z-10 ring-2 ring-gold-200/90 shadow-[0_0_30px_rgba(243,217,139,.35)]' : ''} ${className}`} style={style}>
      {children}
    </div>
  )
}

function OppHand({ s }: { s: GS }) {
  const hand = inZone(s, 'opp', 'hand')
  return (
    <div className="flex h-[calc(var(--cw)*0.42)] justify-center overflow-visible">
      {hand.map((c, i) => (
        <motion.div key={c.uid} layoutId={c.uid} transition={{ type: 'spring', stiffness: 260, damping: 28 }} className="-mt-[calc(var(--cw)*0.42)] w-[calc(var(--cw)*0.55)]" style={{ marginLeft: i ? 'calc(var(--cw) * -0.2)' : 0, rotate: (i - (hand.length - 1) / 2) * -3 }}>
          <CardBack className="w-full" small />
        </motion.div>
      ))}
    </div>
  )
}

function LorePill({ owner, s }: { owner: Owner; s: GS }) {
  const v = s.lore[owner]
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-full border border-gold-300/30 bg-night-950/70 py-1 pl-2 pr-3">
      <GameIcon k="L" size={14} />
      <motion.span key={v} initial={{ scale: 1.8, color: '#fff3c9' }} animate={{ scale: 1, color: '#f3d98b' }} className="font-display text-lg font-bold leading-none">
        {v}
      </motion.span>
      <span className="hidden text-[10px] font-bold text-white/40 sm:inline">/ 20</span>
      <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-white/10 sm:block">
        <motion.div className="h-full bg-gold-300" animate={{ width: `${(v / 20) * 100}%` }} />
      </div>
    </div>
  )
}

function StatsRow({ owner, ctx }: { owner: Owner; ctx: BoardCtx }) {
  const { s } = ctx
  const ink = inZone(s, owner, 'ink')
  const deck = inZone(s, owner, 'deck').slice(0, 8)
  const discard = inZone(s, owner, 'discard')
  const top = discard[discard.length - 1]
  const mine = owner === 'me'
  return (
    <div className={`relative z-[1] flex items-center gap-2 px-1 sm:gap-3 ${mine ? '' : 'flex-row-reverse'}`}>
      <Zone id={`${owner}-lore`} ctx={ctx} className="rounded-full">
        <LorePill owner={owner} s={s} />
      </Zone>
      {/* tinteiro */}
      <Zone id={`${owner}-ink`} ctx={ctx} className="flex min-h-[calc(var(--cw)*0.6)] min-w-0 max-w-[calc(var(--cw)*3.6)] flex-1 items-center gap-1 rounded-xl border border-dashed border-gold-300/20 bg-gold-300/5 px-1.5 py-1">
        <span className="mr-0.5 flex shrink-0 items-center gap-0.5 text-[11px] font-extrabold text-gold-200">
          <GameIcon k="I" size={12} />
          {readyInk(s, owner)}
          <span className="text-white/35">/{ink.length}</span>
        </span>
        <div className={`flex min-w-0 flex-1 gap-1 ${mine ? '' : 'flex-row-reverse'}`}>
          {ink.map((c) => (
            <motion.div key={c.uid} layoutId={c.uid} transition={{ type: 'spring', stiffness: 240, damping: 26 }} className="w-[calc(var(--cw)*0.36)] shrink-0">
              <CardBack className="w-full" small exerted={c.exerted} />
            </motion.div>
          ))}
        </div>
      </Zone>
      <div className="flex-1" />
      {/* descarte */}
      <Zone id={`${owner}-discard`} ctx={ctx} className="relative grid h-[calc(var(--cw)*0.62*1.4)] w-[calc(var(--cw)*0.62)] shrink-0 place-items-center rounded-lg border border-dashed border-white/15">
        {top ? (
          <motion.div key={top.uid} layoutId={top.uid} transition={{ type: 'spring', stiffness: 220, damping: 26 }} className="w-full opacity-80 grayscale-[.4]" onClick={() => ctx.tapCard(top.uid)}>
            <HoloCard card={card(s, top.uid)} onClick={null} tilt={false} />
          </motion.div>
        ) : (
          <span className="text-[9px] font-bold uppercase text-white/30">descarte</span>
        )}
      </Zone>
      {/* deck */}
      <Zone id={`${owner}-deck`} ctx={ctx} className="relative h-[calc(var(--cw)*0.62*1.4)] w-[calc(var(--cw)*0.62)] shrink-0">
        <div className="absolute inset-0 translate-x-[3px] translate-y-[-3px] opacity-60">
          <CardBack className="w-full" small />
        </div>
        <div className="absolute inset-0">
          <CardBack className="w-full" small />
        </div>
        {deck.map((c) => (
          <motion.div key={c.uid} layoutId={c.uid} className="absolute inset-0">
            <CardBack className="w-full" small />
          </motion.div>
        ))}
        <span className="absolute -bottom-1 left-1/2 z-10 -translate-x-1/2 rounded-full bg-night-950 px-1.5 text-[10px] font-bold text-white/70">{s.deckCount[owner]}</span>
      </Zone>
    </div>
  )
}

function PlayRow({ owner, ctx }: { owner: Owner; ctx: BoardCtx }) {
  const { s } = ctx
  const play = inZone(s, owner, 'play')
  const locs = play.filter((c) => card(s, c.uid).type === 'Location')
  const loose = play.filter((c) => card(s, c.uid).type !== 'Location' && !c.at)
  return (
    <div className="flex min-h-[calc(var(--cw)*1.42)] items-center justify-center gap-[calc(var(--cw)*0.12)] px-1">
      {!play.length && <span className="text-xs font-bold uppercase tracking-widest text-white/15">{owner === 'me' ? 'sua área de jogo' : 'área do oponente'}</span>}
      {loose.map((c) => (
        <BoardCard key={c.uid} inst={c} ctx={ctx} />
      ))}
      {locs.map((l) => (
        <div key={l.uid} className="flex items-center gap-1 rounded-2xl border border-dashed border-amber/40 bg-amber/5 p-1">
          <BoardCard inst={l} ctx={ctx} />
          {play
            .filter((c) => c.at === l.uid)
            .map((c) => (
              <BoardCard key={c.uid} inst={c} ctx={ctx} />
            ))}
        </div>
      ))}
    </div>
  )
}

function BoardCard({ inst, ctx, w }: { inst: Inst; ctx: BoardCtx; w?: string }) {
  const { s, hl, dimming, fx } = ctx
  const c = card(s, inst.uid)
  const on = hl.has(inst.uid)
  const lunge = fx.find((f) => f.kind === 'lunge' && f.uid === inst.uid)
  const pops = fx.filter((f) => f.uid === inst.uid && f.kind !== 'lunge')
  const width = w ?? (c.landscape ? 'calc(var(--cw) * 1.4)' : 'var(--cw)')
  const base = inst.under ? card(s, inst.under) : null
  return (
    <motion.div
      layoutId={inst.uid}
      transition={{ type: 'spring', stiffness: 250, damping: 27 }}
      animate={lunge ? { y: [0, lunge.dir! * 40, 0], scale: [1, 1.12, 1] } : ctx.shake === inst.uid ? { x: [0, -8, 8, -6, 6, 0] } : { y: 0, x: 0, scale: 1 }}
      className={`relative shrink-0 transition-[filter] ${dimming && !on ? 'brightness-[.55] saturate-50' : ''} ${on ? 'z-10' : ''}`}
      style={{ width }}
      data-uid={inst.uid}
      onClick={() => ctx.tapCard(inst.uid)}
    >
      {base && (
        <div className="absolute inset-0 -z-10 -translate-y-[10%] translate-x-[8%] opacity-70">
          <HoloCard card={base} onClick={null} tilt={false} />
        </div>
      )}
      <div className={inst.drying ? 'drying' : ''}>
        <HoloCard card={c} exerted={inst.exerted} onClick={null} tilt={false} eager />
      </div>
      {on && <Ring />}
      {ctx.hint === inst.uid && <Hint />}
      {inst.dmg > 0 && (
        <motion.span key={inst.dmg} initial={{ scale: 2 }} animate={{ scale: 1 }} className="absolute -right-1.5 -top-1.5 z-20 grid h-6 w-6 place-items-center rounded-full border-2 border-white/80 bg-ruby text-xs font-extrabold text-white shadow-[0_0_12px_rgba(211,8,47,.8)]">
          {inst.dmg}
        </motion.span>
      )}
      {inst.drying && <span className="absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky-500/90 px-1.5 text-[9px] font-extrabold text-white">💧 secando</span>}
      {inst.under && <span className="absolute -left-1.5 -top-1.5 z-20 rounded-full bg-amethyst px-1.5 text-[9px] font-extrabold text-white">Shift</span>}
      <AnimatePresence>
        {pops.map((p) => (
          <motion.span
            key={p.id}
            initial={{ y: 0, opacity: 0, scale: 0.6 }}
            animate={{ y: -50, opacity: 1, scale: 1.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className={`pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-display text-lg font-extrabold shadow-xl ${p.kind === 'lore' ? 'bg-gold-300 text-night-950' : 'bg-ruby text-white'}`}
          >
            {p.kind === 'lore' ? `+${p.n} ◆` : `-${p.n}`}
          </motion.span>
        ))}
      </AnimatePresence>
    </motion.div>
  )
}

function Ring() {
  return (
    <motion.span
      className="pointer-events-none absolute -inset-1.5 z-10 rounded-xl border-2 border-gold-200"
      animate={{ boxShadow: ['0 0 0px rgba(243,217,139,.0)', '0 0 22px rgba(243,217,139,.9)', '0 0 0px rgba(243,217,139,.0)'] }}
      transition={{ repeat: Infinity, duration: 1.4 }}
    />
  )
}

function Hint() {
  return (
    <motion.span
      className="pointer-events-none absolute -top-7 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold-300 px-2 py-0.5 text-[10px] font-extrabold text-night-950 shadow-lg"
      animate={{ y: [0, -4, 0] }}
      transition={{ repeat: Infinity, duration: 1 }}
    >
      toque ↓
    </motion.span>
  )
}

function PhaseBar({ s, ctx, onPass, passHl }: { s: GS; ctx: BoardCtx; onPass: () => void; passHl: boolean }) {
  const mine = s.active === 'me'
  return (
    <div className="relative z-[2] flex items-center gap-2 px-1">
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${mine ? 'bg-sapphire/30 text-sky-100' : 'bg-ruby/30 text-red-100'}`}>
        {s.phase < 0 ? 'Preparação' : mine ? `Seu turno ${s.turn.me}` : 'Oponente'}
      </span>
      <Zone id="phases" ctx={ctx} className="flex min-w-0 flex-1 items-center justify-center gap-0.5 rounded-full px-1 py-0.5 sm:gap-1">
        {PHASES.map((p, i) => (
          <span
            key={p}
            title={p}
            className={`rounded-full py-0.5 text-[10px] font-bold transition sm:px-2 sm:text-[11px] ${s.phase === i ? 'bg-gold-300 px-2 text-night-950' : s.phase > i ? 'text-gold-200/60' : 'text-white/30'}`}
          >
            <span className={s.phase === i ? '' : 'hidden sm:inline'}>{p}</span>
            {s.phase !== i && <span className="sm:hidden">•</span>}
          </span>
        ))}
      </Zone>
      <div className="relative shrink-0">
        <button
          onClick={onPass}
          disabled={!mine}
          className={`rounded-full border px-3 py-1 text-xs font-extrabold transition disabled:opacity-30 ${passHl ? 'border-gold-200 bg-gold-300 text-night-950' : 'border-white/20 text-white/70'}`}
        >
          Passar turno
        </button>
        {passHl && <Ring />}
      </div>
    </div>
  )
}

function Hand({ ctx }: { ctx: BoardCtx }) {
  const { s, hl, dimming } = ctx
  const hand = inZone(s, 'me', 'hand')
  return (
    <Zone id="me-hand" ctx={ctx} className="relative z-[3] flex h-[calc(var(--cw)*1.56+26px)] shrink-0 items-start justify-center pt-2">
      {hand.map((c, i) => {
        const mid = (hand.length - 1) / 2
        const on = hl.has(c.uid)
        return (
          <motion.div
            key={c.uid}
            layoutId={c.uid}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className={`relative w-[calc(var(--cw)*1.12)] shrink-0 cursor-pointer transition-[filter] ${dimming && !on ? 'brightness-[.55] saturate-50' : ''}`}
            style={{ marginLeft: i ? `calc(var(--cw) * ${hand.length > 5 ? -0.42 : -0.25})` : 0, zIndex: on ? 20 : i, rotate: (i - mid) * 3, y: Math.abs(i - mid) * 4 + (on ? -14 : 0) }}
            whileHover={{ y: -18, zIndex: 30 }}
            data-uid={c.uid}
            onClick={() => ctx.tapCard(c.uid)}
          >
            <HoloCard card={card(s, c.uid)} onClick={null} tilt={false} eager />
            {on && <Ring />}
            {ctx.hint === c.uid && <Hint />}
          </motion.div>
        )
      })}
    </Zone>
  )
}

/* ------------------------------------------------------------------ */
/* Menu da carta                                                        */
/* ------------------------------------------------------------------ */
function Sheet({ s, uid, close, onAction, expected }: { s: GS; uid: string; close: () => void; onAction: (k: string, uid: string) => void; expected?: Expect }) {
  const [tr, setTr] = useState(false)
  const i = s.cards[uid]
  const c = card(s, uid)
  const acts = actionsFor(s, uid)
  const kws = ['Bodyguard', 'Rush', 'Reckless', 'Evasive', 'Challenger', 'Singer', 'Shift', 'Ward', 'Resist', 'Support'].filter((k) => has(c, k))
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-night-950/70 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.12 } }} onClick={close}>
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0, transition: { duration: 0.12 } }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(ev) => ev.stopPropagation()}
        className="panel max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-4 sm:rounded-b-3xl sm:p-5"
      >
        <div className="flex gap-4">
          <div className={`${c.landscape ? 'w-44 sm:w-56' : 'w-32 sm:w-44'} shrink-0`}>
            <HoloCard card={c} translate={tr} onClick={() => setTr(!tr)} />
            <button onClick={() => setTr(!tr)} className={`mt-2 w-full rounded-full border px-2 py-1 text-xs font-bold ${tr ? 'border-gold-300 bg-gold-300 text-night-950' : 'border-gold-300/40 text-gold-100'}`}>
              {tr ? 'PT ✓' : 'Traduzir'}
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-bold leading-tight text-white">{c.namePt ?? c.name}</p>
            {c.version && <p className="text-sm text-gold-200">{c.versionPt ?? c.version}</p>}
            <p className="mt-1 text-xs text-white/50">
              {TYPE_PT[c.type]} · custo {c.cost} {c.inkwell ? '· tintável' : '· não tintável'}
            </p>
            {kws.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {kws.map((k) => (
                  <span key={k} className="chip !text-[10px]">
                    {k}
                  </span>
                ))}
              </div>
            )}
            {i.drying && <p className="mt-2 text-xs font-bold text-sky-200">💧 Secando: chegou neste turno.</p>}
            {i.dmg > 0 && <p className="mt-1 text-xs font-bold text-red-200">Dano: {i.dmg}</p>}
            <p className="mt-2 hidden text-xs leading-relaxed text-white/60 sm:block">
              {c.pt.slice(0, 2).map((l, k) => (
                <span key={k} className="block">
                  <Icons text={l} />
                </span>
              ))}
            </p>
          </div>
        </div>
        {acts.length > 0 && (
          <div className="mt-4 grid gap-2">
            {acts.map((a) => {
              const r = whyNot(s, a.kind, uid)
              const isExp = expected && 'uid' in expected && expected.uid === uid && expected.kind === a.kind
              return (
                <button
                  key={a.kind}
                  onClick={() => onAction(a.kind, uid)}
                  className={`relative flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition ${
                    isExp ? 'border-gold-200 bg-gold-300 text-night-950 shadow-[0_0_24px_rgba(243,217,139,.5)]' : r ? 'border-white/10 text-white/40' : 'border-white/20 text-white hover:border-white/40'
                  }`}
                >
                  <span className="font-bold">
                    <Icons text={a.label} />
                  </span>
                  {r && !isExp && <span className="max-w-[55%] text-right text-[11px] leading-tight">{r}</span>}
                  {isExp && <span className="text-lg">👈</span>}
                </button>
              )
            })}
          </div>
        )}
        <button onClick={close} className="mt-3 w-full rounded-full py-2 text-sm font-bold text-white/50">
          Fechar
        </button>
      </motion.div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
function Victory({ s, restart }: { s: GS; restart: () => void }) {
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-night-950/80 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Confetti on />
      <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 16 }} className="panel relative w-full max-w-md p-6 text-center sm:p-8">
        <p className="text-5xl">🏆</p>
        <h2 className="mt-3 font-display text-4xl font-bold">
          <span className="text-gold-gradient">Vitória!</span>
        </h2>
        <p className="mt-2 text-white/75">
          {s.lore.me} a {s.lore.opp} de lore. Você já sabe jogar Lorcana.
        </p>
        <ul className="mt-4 space-y-1 text-left text-sm text-white/70">
          {['Tinta: 1 carta com anel por turno', 'Recém-jogado está secando', 'Missão: exaure e ganha lore', 'Só exaurido pode ser desafiado', 'Canções, locais e Shift'].map((t) => (
            <li key={t} className="flex gap-2">
              <span className="text-gold-300">✓</span>
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-2">
          <Link to="/regras" className="btn-gold justify-center">
            Regras completas
          </Link>
          <Link to="/produtos" className="btn-ghost justify-center">
            Escolher um deck inicial
          </Link>
          <div className="flex gap-2">
            <button onClick={restart} className="btn-ghost flex-1 justify-center">
              Jogar de novo
            </button>
            <Link to="/aprender/slides" className="btn-ghost flex-1 justify-center">
              Aula em slides
            </Link>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
