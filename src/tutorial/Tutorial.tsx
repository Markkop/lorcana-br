import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { CardImage } from '../components/CardView'
import { Icons } from '../components/RichText'
import { GameIcon } from '../components/Icons'
import { CardBack } from '../components/CardBack'
import { InkMark } from '../components/Layout'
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
    if (reason) {
      setSheet(null)
      return say(reason, 'bad')
    }
    if (!isExpected) {
      setSheet(null)
      return say('Pode, mas agora faça o que o guia pediu.', 'info')
    }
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
      if (tg.kind === 'challenge' && s.cards[uid].owner === 'opp' && !s.cards[uid].exerted) return say(`${c.namePt ?? c.name} está pronto (em pé). Só personagem exaurido pode ser desafiado.`, 'bad')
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
    say('Ainda não. Faça primeiro o que o guia pediu.', 'info')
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
    <div data-step={idx} data-busy={busy ? 1 : 0} data-expect={JSON.stringify(e ?? null)} className="fixed inset-0 flex flex-col overflow-hidden bg-night text-fg">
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
              role="status"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-none fixed left-1/2 top-[22%] z-[60] w-[min(90vw,400px)] -translate-x-1/2 lg:top-[46%] rounded border-2 bg-night px-4 py-3 text-[0.95rem] font-semibold shadow-[0_10px_30px_-8px_rgb(0_0_0/.8)] lg:left-[calc(50%-170px)] ${
                toast.kind === 'bad' ? 'border-danger text-danger' : 'border-gilt'
              }`}
            >
              {toast.kind === 'bad' && <span className="label mr-2 !text-danger">Não pode</span>}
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

const EASE = { duration: 0.35, ease: [0.2, 0.7, 0.3, 1] as const }

/* ------------------------------------------------------------------ */
/* Barra superior                                                       */
/* ------------------------------------------------------------------ */
function TopBar({ idx, jump }: { idx: number; jump: (i: number) => void }) {
  const chapter = STEPS[Math.min(idx, STEPS.length - 1)].chapter
  return (
    <header className="z-30 border-b border-line bg-night">
      <div className="flex h-12 items-center gap-4 px-3 sm:px-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-[0.95rem] font-bold text-gold-2" aria-label="Lorcana BR, página inicial">
          <InkMark size={22} />
          <span className="hidden sm:inline">Lorcana BR</span>
        </Link>
        <nav className="scrollbar-thin flex min-w-0 flex-1 gap-4 overflow-x-auto text-[0.9rem]" aria-label="Capítulos">
          {CHAPTERS.map((c) => {
            const first = STEPS.findIndex((x) => x.chapter === c)
            const active = c === chapter
            return (
              <button
                key={c}
                onClick={() => jump(first)}
                aria-current={active ? 'step' : undefined}
                className={`shrink-0 whitespace-nowrap py-1 ${active ? 'font-semibold text-gold-2 underline decoration-gold decoration-2 underline-offset-[6px]' : 'text-fg-3 hover:text-fg'}`}
              >
                {c}
              </button>
            )
          })}
        </nav>
        <Link to="/regras" className="hidden shrink-0 text-[0.9rem] text-fg-2 hover:text-fg sm:block">
          Sair para as regras
        </Link>
      </div>
      <div className="h-[3px] bg-night-2">
        <motion.div className="h-full bg-gold" animate={{ width: `${(Math.min(idx, STEPS.length) / STEPS.length) * 100}%` }} transition={EASE} />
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
  const tgText = tg && (tg.stage === 'target' ? (tg.kind === 'sing' ? 'Agora escolha o alvo da canção.' : 'Escolha quem vai ser desafiado.') : tg.stage === 'singer' ? 'Quem vai cantar?' : tg.stage === 'base' ? 'Por cima de quem?' : 'Para qual local?')
  return (
    <aside className="relative z-20 order-first shrink-0 border-b border-line bg-night px-3 py-3 sm:px-4 lg:order-last lg:flex lg:w-[340px] lg:flex-col lg:border-b-0 lg:border-l lg:px-6 lg:py-7">
      <p className="hidden text-[0.85rem] text-fg-3 lg:block">
        {step.chapter} · passo {idx + 1} de {STEPS.length}
      </p>
      <AnimatePresence mode="wait">
        <motion.div key={idx + (tg ? tg.stage : '')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <p className="text-[1.02rem] font-semibold leading-snug lg:mt-2 lg:text-[1.3rem] lg:leading-snug">
            <Icons text={tgText ?? step.say} />
          </p>
          {step.note && !tg && (
            <p className="mt-1 text-[0.92rem] leading-snug text-fg-2 lg:mt-3 lg:text-base">
              <Icons text={step.note} />
            </p>
          )}
        </motion.div>
      </AnimatePresence>
      {!busy && e.kind !== 'next' && !tg && (
        <p className="mt-2 text-[0.95rem] font-semibold lg:mt-4">
          <span className="mark">Sua vez:</span> toque no que está marcado
        </p>
      )}
      <div className="mt-2 flex items-center gap-3 lg:mt-4">
        <button onClick={back} disabled={idx === 0} className="rounded border border-line px-2.5 py-1.5 text-sm text-fg-2 disabled:opacity-30" >
          Voltar
        </button>
        {busy ? (
          <span className="text-[0.95rem] text-fg-3">Acontecendo na mesa…</span>
        ) : e.kind === 'next' ? (
          <button onClick={next} className="btn !py-1.5">
            {e.label ?? 'Continuar'}
          </button>
        ) : tg ? (
          <button onClick={cancelTg} className="btn-line !py-1.5">
            Cancelar
          </button>
        ) : (
          <button onClick={doForMe} className="link ml-auto shrink-0 text-sm text-fg-3">
            fazer por mim
          </button>
        )}
      </div>

      {/* Diário da partida (desktop) */}
      <div className="mt-8 hidden min-h-0 flex-1 flex-col lg:flex">
        <p className="label border-b border-line pb-1">Diário da partida</p>
        <ul className="scrollbar-thin mt-1 flex min-h-0 flex-1 flex-col-reverse overflow-y-auto pr-1">
          {[...s.log]
            .reverse()
            .slice(0, 16)
            .map((l, k) =>
              l.who === 'sys' ? (
                <li key={s.log.length - k} className="mt-3 text-[0.85rem] font-semibold">
                  {l.t}
                </li>
              ) : (
                <li key={s.log.length - k} className={`flex gap-2 border-b border-line/60 py-1.5 text-[0.9rem] leading-snug ${k > 11 ? 'opacity-50' : ''}`}>
                  <span className={`w-14 shrink-0 text-[0.8rem] ${l.who === 'me' ? 'font-semibold' : 'text-fg-3'}`}>{l.who === 'me' ? 'Você' : 'Oponente'}</span>
                  <span className={l.who === 'me' ? '' : 'text-fg-2'}>{l.t.replace(/^(Você|Oponente):? /, '')}</span>
                </li>
              ),
            )}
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
    <div className="relative flex min-h-0 flex-1 flex-col justify-between gap-1 overflow-hidden mat px-2 pb-1 pt-1 [--cw:min(17.5vw,8.3dvh,calc((100dvh-250px)/6.3))] sm:px-4 md:[--cw:min(10vw,8.6dvh)] lg:[--cw:min(7.4vw,11.2dvh)]">
      <Zone id="opp-area" ctx={ctx} className="flex flex-col gap-1">
        <OppHand s={s} />
        <StatsRow owner="opp" ctx={ctx} />
        <PlayRow owner="opp" ctx={ctx} />
      </Zone>

      <PhaseBar s={s} ctx={ctx} onPass={onPass} passHl={passHl} />

      <Zone id="me-area" ctx={ctx} className="flex flex-col gap-1">
        <PlayRow owner="me" ctx={ctx} />
        <StatsRow owner="me" ctx={ctx} />
      </Zone>
      <Hand ctx={ctx} />
    </div>
  )
}

/** Destaque de marca-texto em volta de uma área */
function Zone({ id, ctx, className = '', children, style }: { id: string; ctx: BoardCtx; className?: string; children: ReactNode; style?: CSSProperties }) {
  const on = ctx.hl.has(id)
  return (
    <div className={`relative rounded ${on ? 'z-10 outline outline-4 outline-offset-2 outline-mark' : ''} ${className}`} style={style}>
      {children}
    </div>
  )
}

function OppHand({ s }: { s: GS }) {
  const hand = inZone(s, 'opp', 'hand')
  return (
    <div className="flex h-[calc(var(--cw)*0.42)] justify-center overflow-visible">
      {hand.map((c, i) => (
        <motion.div key={c.uid} layoutId={c.uid} transition={EASE} className="-mt-[calc(var(--cw)*0.42)] w-[calc(var(--cw)*0.55)]" style={{ marginLeft: i ? 'calc(var(--cw) * -0.2)' : 0 }}>
          <CardBack className="w-full" />
        </motion.div>
      ))}
    </div>
  )
}

function LorePill({ owner, s }: { owner: Owner; s: GS }) {
  const v = s.lore[owner]
  return (
    <div className="flex min-w-0 items-center gap-2 rounded border border-gilt bg-night px-2 py-1">
      <GameIcon k="L" size={14} />
      <motion.span key={v} initial={{ backgroundColor: 'rgba(226,188,98,.55)' }} animate={{ backgroundColor: 'rgba(226,188,98,0)' }} transition={{ duration: 1.2 }} className="rounded-sm px-0.5 text-lg font-bold leading-none tabular-nums">
        {v}
      </motion.span>
      <span className="hidden text-[0.75rem] text-fg-3 sm:inline">de 20</span>
      <div className="hidden h-1 w-14 bg-line sm:block">
        <motion.div className="h-full bg-gold" animate={{ width: `${(v / 20) * 100}%` }} transition={EASE} />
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
      <Zone id={`${owner}-lore`} ctx={ctx}>
        <LorePill owner={owner} s={s} />
      </Zone>
      <Zone id={`${owner}-ink`} ctx={ctx} className="flex min-h-[calc(var(--cw)*0.6)] min-w-0 max-w-[calc(var(--cw)*3.6)] flex-1 items-center gap-1 border border-dashed border-gold/30 px-1.5 py-1">
        <span className="mr-0.5 flex shrink-0 items-center gap-0.5 text-[0.75rem] font-semibold tabular-nums">
          <GameIcon k="I" size={12} />
          {readyInk(s, owner)}
          <span className="font-normal text-fg-3">/{ink.length}</span>
        </span>
        <div className={`flex min-w-0 flex-1 gap-1 ${mine ? '' : 'flex-row-reverse'}`}>
          {ink.map((c) => (
            <motion.div key={c.uid} layoutId={c.uid} transition={EASE} className="w-[calc(var(--cw)*0.36)] shrink-0">
              <CardBack className="w-full" exerted={c.exerted} />
            </motion.div>
          ))}
        </div>
      </Zone>
      <div className="flex-1" />
      <Zone id={`${owner}-discard`} ctx={ctx} className="relative grid h-[calc(var(--cw)*0.62*1.4)] w-[calc(var(--cw)*0.62)] shrink-0 place-items-center border border-dashed border-gold/30">
        {top ? (
          <motion.div key={top.uid} layoutId={top.uid} transition={EASE} className="w-full" onClick={() => ctx.tapCard(top.uid)}>
            <CardImage card={card(s, top.uid)} onClick={null} />
          </motion.div>
        ) : (
          <span className="text-[0.6rem] text-fg-3">descarte</span>
        )}
      </Zone>
      <Zone id={`${owner}-deck`} ctx={ctx} className="relative h-[calc(var(--cw)*0.62*1.4)] w-[calc(var(--cw)*0.62)] shrink-0">
        <div className="absolute inset-0 translate-x-[3px] translate-y-[-3px]">
          <CardBack className="w-full" />
        </div>
        <div className="absolute inset-0">
          <CardBack className="w-full" />
        </div>
        {deck.map((c) => (
          <motion.div key={c.uid} layoutId={c.uid} transition={EASE} className="absolute inset-0">
            <CardBack className="w-full" />
          </motion.div>
        ))}
        <span className="absolute -bottom-1.5 left-1/2 z-10 -translate-x-1/2 rounded-sm bg-gold px-1 text-[0.65rem] font-semibold tabular-nums text-night">{s.deckCount[owner]}</span>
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
      {!play.length && <span className="text-[0.8rem] text-fg-3">{owner === 'me' ? 'sua área de jogo' : 'área de jogo do oponente'}</span>}
      {loose.map((c) => (
        <BoardCard key={c.uid} inst={c} ctx={ctx} />
      ))}
      {locs.map((l) => (
        <div key={l.uid} className="flex items-center gap-1 rounded border border-dashed border-gold/30 p-1">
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

function BoardCard({ inst, ctx }: { inst: Inst; ctx: BoardCtx }) {
  const { s, hl, dimming, fx } = ctx
  const c = card(s, inst.uid)
  const on = hl.has(inst.uid)
  const lunge = fx.find((f) => f.kind === 'lunge' && f.uid === inst.uid)
  const pops = fx.filter((f) => f.uid === inst.uid && f.kind !== 'lunge')
  const width = c.landscape ? 'calc(var(--cw) * 1.4)' : 'var(--cw)'
  const base = inst.under ? card(s, inst.under) : null
  return (
    <motion.div
      layoutId={inst.uid}
      transition={EASE}
      animate={lunge ? { y: [0, lunge.dir! * 36, 0] } : ctx.shake === inst.uid ? { x: [0, -6, 6, -4, 4, 0] } : { y: 0, x: 0 }}
      className={`relative shrink-0 transition-opacity ${dimming && !on ? 'opacity-45' : ''} ${on ? 'z-10' : ''}`}
      style={{ width }}
      data-uid={inst.uid}
      onClick={() => ctx.tapCard(inst.uid)}
    >
      {base && (
        <div className="absolute inset-0 -z-10 -translate-y-[10%] translate-x-[8%]">
          <CardImage card={base} onClick={null} />
        </div>
      )}
      <div className={inst.drying ? 'drying' : ''}>
        <CardImage card={c} exerted={inst.exerted} onClick={null} eager />
      </div>
      {on && <Marker />}
      {ctx.hint === inst.uid && <Hint />}
      {inst.dmg > 0 && (
        <span className="absolute -right-1.5 -top-1.5 z-20 grid h-6 w-6 place-items-center rounded-full border-2 border-night bg-danger text-xs font-bold text-night" aria-label={`${inst.dmg} de dano`}>
          {inst.dmg}
        </span>
      )}
      {inst.drying && <span className="absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-sm border border-gilt bg-night px-1 text-[0.6rem] font-semibold">secando</span>}
      {inst.under && <span className="absolute -left-1.5 -top-1.5 z-20 rounded-sm bg-gold px-1 text-[0.6rem] font-semibold text-night">Shift</span>}
      <AnimatePresence>
        {pops.map((p) => (
          <motion.span
            key={p.id}
            initial={{ y: 0, opacity: 0 }}
            animate={{ y: -40, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.2, 0.7, 0.3, 1] }}
            className={`pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-base font-bold ${p.kind === 'lore' ? 'bg-mark text-night' : 'bg-danger text-night'}`}
          >
            {p.kind === 'lore' ? `+${p.n} lore` : `${p.n} de dano`}
          </motion.span>
        ))}
      </AnimatePresence>
    </motion.div>
  )
}

/** Marca-texto em volta da carta: parado, sem pulsar */
function Marker() {
  return <span className="pointer-events-none absolute -inset-1.5 z-10 rounded-md border-[5px] border-mark" />
}

function Hint() {
  return <span className="pointer-events-none absolute -top-7 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-sm bg-mark px-1.5 py-0.5 text-[0.7rem] font-semibold text-night">toque aqui</span>
}

function PhaseBar({ s, ctx, onPass, passHl }: { s: GS; ctx: BoardCtx; onPass: () => void; passHl: boolean }) {
  const mine = s.active === 'me'
  return (
    <div className="relative z-[2] flex items-center gap-2 border-y border-line px-1 py-1">
      <span className="shrink-0 text-[0.8rem] font-semibold">{s.phase < 0 ? 'Preparação' : mine ? `Seu turno ${s.turn.me}` : 'Turno do oponente'}</span>
      <Zone id="phases" ctx={ctx} className="flex min-w-0 flex-1 items-center justify-center gap-1 px-1 py-0.5 sm:gap-2">
        {PHASES.map((p, i) => (
          <span
            key={p}
            title={p}
            className={`rounded-sm py-0.5 text-[0.72rem] sm:px-1.5 sm:text-[0.8rem] ${s.phase === i ? 'bg-gold px-1.5 font-semibold text-night' : s.phase > i ? 'text-fg-2' : 'text-fg-3/70'}`}
          >
            <span className={s.phase === i ? '' : 'hidden sm:inline'}>{p}</span>
            {s.phase !== i && <span className="sm:hidden">·</span>}
          </span>
        ))}
      </Zone>
      <div className="relative shrink-0">
        <button onClick={onPass} disabled={!mine} className={`rounded border px-2.5 py-1 text-[0.8rem] font-semibold disabled:opacity-30 ${passHl ? 'border-gilt bg-gold text-night' : 'border-fg-3 text-fg-2'}`}>
          Passar turno
        </button>
        {passHl && <Marker />}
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
        const on = hl.has(c.uid)
        return (
          <motion.div
            key={c.uid}
            layoutId={c.uid}
            transition={EASE}
            className={`relative w-[calc(var(--cw)*1.12)] shrink-0 cursor-pointer transition-opacity ${dimming && !on ? 'opacity-45' : ''}`}
            style={{ marginLeft: i ? `calc(var(--cw) * ${hand.length > 5 ? -0.42 : -0.25})` : 0, zIndex: on ? 20 : i, y: on ? -12 : 0 }}
            whileHover={{ y: -14, zIndex: 30 }}
            data-uid={c.uid}
            onClick={() => ctx.tapCard(c.uid)}
          >
            <CardImage card={card(s, c.uid)} onClick={null} eager />
            {on && <Marker />}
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
  useEffect(() => {
    const k = (ev: KeyboardEvent) => ev.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [close])
  const i = s.cards[uid]
  const c = card(s, uid)
  const acts = actionsFor(s, uid)
  const kws = ['Bodyguard', 'Rush', 'Reckless', 'Evasive', 'Challenger', 'Singer', 'Shift', 'Ward', 'Resist', 'Support'].filter((k) => has(c, k))
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.12 } }}
      onClick={close}
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0, transition: { duration: 0.12 } }}
        transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}
        onClick={(ev) => ev.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t border border-line bg-night p-4 sm:rounded sm:p-5"
      >
        <div className="flex gap-4">
          <div className={`${c.landscape ? 'w-44 sm:w-56' : 'w-32 sm:w-44'} shrink-0`}>
            <CardImage card={c} translate={tr} onClick={() => setTr(!tr)} />
            <button onClick={() => setTr(!tr)} aria-pressed={tr} className="btn-line mt-2 w-full justify-center !py-1 text-sm">
              {tr ? 'Ver em inglês' : 'Traduzir'}
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-bold leading-tight">{c.namePt ?? c.name}</p>
            {c.version && <p className="text-fg-2">{c.versionPt ?? c.version}</p>}
            <p className="mt-1 text-sm text-fg-3">
              {TYPE_PT[c.type]} · custo {c.cost} · {c.inkwell ? 'tintável' : 'não tintável'}
            </p>
            {kws.length > 0 && <p className="mt-2 text-sm font-semibold">{kws.join(', ')}</p>}
            {i.drying && <p className="mt-2 text-sm">Secando: entrou neste turno.</p>}
            {i.dmg > 0 && <p className="mt-1 text-sm text-danger">Dano: {i.dmg}</p>}
            <div className="mt-2 hidden space-y-1 text-sm leading-relaxed text-fg-2 sm:block">
              {c.pt.slice(0, 2).map((l, k) => (
                <p key={k}>
                  <Icons text={l} />
                </p>
              ))}
            </div>
          </div>
        </div>
        {acts.length > 0 && (
          <div className="mt-4 divide-y divide-line border-y border-line">
            {acts.map((a) => {
              const r = whyNot(s, a.kind, uid)
              const isExp = expected && 'uid' in expected && expected.uid === uid && expected.kind === a.kind
              return (
                <button key={a.kind} onClick={() => onAction(a.kind, uid)} className={`flex w-full items-baseline justify-between gap-3 px-1 py-3 text-left ${r && !isExp ? 'text-fg-3' : ''}`}>
                  <span className={`font-semibold ${isExp ? 'mark' : ''}`}>
                    <Icons text={a.label} />
                  </span>
                  {r && !isExp && <span className="max-w-[55%] text-right text-[0.8rem] leading-tight">{r}</span>}
                </button>
              )
            })}
          </div>
        )}
        <button onClick={close} className="mt-3 w-full py-2 text-sm text-fg-2">
          Fechar
        </button>
      </motion.div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
function Victory({ s, restart }: { s: GS; restart: () => void }) {
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
      <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }} className="w-full max-w-md rounded border border-line bg-night p-6 sm:p-8">
        <h2 className="text-3xl font-bold">Você venceu, {s.lore.me} a {s.lore.opp}</h2>
        <p className="mt-2 text-fg-2">Isso é uma partida de Lorcana. O que você usou:</p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {['Tinta: uma carta com anel por turno', 'Quem acabou de entrar está secando', 'Missão: exaure e ganha lore', 'Só personagem exaurido pode ser desafiado', 'Canções, Shift e locais'].map((t) => (
            <li key={t} className="py-2">
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link to="/produtos" className="btn">
            Escolher um deck inicial
          </Link>
          <Link to="/regras" className="link">
            Ler as regras completas
          </Link>
          <button onClick={restart} className="link text-fg-2">
            Jogar de novo
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
