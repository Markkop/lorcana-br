import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { CardImage } from '../components/CardView'
import { Icons } from '../components/RichText'
import { GameIcon } from '../components/Icons'
import { CardBack } from '../components/CardBack'
import { InkMark } from '../components/Layout'
import { TYPE_PT } from '../lib/cards'
import {
  actionsFor,
  apply,
  card,
  has,
  initial,
  inZone,
  PHASES,
  readyInk,
  singerValue,
  whyNot,
  type GS,
  type Inst,
  type Op,
  type Owner,
} from './engine'
import { CHAPTERS, expectOps, STEPS, type Expect } from './script'

/* ------------------------------------------------------------------ */
/* Estado: reconstrução determinística                                 */
/* ------------------------------------------------------------------ */
const expandOps = (ops: Op[]): Op[] =>
  ops.flatMap((o) =>
    o.op === 'draw' && (o.n ?? 1) > 1
      ? Array.from({ length: o.n! }, () => ({ op: 'draw', who: o.who }) as Op)
      : [o],
  )

function replay(i: number, withAuto: boolean): GS {
  let s = initial()
  for (let k = 0; k < i; k++)
    for (const o of [...(STEPS[k].auto ?? []), ...expectOps(STEPS[k].expect)]) s = apply(s, o)
  if (withAuto && STEPS[i]) for (const o of STEPS[i].auto ?? []) s = apply(s, o)
  return s
}

const DELAY: Record<Op['op'], number> = {
  turn: 600,
  phase: 320,
  draw: 150,
  returnDeck: 680,
  ink: 550,
  play: 650,
  quest: 880,
  challenge: 900,
  cleanup: 750,
  sing: 900,
  shift: 800,
  move: 800,
  lore: 700,
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const EASE = { duration: 0.34, ease: [0.2, 0.7, 0.3, 1] as const }

type Fx = { id: number; kind: 'lore' | 'dmg' | 'lunge'; uid: string; n?: number; dir?: number }
type Targeting = {
  kind: 'challenge' | 'sing' | 'shift' | 'move'
  uid: string
  stage: 'target' | 'singer' | 'base' | 'loc'
  singer?: string
}

/* ------------------------------------------------------------------ */
export default function Tutorial() {
  const [idx, setIdx] = useState(0)
  const [s, setS] = useState<GS>(() => replay(0, true))
  const [busy, setBusy] = useState(false)
  const [fx, setFx] = useState<Fx[]>([])
  const [sheet, setSheet] = useState<string | null>(null)
  const [tg, setTg] = useState<Targeting | null>(null)
  const [mulliganSel, setMulliganSel] = useState(false)
  const [shuffling, setShuffling] = useState(false)
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'bad' | 'info'; id: number } | null>(null)
  const [shake, setShake] = useState<string | null>(null)
  const [won, setWon] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const token = useRef(0)
  const sRef = useRef(s)
  sRef.current = s

  const step = STEPS[idx]
  useEffect(() => {
    document.title = 'Aprender jogando · Lorcana BR'
  }, [])

  const say = useCallback((msg: string, kind: 'ok' | 'bad' | 'info' = 'info') => {
    setToast({ msg, kind, id: Date.now() })
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2400)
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
      if (o.op === 'returnDeck') {
        setShuffling(true)
        setTimeout(() => setShuffling(false), 850)
      }
      sRef.current = after
      setS(after)
      if (add.length) {
        setFx((f) => [...f, ...add])
        setTimeout(() => setFx((f) => f.filter((x) => !add.includes(x))), 1250)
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
      setMulliganSel(false)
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
    setMulliganSel(false)
    setShuffling(false)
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
      setMulliganSel(false)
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

  /* Atalho de teclado: Enter/Seta avança passos informativos ou confirma Mulligan; Esc cancela alvo */
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (sheet || won) return
      if (ev.key === 'Escape' && tg) {
        setTg(null)
        return
      }
      if (document.activeElement?.tagName === 'BUTTON' || document.activeElement?.tagName === 'A') return
      if (!busy && e?.kind === 'next' && (ev.key === 'Enter' || ev.key === 'ArrowRight')) {
        ev.preventDefault()
        enter(idx + 1)
      } else if (!busy && e?.kind === 'mulligan' && mulliganSel && ev.key === 'Enter') {
        ev.preventDefault()
        complete(e)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, won, tg, busy, e, mulliganSel, enter, complete, idx])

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
      return say('Siga o destaque do guia primeiro.', 'info')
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
      if (tg.kind === 'challenge' && s.cards[uid].owner === 'opp' && !s.cards[uid].exerted)
        return say(`${c.namePt ?? c.name} está pronto. Só exauridos podem ser desafiados.`, 'bad')
      if (tg.stage === 'singer' && singerValue(c) < card(s, tg.uid).cost)
        return say(`Custo ${c.cost} é menor que o da canção.`, 'bad')
      return say('Toque na carta destacada.', 'info')
    }
    if (e.kind === 'sing' && tg.stage === 'singer') return setTg({ ...tg, stage: 'target', singer: uid })
    complete(e)
  }

  const onTapCard = (uid: string) => {
    if (busy) return
    if (tg) return onTarget(uid)
    if (e?.kind === 'mulligan') {
      if (uid === e.uid) {
        setMulliganSel((v) => !v)
        return
      }
      const inst = s.cards[uid]
      if (inst?.owner === 'me' && inst.zone === 'hand') {
        say('Boa carta inicial. Marque o Hades (custo 7).', 'info')
        return
      }
    }
    setSheet(uid)
  }

  const onPass = () => {
    if (busy || !e) return
    if (s.active !== 'me') return
    if (e.kind === 'pass') return complete(e)
    say('Faça primeiro a jogada destacada.', 'info')
  }

  const doForMe = () => {
    if (!e || busy) return
    if (e.kind === 'quest' && e.fail) return onAction('quest', e.uid)
    complete(e)
  }

  /* ---------- destaques ---------- */
  const hlIds = useMemo(() => {
    if (tg) {
      const t = tgExpected()
      return t ? [t] : []
    }
    return step?.hl ?? []
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, tg, e])

  const hl = useMemo(() => new Set(hlIds), [hlIds])
  const dimming = hl.size > 0 && !busy

  const ctx: BoardCtx = {
    s,
    hl,
    dimming,
    fx,
    shake,
    tapCard: onTapCard,
    hint: !tg && !sheet && !busy ? expectsCard : null,
    targeting: !!tg,
    mulliganUid: e?.kind === 'mulligan' && mulliganSel ? e.uid : null,
    shuffling,
  }

  return (
    <div
      data-step={idx}
      data-busy={busy ? 1 : 0}
      data-expect={JSON.stringify(e ?? null)}
      className="fixed inset-0 flex flex-col overflow-hidden bg-night text-fg"
    >
      <TopBar idx={idx} jump={jump} />

      <div ref={stageRef} className="tabletop relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <LayoutGroup>
          <Board ctx={ctx} onPass={onPass} passHl={hl.has('pass')} />
        </LayoutGroup>

        <CoachCallout
          stageRef={stageRef}
          idx={idx}
          hlIds={hlIds}
          busy={busy}
          hidden={!!sheet || won}
          next={() => enter(idx + 1)}
          back={() => idx > 0 && jump(idx - 1)}
          doForMe={doForMe}
          tg={tg}
          cancelTg={() => setTg(null)}
          mulliganSel={mulliganSel}
          confirmMulligan={() => e && complete(e)}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className={`pointer-events-none fixed left-1/2 top-[44%] z-[60] max-w-[min(90vw,360px)] -translate-x-1/2 rounded-md border bg-night/95 px-4 py-2.5 text-center text-[0.92rem] font-semibold shadow-[0_14px_34px_rgb(0_0_0/.85)] ${
                toast.kind === 'bad'
                  ? 'border-danger text-danger'
                  : toast.kind === 'ok'
                    ? 'border-gold text-gold-2'
                    : 'border-gilt text-fg'
              }`}
            >
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {sheet && <CardSheet s={s} uid={sheet} close={() => setSheet(null)} onAction={onAction} expected={e} />}
      </AnimatePresence>
      <AnimatePresence>{won && <Victory s={s} restart={() => jump(0)} />}</AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Barra superior compacta                                              */
/* ------------------------------------------------------------------ */
function TopBar({ idx, jump }: { idx: number; jump: (i: number) => void }) {
  const chapter = STEPS[Math.min(idx, STEPS.length - 1)].chapter
  return (
    <header className="z-30 shrink-0 border-b border-gilt/50 bg-night">
      <div className="flex h-10 items-center gap-3 px-3 sm:px-4">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 font-display text-[0.9rem] font-bold text-gold-2"
          aria-label="Lorcana BR, página inicial"
        >
          <InkMark size={20} />
          <span className="hidden sm:inline">Lorcana BR</span>
        </Link>
        <nav className="scrollbar-thin flex min-w-0 flex-1 gap-3.5 overflow-x-auto text-[0.82rem]" aria-label="Capítulos">
          {CHAPTERS.map((c) => {
            const first = STEPS.findIndex((x) => x.chapter === c)
            const active = c === chapter
            return (
              <button
                key={c}
                onClick={() => jump(first)}
                aria-current={active ? 'step' : undefined}
                className={`shrink-0 whitespace-nowrap py-1 transition-colors ${
                  active
                    ? 'font-semibold text-gold-2 underline decoration-gold decoration-2 underline-offset-[5px]'
                    : 'text-fg-3 hover:text-fg'
                }`}
              >
                {c}
              </button>
            )
          })}
        </nav>
        <span className="hidden shrink-0 text-[0.76rem] tabular-nums text-fg-3 md:inline">
          {Math.min(idx + 1, STEPS.length)}/{STEPS.length}
        </span>
        <Link to="/regras" className="hidden shrink-0 text-[0.82rem] text-fg-2 hover:text-gold-2 sm:block">
          Regras
        </Link>
      </div>
      <div className="h-[2px] bg-night-2">
        <motion.div
          className="h-full bg-gold"
          animate={{ width: `${(Math.min(idx, STEPS.length) / STEPS.length) * 100}%` }}
          transition={EASE}
        />
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Balão contextual ancorado perto da área destacada                    */
/* ------------------------------------------------------------------ */
type CalloutPos = {
  left: number
  top: number
  arrow: 'top' | 'bottom' | null
  arrowX: number
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function CoachCallout({
  stageRef,
  idx,
  hlIds,
  busy,
  hidden,
  next,
  back,
  doForMe,
  tg,
  cancelTg,
  mulliganSel,
  confirmMulligan,
}: {
  stageRef: RefObject<HTMLDivElement | null>
  idx: number
  hlIds: string[]
  busy: boolean
  hidden: boolean
  next: () => void
  back: () => void
  doForMe: () => void
  tg: Targeting | null
  cancelTg: () => void
  mulliganSel: boolean
  confirmMulligan: () => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<CalloutPos | null>(null)
  const step = STEPS[idx]
  const visible = !!step && !busy && !hidden
  const hlKey = hlIds.join(',')

  const measure = useCallback(() => {
    const stage = stageRef.current
    const box = boxRef.current
    if (!stage || !box || !visible) return

    const sr = stage.getBoundingClientRect()
    const W = sr.width
    const H = sr.height
    const bw = box.offsetWidth || Math.min(W - 20, 340)
    const bh = box.offsetHeight || 104
    const PAD = 10
    const GAP = 16

    const rects = hlIds
      .map((id) => {
        const safe = id.replace(/"/g, '\\"')
        return stage.querySelector<HTMLElement>(`[data-uid="${safe}"], [data-zone="${safe}"]`)
      })
      .filter((el): el is HTMLElement => !!el)
      .map((el) => {
        const b = el.getBoundingClientRect()
        return {
          left: b.left - sr.left,
          right: b.right - sr.left,
          top: b.top - sr.top,
          bottom: b.bottom - sr.top,
          cx: (b.left + b.right) / 2 - sr.left,
          cy: (b.top + b.bottom) / 2 - sr.top,
        }
      })

    if (rects.length === 0) {
      setPos({
        left: clamp((W - bw) / 2, PAD, W - bw - PAD),
        top: clamp((H - bh) / 2, PAD, H - bh - PAD),
        arrow: null,
        arrowX: bw / 2,
      })
      return
    }

    // Dois ou mais alvos em metades opostas: posiciona entre eles sem cobrir nenhum
    if (rects.length >= 2) {
      const sorted = [...rects].sort((a, b) => a.cy - b.cy)
      const upper = sorted[0]
      const lower = sorted[sorted.length - 1]
      const gap = lower.top - upper.bottom
      const spansHalves = upper.cy < H * 0.45 && lower.cy > H * 0.55

      if (gap >= bh + 14) {
        const midX = (upper.cx + lower.cx) / 2
        setPos({
          left: clamp(midX - bw / 2, PAD, W - bw - PAD),
          top: clamp(upper.bottom + (gap - bh) / 2, PAD, H - bh - PAD),
          arrow: null,
          arrowX: bw / 2,
        })
        return
      }

      if (spansHalves && hlIds.includes('opp-area') && hlIds.includes('me-area')) {
        setPos({
          left: clamp((W - bw) / 2, PAD, W - bw - PAD),
          top: clamp((upper.bottom + lower.top) / 2 - bh / 2, PAD, H - bh - PAD),
          arrow: null,
          arrowX: bw / 2,
        })
        return
      }
    }

    // Alvo único ou alvos agrupados na mesma metade
    const target =
      rects.length === 1
        ? rects[0]
        : {
            left: Math.min(...rects.map((r) => r.left)),
            right: Math.max(...rects.map((r) => r.right)),
            top: Math.min(...rects.map((r) => r.top)),
            bottom: Math.max(...rects.map((r) => r.bottom)),
            cx: rects.reduce((acc, r) => acc + r.cx, 0) / rects.length,
            cy: rects.reduce((acc, r) => acc + r.cy, 0) / rects.length,
          }

    const spaceAbove = target.top - PAD - GAP
    const spaceBelow = H - target.bottom - PAD - GAP

    // Se o alvo está na metade inferior, prefere acima; na superior, prefere abaixo
    let placeAbove = target.cy >= H * 0.46
    if (placeAbove && spaceAbove < bh && spaceBelow >= bh) placeAbove = false
    else if (!placeAbove && spaceBelow < bh && spaceAbove >= bh) placeAbove = true
    else if (spaceAbove < bh && spaceBelow < bh) placeAbove = spaceAbove >= spaceBelow

    const left = clamp(target.cx - bw / 2, PAD, W - bw - PAD)
    const top = placeAbove
      ? clamp(target.top - bh - GAP, PAD, H - bh - PAD)
      : clamp(target.bottom + GAP, PAD, H - bh - PAD)
    const arrowX = clamp(target.cx - left, 18, bw - 18)

    setPos({
      left,
      top,
      arrow: placeAbove ? 'bottom' : 'top',
      arrowX,
    })
  }, [stageRef, hlIds, visible])

  useLayoutEffect(() => {
    if (!visible) return
    measure()
    const t1 = setTimeout(measure, 90)
    const t2 = setTimeout(measure, 380)
    const ro = new ResizeObserver(() => measure())
    if (stageRef.current) ro.observe(stageRef.current)
    if (boxRef.current) ro.observe(boxRef.current)
    window.addEventListener('resize', measure)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure, visible, idx, hlKey, tg?.stage, mulliganSel, stageRef])

  if (!visible || !step) return null
  const e = step.expect
  const tgText =
    tg &&
    (tg.stage === 'target'
      ? tg.kind === 'sing'
        ? 'Escolha o alvo da canção.'
        : 'Escolha quem desafiar.'
      : tg.stage === 'singer'
        ? 'Quem vai cantar?'
        : tg.stage === 'base'
          ? 'Sobre qual personagem?'
          : 'Para qual local?')

  const mulliganReady = e.kind === 'mulligan' && mulliganSel

  return (
    <motion.div
      ref={boxRef}
      data-callout="1"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{
        opacity: pos ? 1 : 0,
        scale: 1,
        x: pos?.left ?? 0,
        y: pos?.top ?? 0,
      }}
      transition={{
        opacity: { duration: 0.16 },
        scale: { duration: 0.16 },
        x: { duration: 0.22, ease: [0.2, 0.7, 0.3, 1] },
        y: { duration: 0.22, ease: [0.2, 0.7, 0.3, 1] },
      }}
      style={{ position: 'absolute', left: 0, top: 0 }}
      className="z-40 w-[min(calc(100%-20px),340px)] rounded-[8px] border border-gold/80 bg-night/96 px-3.5 py-2.5 shadow-[0_16px_38px_rgb(0_0_0/.88),0_0_0_1px_rgb(226_188_98/.18)] sm:w-[min(calc(100%-24px),368px)] sm:px-4 sm:py-3"
    >
      {/* Ponteiro dourado voltado para a área destacada */}
      {pos?.arrow === 'bottom' && (
        <span
          aria-hidden
          style={{ left: pos.arrowX }}
          className="pointer-events-none absolute -bottom-[6px] h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-gold/80 bg-night"
        />
      )}
      {pos?.arrow === 'top' && (
        <span
          aria-hidden
          style={{ left: pos.arrowX }}
          className="pointer-events-none absolute -top-[6px] h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-gold/80 bg-night"
        />
      )}

      <p className="text-[0.88rem] font-semibold leading-snug text-fg sm:text-[0.95rem]">
        <Icons text={tgText ?? step.say} />
      </p>
      {step.note && !tg && (
        <p className="mt-1 text-[0.78rem] leading-snug text-fg-2 sm:text-[0.84rem]">
          <Icons text={step.note} />
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line/60 pt-2">
        <button
          onClick={back}
          disabled={idx === 0}
          aria-label="Passo anterior"
          className="rounded border border-line bg-night-2 px-2 py-1 text-[0.76rem] text-fg-2 transition-colors hover:border-fg-3 hover:text-fg disabled:opacity-25 sm:px-2.5"
        >
          Voltar
        </button>

        <div className="flex items-center gap-2">
          {e.kind === 'next' ? (
            <button onClick={next} className="btn !px-3.5 !py-1 text-[0.82rem] sm:!px-4 sm:!py-1.5 sm:text-[0.86rem]">
              {e.label ?? 'Continuar'}
            </button>
          ) : mulliganReady ? (
            <button
              onClick={confirmMulligan}
              className="btn !px-3.5 !py-1 text-[0.82rem] sm:!px-4 sm:!py-1.5 sm:text-[0.86rem]"
            >
              Trocar (1)
            </button>
          ) : tg ? (
            <button onClick={cancelTg} className="btn-line !px-2.5 !py-1 text-[0.8rem]">
              Cancelar
            </button>
          ) : (
            <button onClick={doForMe} className="btn-line !px-2.5 !py-1 text-[0.78rem] text-fg-2">
              Fazer por mim
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Mesa 3D e Tapete de Neoprene                                         */
/* ------------------------------------------------------------------ */
type BoardCtx = {
  s: GS
  hl: Set<string>
  dimming: boolean
  fx: Fx[]
  shake: string | null
  tapCard: (uid: string) => void
  hint: string | null
  targeting: boolean
  mulliganUid: string | null
  shuffling: boolean
}

function Board({ ctx, onPass, passHl }: { ctx: BoardCtx; onPass: () => void; passHl: boolean }) {
  const { s } = ctx
  return (
    <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between px-1.5 pb-1 pt-1 [--cw:min(19vw,10.2dvh,calc((100dvh-140px)/5.2))] sm:px-4 md:[--cw:min(11.5vw,11.2dvh,calc((100dvh-125px)/5.15))] lg:[--cw:min(9.4vw,12dvh,calc((100dvh-115px)/5.1))]">
      {/* Palco 3D com a mão do oponente sobreposta à borda superior do tapete */}
      <div className="relative flex min-h-0 w-full max-w-[1120px] flex-1 flex-col items-center justify-center px-1 sm:px-3">
        <OppHand s={s} />
        <div className="playmat-stage relative z-10 w-full">
          <div className="playmat flex w-full flex-col justify-between gap-1.5 px-2.5 pb-2 pt-4 sm:gap-2 sm:px-5 sm:pb-3 sm:pt-5">
            <PlaymatEtching />

            {/* Metade do oponente */}
            <Zone id="opp-area" ctx={ctx} className="relative z-[1] flex flex-col gap-1 sm:gap-1.5">
              <StatsRow owner="opp" ctx={ctx} />
              <PlayRow owner="opp" ctx={ctx} />
            </Zone>

            {/* Linha central gravada no tapete + fases + moeda de turno */}
            <CenterRail s={s} ctx={ctx} onPass={onPass} passHl={passHl} />

            {/* Sua metade */}
            <Zone id="me-area" ctx={ctx} className="relative z-[1] flex flex-col gap-1 sm:gap-1.5">
              <PlayRow owner="me" ctx={ctx} />
              <StatsRow owner="me" ctx={ctx} />
            </Zone>
          </div>
        </div>
      </div>

      {/* Sua mão em leque curvo à frente do tapete */}
      <Hand ctx={ctx} />
    </div>
  )
}

/** Gravação dourada no tecido do tapete: cantoneiras e rosa-dos-ventos hexagonal */
function PlaymatEtching() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[12px]" aria-hidden>
      {/* Cantoneiras hexagonais */}
      <svg className="absolute left-2.5 top-2.5 h-6 w-6 text-gold/25 sm:h-8 sm:w-8" viewBox="0 0 32 32">
        <path d="M2 18V6l4-4h12" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M6 6h4v4H6z" fill="currentColor" opacity="0.45" />
      </svg>
      <svg className="absolute right-2.5 top-2.5 h-6 w-6 -scale-x-100 text-gold/25 sm:h-8 sm:w-8" viewBox="0 0 32 32">
        <path d="M2 18V6l4-4h12" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M6 6h4v4H6z" fill="currentColor" opacity="0.45" />
      </svg>
      <svg className="absolute bottom-2.5 left-2.5 h-6 w-6 -scale-y-100 text-gold/25 sm:h-8 sm:w-8" viewBox="0 0 32 32">
        <path d="M2 18V6l4-4h12" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M6 6h4v4H6z" fill="currentColor" opacity="0.45" />
      </svg>
      <svg className="absolute bottom-2.5 right-2.5 h-6 w-6 -scale-100 text-gold/25 sm:h-8 sm:w-8" viewBox="0 0 32 32">
        <path d="M2 18V6l4-4h12" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M6 6h4v4H6z" fill="currentColor" opacity="0.45" />
      </svg>

      {/* Marca d'água central do Grande Iluminário no tecido */}
      <svg
        viewBox="0 0 220 220"
        className="absolute left-1/2 top-1/2 w-[150px] -translate-x-1/2 -translate-y-1/2 text-gold/[0.08] sm:w-[220px]"
      >
        <path d="M110 10 196 60v100l-86 50-86-50V60z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M110 28 180 69v82l-70 41-70-41V69z" fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 4" />
        <circle cx="110" cy="110" r="36" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M110 82c12 14 18 22 18 30a18 18 0 0 1-36 0c0-8 6-16 18-30z" fill="currentColor" opacity="0.55" />
      </svg>
    </div>
  )
}

/** Destaque de guia em volta de uma zona do tapete */
function Zone({
  id,
  ctx,
  className = '',
  children,
  style,
}: {
  id: string
  ctx: BoardCtx
  className?: string
  children: ReactNode
  style?: CSSProperties
}) {
  const on = ctx.hl.has(id)
  return (
    <div
      data-zone={id}
      className={`relative rounded-lg transition-shadow ${on ? 'z-20 hl-halo' : ''} ${className}`}
      style={style}
    >
      {children}
    </div>
  )
}

/** Mão do oponente em leque invertido sobreposta à borda superior do tapete */
function OppHand({ s }: { s: GS }) {
  const hand = inZone(s, 'opp', 'hand')
  const mid = (hand.length - 1) / 2
  return (
    <div
      data-zone="opp-hand"
      className="pointer-events-none relative z-30 -mb-5 flex h-[calc(var(--cw)*0.54)] shrink-0 items-start justify-center overflow-visible sm:-mb-6"
    >
      {hand.map((c, i) => {
        const offset = i - mid
        return (
          <motion.div
            key={c.uid}
            layoutId={c.uid}
            transition={EASE}
            className="w-[calc(var(--cw)*0.62)] origin-top drop-shadow-[0_10px_14px_rgb(0_0_0/.85)]"
            style={{
              marginLeft: i ? 'calc(var(--cw) * -0.24)' : 0,
              rotate: `${-offset * 2.8}deg`,
              y: Math.max(0, 6 - Math.abs(offset) * 1.4),
            }}
          >
            <CardBack className="w-full" />
          </motion.div>
        )
      })}
    </div>
  )
}

/** Marcador físico de Lore (0 a 20) com trilha gravada e ficha 3D deslizante */
function LoreTracker({ owner, s }: { owner: Owner; s: GS }) {
  const v = s.lore[owner]
  const mine = owner === 'me'
  const pct = Math.min(100, (v / 20) * 100)
  const inks = mine ? ['var(--color-amber)', 'var(--color-sapphire)'] : ['var(--color-ruby)', 'var(--color-steel)']

  return (
    <div className="token-3d flex items-center gap-2 rounded-lg border border-gilt/80 bg-gradient-to-b from-[#1a234a] to-[#0d1229] px-2 py-1 sm:gap-2.5 sm:px-2.5 sm:py-1.5">
      {/* Ficha hexagonal 3D com valor de Lore */}
      <div className="relative grid h-8 w-8 shrink-0 place-items-center sm:h-9 sm:w-9">
        <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full drop-shadow-[0_2px_3px_rgb(0_0_0/.7)]" aria-hidden>
          <path
            d="M20 2 36 11v18L20 38 4 29V11z"
            fill={mine ? '#2b2416' : '#261420'}
            stroke={mine ? 'var(--color-gold)' : '#c76878'}
            strokeWidth="2"
          />
        </svg>
        <motion.span
          key={v}
          initial={{ scale: 1.35, color: '#ffd95a' }}
          animate={{ scale: 1, color: mine ? '#f3dc9f' : '#f2d8dc' }}
          transition={{ duration: 0.45 }}
          className="relative z-10 font-serif text-[0.95rem] font-bold leading-none tabular-nums sm:text-[1.08rem]"
        >
          {v}
        </motion.span>
      </div>

      {/* Trilha física 0 -> 20 */}
      <div className="hidden flex-col gap-1 sm:flex">
        <div className="flex items-center justify-between gap-2 text-[0.66rem] uppercase tracking-[0.08em] text-fg-3">
          <span className="flex items-center gap-1 font-semibold text-fg-2">
            <GameIcon k="L" size={11} className="text-gold" />
            <span>Lore</span>
          </span>
          <span className="flex items-center gap-1">
            {inks.map((c, k) => (
              <span key={k} className="swatch !h-[0.52rem] !w-[0.52rem]" style={{ background: c }} />
            ))}
          </span>
        </div>

        <div className="relative h-2.5 w-24 rounded-full border border-gilt/50 bg-[#080c1c] p-[2px] shadow-[inset_0_1px_3px_rgb(0_0_0/.8)] md:w-28">
          {/* Marcações de 5 em 5 */}
          <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-gold/20" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-gold/25" />
          <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-gold/20" />

          {/* Barra preenchida */}
          <motion.div
            className={`h-full rounded-full ${mine ? 'bg-gradient-to-r from-gold-3 to-gold' : 'bg-gradient-to-r from-[#7e1a2b] to-[#d9586d]'}`}
            animate={{ width: `${pct}%` }}
            transition={EASE}
          />

          {/* Pino 3D deslizante */}
          <motion.span
            className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] border shadow-[0_2px_4px_rgb(0_0_0/.85)] ${
              mine
                ? 'border-[#fff2c6] bg-gradient-to-br from-[#f7e2a0] to-[#b88628]'
                : 'border-[#f7cbd2] bg-gradient-to-br from-[#ef7286] to-[#981c30]'
            }`}
            animate={{ left: `${Math.max(5, Math.min(95, pct))}%` }}
            transition={EASE}
          />
        </div>
      </div>

      {/* Mobile: apenas símbolo compacto */}
      <span className="flex items-center gap-0.5 text-[0.68rem] text-fg-3 sm:hidden">
        <GameIcon k="L" size={11} className="text-gold" />
        <span>/20</span>
      </span>
    </div>
  )
}

/** Fileira de mesa: Lore, Tinteiro, Descarte e Baralho 3D (espelhado para o oponente) */
function StatsRow({ owner, ctx }: { owner: Owner; ctx: BoardCtx }) {
  const { s, shuffling } = ctx
  const ink = inZone(s, owner, 'ink')
  const deck = inZone(s, owner, 'deck').slice(0, 6)
  const discard = inZone(s, owner, 'discard')
  const top = discard[discard.length - 1]
  const mine = owner === 'me'
  const ready = readyInk(s, owner)

  return (
    <div className={`relative z-[1] flex items-center gap-2 sm:gap-3 ${mine ? '' : 'flex-row-reverse'}`}>
      {/* Contador físico de Lore */}
      <Zone id={`${owner}-lore`} ctx={ctx} className="shrink-0">
        <LoreTracker owner={owner} s={s} />
      </Zone>

      {/* Tinteiro gravado no tapete */}
      <Zone
        id={`${owner}-ink`}
        ctx={ctx}
        className="mat-slot relative flex min-h-[calc(var(--cw)*0.56)] min-w-0 max-w-[calc(var(--cw)*4.1)] flex-1 items-center gap-1.5 px-2 py-1"
      >
        {/* Etiqueta gravada sutil quando vazio */}
        {ink.length === 0 && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center font-display text-[0.6rem] uppercase tracking-[0.22em] text-gold/25 sm:text-[0.68rem]">
            Tinteiro
          </span>
        )}

        {/* Ficha de tinta pronta/total */}
        <div
          className="token-3d relative z-10 flex shrink-0 items-center gap-1 rounded border border-gilt/80 bg-[#121936] px-1.5 py-0.5 text-[0.74rem] font-bold tabular-nums text-gold-2"
          title={`${ready} tinta(s) pronta(s) de ${ink.length}`}
        >
          <GameIcon k="I" size={12} className="text-gold" />
          <span>{ready}</span>
          <span className="font-normal text-fg-3">/{ink.length}</span>
        </div>

        {/* Cartas viradas para baixo no tinteiro */}
        <div className={`relative z-10 flex min-w-0 flex-1 items-center gap-1 ${mine ? '' : 'flex-row-reverse'}`}>
          {ink.map((c) => (
            <motion.div
              key={c.uid}
              layoutId={c.uid}
              transition={EASE}
              className="w-[calc(var(--cw)*0.34)] shrink-0 drop-shadow-[0_3px_4px_rgb(0_0_0/.75)]"
            >
              <CardBack className="w-full" exerted={c.exerted} />
            </motion.div>
          ))}
        </div>
      </Zone>

      <div className="hidden flex-1 sm:block" />

      {/* Pilha de Descarte gravada */}
      <Zone
        id={`${owner}-discard`}
        ctx={ctx}
        className="mat-slot relative grid h-[calc(var(--cw)*0.58*1.4)] w-[calc(var(--cw)*0.58)] shrink-0 place-items-center"
      >
        {top ? (
          <div className="relative h-full w-full">
            {discard.length > 1 && (
              <div className="pointer-events-none absolute inset-0 rotate-[-5deg] opacity-65">
                <CardImage card={card(s, discard[discard.length - 2].uid)} onClick={null} />
              </div>
            )}
            <motion.div
              key={top.uid}
              layoutId={top.uid}
              transition={EASE}
              className="card-on-mat relative z-10 h-full w-full cursor-pointer rotate-[2deg]"
              onClick={() => ctx.tapCard(top.uid)}
            >
              <CardImage card={card(s, top.uid)} onClick={null} />
            </motion.div>
          </div>
        ) : (
          <span className="font-display text-[0.52rem] uppercase tracking-[0.12em] text-gold/25">Descarte</span>
        )}
      </Zone>

      {/* Baralho 3D com espessura física de pilha de cartas */}
      <Zone
        id={`${owner}-deck`}
        ctx={ctx}
        className="relative h-[calc(var(--cw)*0.58*1.4)] w-[calc(var(--cw)*0.58)] shrink-0"
      >
        <motion.div
          animate={
            mine && shuffling
              ? { x: [0, -5, 5, -3, 3, 0], rotate: [0, -3.5, 3.5, -2, 0] }
              : { x: 0, rotate: 0 }
          }
          transition={{ duration: 0.45, ease: [0.2, 0.7, 0.3, 1] }}
          className="deck-stack relative h-full w-full -translate-y-[3px]"
        >
          <CardBack className="w-full" />
          {deck.map((c) => (
            <motion.div key={c.uid} layoutId={c.uid} transition={EASE} className="absolute inset-0">
              <CardBack className="w-full" />
            </motion.div>
          ))}
        </motion.div>
        <span className="token-3d absolute -bottom-1.5 -right-1.5 z-10 grid min-w-[20px] place-items-center rounded-full border border-gold-2/70 bg-night px-1 py-0.5 text-[0.62rem] font-bold leading-none tabular-nums text-gold-2">
          {s.deckCount[owner]}
        </span>
      </Zone>
    </div>
  )
}

/** Campo de jogo de personagens e locais */
function PlayRow({ owner, ctx }: { owner: Owner; ctx: BoardCtx }) {
  const { s } = ctx
  const play = inZone(s, owner, 'play')
  const locs = play.filter((c) => card(s, c.uid).type === 'Location')
  const loose = play.filter((c) => card(s, c.uid).type !== 'Location' && !c.at)

  return (
    <div className="relative flex min-h-[calc(var(--cw)*1.42)] items-center justify-center gap-[calc(var(--cw)*0.16)] px-1 py-0.5">
      {loose.map((c) => (
        <BoardCard key={c.uid} inst={c} ctx={ctx} />
      ))}
      {locs.map((l) => {
        const guests = play.filter((c) => c.at === l.uid)
        return (
          <div
            key={l.uid}
            className="flex items-center gap-1.5 rounded-lg border border-gold/25 bg-[#080d22]/45 p-1 shadow-[inset_0_0_12px_rgb(0_0_0/.4)]"
          >
            <BoardCard inst={l} ctx={ctx} />
            {guests.map((c) => (
              <BoardCard key={c.uid} inst={c} ctx={ctx} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

/** Carta física apoiada sobre o tapete, com fichas 3D de dano e tinta úmida */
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
      animate={
        lunge
          ? { y: [0, lunge.dir! * 38, 0], scale: [1, 1.09, 1] }
          : ctx.shake === inst.uid
            ? { x: [0, -6, 6, -4, 4, 0] }
            : { y: on ? -5 : 0, x: 0, scale: on ? 1.03 : 1 }
      }
      whileHover={{ y: -7, scale: 1.05 }}
      className={`card-on-mat relative shrink-0 cursor-pointer transition-opacity ${dimming && !on ? 'opacity-45' : ''} ${on ? 'z-20' : 'z-10'}`}
      style={{ width }}
      data-uid={inst.uid}
      onClick={() => ctx.tapCard(inst.uid)}
    >
      {/* Carta base por baixo (Shift) */}
      {base && (
        <div className="pointer-events-none absolute inset-0 -z-10 -translate-y-[9%] translate-x-[9%] opacity-90 drop-shadow-[0_4px_6px_rgb(0_0_0/.8)]">
          <CardImage card={base} onClick={null} />
        </div>
      )}

      <div className={`relative rounded-[5%/3.5%] ${inst.drying ? 'drying' : ''} ${on ? 'hl-halo' : ''}`}>
        <CardImage card={c} exerted={inst.exerted} onClick={null} eager />
      </div>

      {/* Ficha 3D física de dano (estilo contador real de Lorcana) */}
      {inst.dmg > 0 && (
        <span
          className="token-damage absolute -right-2 -top-2 z-30 grid h-6 w-6 place-items-center rounded-full text-[0.75rem] font-extrabold leading-none tabular-nums sm:h-7 sm:w-7 sm:text-[0.82rem]"
          aria-label={`${inst.dmg} de dano`}
        >
          -{inst.dmg}
        </span>
      )}

      {/* Selo discreto de tinta úmida (secando) */}
      {inst.drying && (
        <span
          className="token-3d pointer-events-none absolute -bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full border border-gold/45 bg-night/95 px-1.5 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.06em] text-fg-2"
          title="Secando: entrou neste turno"
        >
          <svg width="8" height="10" viewBox="0 0 12 16" className="text-sapphire" aria-hidden>
            <path d="M6 1c3.3 4.3 5 7 5 9.3a5 5 0 0 1-10 0C1 8 2.7 5.3 6 1z" fill="currentColor" />
          </svg>
          secando
        </span>
      )}

      {/* Clipe dourado de Shift */}
      {inst.under && (
        <span className="token-3d pointer-events-none absolute -left-1.5 -top-1.5 z-20 rounded border border-gold-2/60 bg-gold px-1 py-0.5 text-[0.56rem] font-bold uppercase tracking-wider text-night">
          Shift
        </span>
      )}

      {/* Efeitos flutuantes de Lore e Dano */}
      <AnimatePresence>
        {pops.map((p) => (
          <motion.span
            key={p.id}
            initial={{ y: 4, opacity: 0, scale: 0.85 }}
            animate={{ y: -38, opacity: 1, scale: 1.05 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.2, 0.7, 0.3, 1] }}
            className={`token-3d pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-bold ${
              p.kind === 'lore' ? 'bg-gold text-night' : 'token-damage'
            }`}
          >
            {p.kind === 'lore' ? `+${p.n} lore` : `-${p.n}`}
          </motion.span>
        ))}
      </AnimatePresence>
    </motion.div>
  )
}

/** Linha divisória gravada no centro do tapete: indicador de turno, fases e moeda 3D de passar */
function CenterRail({
  s,
  ctx,
  onPass,
  passHl,
}: {
  s: GS
  ctx: BoardCtx
  onPass: () => void
  passHl: boolean
}) {
  const mine = s.active === 'me'
  return (
    <div className="relative z-[3] flex items-center gap-2 py-0.5 sm:gap-3">
      {/* Fio dourado gravado atrás da linha central */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-gold/35 to-transparent" />

      {/* Plaquinha do turno */}
      <span
        className={`shrink-0 rounded border px-2 py-0.5 font-display text-[0.7rem] font-bold tracking-[0.06em] sm:px-2.5 sm:text-[0.76rem] ${
          mine
            ? 'border-gilt bg-night/90 text-gold-2'
            : 'border-line bg-night/80 text-fg-3'
        }`}
      >
        {s.phase < 0 ? 'Preparação' : mine ? `Turno ${s.turn.me}` : 'Oponente'}
      </span>

      {/* Fases do turno gravadas */}
      <Zone
        id="phases"
        ctx={ctx}
        className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-night/70 px-2 py-0.5 sm:gap-2.5 sm:px-3"
      >
        {PHASES.map((p, i) => {
          const active = s.phase === i
          const done = s.phase > i
          return (
            <span
              key={p}
              title={p}
              className={`flex items-center gap-1 text-[0.7rem] transition-colors sm:text-[0.76rem] ${
                active ? 'font-bold text-gold-2' : done ? 'text-fg-2/75' : 'text-fg-3/50'
              }`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 rotate-45 ${
                  active ? 'bg-gold shadow-[0_0_6px_var(--color-gold)]' : done ? 'bg-gold/45' : 'bg-line'
                }`}
              />
              <span className={active ? '' : 'hidden sm:inline'}>{p}</span>
            </span>
          )
        })}
      </Zone>

      {/* Moeda física 3D de Passar Turno */}
      <button
        data-zone="pass"
        onClick={onPass}
        disabled={!mine}
        className={`relative shrink-0 rounded-full px-3.5 py-1 text-[0.76rem] font-bold tracking-[0.03em] transition-all disabled:opacity-45 sm:px-4 sm:py-1.5 sm:text-[0.82rem] ${
          passHl
            ? 'token-coin hl-halo'
            : mine
              ? 'token-coin'
              : 'token-coin-idle'
        }`}
      >
        Passar
      </button>
    </div>
  )
}

/** Sua mão em leque 3D natural na borda frontal da mesa */
function Hand({ ctx }: { ctx: BoardCtx }) {
  const { s, hl, dimming, mulliganUid } = ctx
  const hand = inZone(s, 'me', 'hand')
  const mid = (hand.length - 1) / 2
  const spread = hand.length > 6 ? 2.6 : 3.4

  return (
    <Zone
      id="me-hand"
      ctx={ctx}
      className="relative z-20 -mt-1 flex h-[calc(var(--cw)*1.46+14px)] w-full max-w-[920px] shrink-0 items-end justify-center pb-0.5 sm:h-[calc(var(--cw)*1.5+18px)]"
    >
      {hand.map((c, i) => {
        const on = hl.has(c.uid)
        const marked = mulliganUid === c.uid
        const offset = i - mid
        const angle = on || marked ? 0 : offset * spread
        const arcY = marked ? -24 : on ? -14 : Math.pow(Math.abs(offset), 1.5) * 2.2
        return (
          <motion.div
            key={c.uid}
            layoutId={c.uid}
            transition={EASE}
            animate={{ rotate: angle, y: arcY, scale: marked ? 1.05 : 1 }}
            whileHover={{ y: -24, rotate: 0, scale: 1.09, zIndex: 40 }}
            className={`relative w-[calc(var(--cw)*1.08)] shrink-0 origin-bottom cursor-pointer drop-shadow-[0_10px_18px_rgb(0_0_0/.85)] transition-opacity ${
              dimming && !on ? 'opacity-50' : ''
            }`}
            style={{
              marginLeft: i ? `calc(var(--cw) * ${hand.length > 5 ? -0.36 : -0.22})` : 0,
              zIndex: marked ? 35 : on ? 30 : i + 1,
            }}
            data-uid={c.uid}
            onClick={() => ctx.tapCard(c.uid)}
          >
            <div className={`relative rounded-[5%/3.5%] ${on ? 'hl-halo' : ''}`}>
              <CardImage card={card(s, c.uid)} onClick={null} eager />
              {marked && (
                <span className="token-3d pointer-events-none absolute -top-2.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border border-mark bg-gold px-2 py-0.5 text-[0.64rem] font-extrabold uppercase tracking-[0.08em] text-night shadow-[0_4px_10px_rgb(0_0_0/.8)]">
                  Devolver
                </span>
              )}
            </div>
          </motion.div>
        )
      })}
    </Zone>
  )
}

/* ------------------------------------------------------------------ */
/* Painel direto de inspeção e ações da carta                           */
/* ------------------------------------------------------------------ */
function CardSheet({
  s,
  uid,
  close,
  onAction,
  expected,
}: {
  s: GS
  uid: string
  close: () => void
  onAction: (k: string, uid: string) => void
  expected?: Expect
}) {
  const [tr, setTr] = useState(false)
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close()
      if (ev.key.toLowerCase() === 't') setTr((v) => !v)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [close])

  const i = s.cards[uid]
  const c = card(s, uid)
  const acts = actionsFor(s, uid)
  const kws = ['Bodyguard', 'Rush', 'Reckless', 'Evasive', 'Challenger', 'Singer', 'Shift', 'Ward', 'Resist', 'Support'].filter((k) =>
    has(c, k),
  )

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 p-2 sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.12 } }}
      onClick={close}
    >
      <motion.div
        initial={{ y: 20, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 12, opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
        transition={{ duration: 0.18, ease: [0.2, 0.7, 0.3, 1] }}
        onClick={(ev) => ev.stopPropagation()}
        className="plate max-h-[92dvh] w-full max-w-[490px] overflow-y-auto !bg-night p-4 sm:p-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row">
          {/* Carta + botão de tradução direto */}
          <div className={`mx-auto shrink-0 sm:mx-0 ${c.landscape ? 'w-52' : 'w-40 sm:w-44'}`}>
            <CardImage card={c} translate={tr} onClick={() => setTr(!tr)} eager />
            <button
              onClick={() => setTr(!tr)}
              aria-pressed={tr}
              className="btn-line mt-2 w-full justify-center !py-1 text-[0.82rem]"
            >
              {tr ? 'Original (EN)' : 'Traduzir carta'}
            </button>
          </div>

          {/* Ações diretas */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-lg font-bold leading-tight text-gold-2">{c.namePt ?? c.name}</p>
                <p className="mt-0.5 text-[0.8rem] text-fg-3">
                  {TYPE_PT[c.type]} · {c.cost} <GameIcon k="I" size={12} /> · {c.inkwell ? 'tintável' : 'sem anel'}
                </p>
              </div>
              <button
                onClick={close}
                aria-label="Fechar"
                className="rounded border border-line px-2 py-0.5 text-sm text-fg-3 hover:border-fg-3 hover:text-fg"
              >
                ×
              </button>
            </div>

            {(kws.length > 0 || i.drying || i.dmg > 0) && (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[0.76rem]">
                {kws.map((k) => (
                  <span key={k} className="rounded border border-gilt/60 bg-night-2 px-1.5 py-0.5 font-semibold text-gold-2">
                    {k}
                  </span>
                ))}
                {i.drying && (
                  <span className="rounded border border-line bg-night-2 px-1.5 py-0.5 text-fg-2">Secando</span>
                )}
                {i.dmg > 0 && (
                  <span className="rounded border border-danger/50 bg-danger/15 px-1.5 py-0.5 font-semibold text-danger">
                    {i.dmg} dano
                  </span>
                )}
              </div>
            )}

            {acts.length > 0 ? (
              <div className="mt-3 flex flex-col gap-1.5">
                {acts.map((a) => {
                  const r = whyNot(s, a.kind, uid)
                  const isExp = expected && 'uid' in expected && expected.uid === uid && expected.kind === a.kind
                  return (
                    <button
                      key={a.kind}
                      onClick={() => onAction(a.kind, uid)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left transition-colors ${
                        isExp
                          ? 'border-mark bg-gold text-night font-bold shadow-[0_2px_10px_rgb(226_188_98/.35)]'
                          : r
                            ? 'border-line/70 bg-night-2/50 text-fg-3'
                            : 'border-gilt/60 bg-night-2 text-fg hover:border-gold hover:bg-night-3'
                      }`}
                    >
                      <span className="text-[0.9rem] font-semibold">
                        <Icons text={a.label} />
                      </span>
                      {r && !isExp && <span className="max-w-[55%] text-right text-[0.74rem] leading-tight">{r}</span>}
                    </button>
                  )
                })}
              </div>
            ) : (
              c.pt.length > 0 && (
                <div className="mt-3 space-y-1.5 text-[0.84rem] leading-snug text-fg-2">
                  {c.pt.slice(0, 2).map((l, k) => (
                    <p key={k}>
                      <Icons text={l} />
                    </p>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Tela final da partida                                                */
/* ------------------------------------------------------------------ */
function Victory({ s, restart }: { s: GS; restart: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="plate w-full max-w-md !bg-night p-6 sm:p-7"
      >
        <h2 className="text-3xl font-bold">
          Vitória: {s.lore.me} a {s.lore.opp}
        </h2>
        <ul className="mt-4 divide-y divide-line border-y border-line text-[0.94rem] text-fg-2">
          {[
            'Tinteiro: 1 carta com anel dourado por turno',
            'Personagem recém-jogado seca até o próximo turno',
            'Missão exaure e soma lore',
            'Só personagens exauridos podem ser desafiados',
            'Canções, Shift e Locais',
          ].map((t) => (
            <li key={t} className="py-2">
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link to="/produtos" className="btn">
            Escolher um deck
          </Link>
          <Link to="/regras" className="link">
            Regras completas
          </Link>
          <button onClick={restart} className="link text-fg-2">
            Jogar de novo
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
