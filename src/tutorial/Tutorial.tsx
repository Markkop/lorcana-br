import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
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
  apply,
  card,
  has,
  initial,
  inZone,
  PHASES,
  readyInk,
  shiftCost,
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
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

type Fx = { id: number; kind: 'lore' | 'dmg' | 'lunge'; uid: string; n?: number; dir?: number }
type Burst = { id: number; x: number; y: number; danger?: boolean }
type Targeting = { kind: 'sing'; uid: string; singer: string }

type DropTarget = {
  kind: 'mulligan' | 'ink' | 'play' | 'shift' | 'sing' | 'quest' | 'challenge' | 'move'
  id: string
  label: string
  danger?: boolean
}

type DragState = {
  uid: string
  from: 'hand' | 'board'
  startX: number
  startY: number
  x: number
  y: number
  vx: number
  originX: number
  originY: number
  cardW: number
  cardH: number
  active: boolean
  hover: DropTarget | null
}

type DropHint = { label: string; danger?: boolean }

function inRect(x: number, y: number, r: DOMRect, padX: number, padTop = padX, padBottom = padX) {
  return x >= r.left - padX && x <= r.right + padX && y >= r.top - padTop && y <= r.bottom + padBottom
}

/* ------------------------------------------------------------------ */
export default function Tutorial() {
  const [idx, setIdx] = useState(0)
  const [s, setS] = useState<GS>(() => replay(0, true))
  const [busy, setBusy] = useState(false)
  const [fx, setFx] = useState<Fx[]>([])
  const [bursts, setBursts] = useState<Burst[]>([])
  const [sheet, setSheet] = useState<string | null>(null)
  const [tg, setTg] = useState<Targeting | null>(null)
  const [tgCursor, setTgCursor] = useState<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [shuffling, setShuffling] = useState(false)
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'bad' | 'info'; id: number } | null>(null)
  const [shake, setShake] = useState<string | null>(null)
  const [won, setWon] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const token = useRef(0)
  const sRef = useRef(s)
  sRef.current = s

  const step = STEPS[idx]
  const e = step?.expect
  const eRef = useRef(e)
  eRef.current = e
  const idxRef = useRef(idx)
  idxRef.current = idx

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

  const spawnBurst = useCallback((x: number, y: number, danger = false) => {
    const id = Date.now() + Math.random()
    setBursts((b) => [...b, { id, x, y, danger }])
    setTimeout(() => setBursts((b) => b.filter((item) => item.id !== id)), 420)
  }, [])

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
      setTgCursor(null)
      dragRef.current = null
      setDrag(null)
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
    setTgCursor(null)
    dragRef.current = null
    setDrag(null)
    setShuffling(false)
    setFx([])
    const ns = replay(i, true)
    sRef.current = ns
    setS(ns)
    setIdx(i)
  }

  /** Conclui o passo atual executando a ação esperada */
  const complete = useCallback(
    async (exp: Expect) => {
      setSheet(null)
      setTg(null)
      setTgCursor(null)
      dragRef.current = null
      setDrag(null)
      const ok = await run(expectOps(exp))
      if (!ok) return
      const w = STEPS[idxRef.current]?.win
      if (w) say(w, 'ok')
      enter(idxRef.current + 1)
    },
    [run, enter, say],
  )

  /* Atalho de teclado: Enter/Seta avança passos informativos; Esc cancela alvo */
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (sheet || won) return
      if (ev.key === 'Escape' && tg) {
        setTg(null)
        setTgCursor(null)
        return
      }
      if (document.activeElement?.tagName === 'BUTTON' || document.activeElement?.tagName === 'A') return
      if (!busy && e?.kind === 'next' && (ev.key === 'Enter' || ev.key === 'ArrowRight')) {
        ev.preventDefault()
        enter(idx + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, won, tg, busy, e, enter, idx])

  /* Cursor vivo para o arco da canção depois de soltar sobre o cantor */
  useEffect(() => {
    if (!tg) return
    const onMove = (ev: PointerEvent) => setTgCursor({ x: ev.clientX, y: ev.clientY })
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [tg])

  /* ---------- detecção de zonas de soltar ---------- */
  const hitTestDrop = useCallback((x: number, y: number, uid: string, from: 'hand' | 'board'): DropTarget | null => {
    const root = stageRef.current
    if (!root) return null
    const st = sRef.current
    const exp = eRef.current
    const c = card(st, uid)
    const inst = st.cards[uid]
    if (!inst) return null

    if (from === 'hand') {
      if (exp?.kind === 'mulligan') {
        const deckEl = root.querySelector<HTMLElement>('[data-zone="me-deck"]')
        if (deckEl && inRect(x, y, deckEl.getBoundingClientRect(), 28)) {
          return { kind: 'mulligan', id: 'me-deck', label: 'Devolver ao deck' }
        }
        return null
      }

      // 1. Shift sobre personagem base na mesa
      const sc = shiftCost(c)
      if (sc != null) {
        for (const p of inZone(st, 'me', 'play')) {
          if (card(st, p.uid).name === c.name) {
            const el = root.querySelector<HTMLElement>(`[data-uid="${p.uid}"]`)
            if (el && inRect(x, y, el.getBoundingClientRect(), 16)) {
              return { kind: 'shift', id: p.uid, label: `Shift (${sc} {I})` }
            }
          }
        }
      }

      // 2. Canção sobre personagem cantor na mesa
      if (c.type === 'Song') {
        for (const p of inZone(st, 'me', 'play')) {
          if (card(st, p.uid).type === 'Character') {
            const el = root.querySelector<HTMLElement>(`[data-uid="${p.uid}"]`)
            if (el && inRect(x, y, el.getBoundingClientRect(), 16)) {
              return { kind: 'sing', id: p.uid, label: 'Cantar (0 {I})' }
            }
          }
        }
      }

      // 3. Tinteiro
      const inkEl = root.querySelector<HTMLElement>('[data-zone="me-ink"]')
      if (inkEl && inRect(x, y, inkEl.getBoundingClientRect(), 14)) {
        return { kind: 'ink', id: 'me-ink', label: '+1 Tinta' }
      }

      // 4. Mesa (jogar carta)
      const playEl = root.querySelector<HTMLElement>('[data-zone="me-play"]')
      if (playEl && inRect(x, y, playEl.getBoundingClientRect(), 14, 26, 10)) {
        return { kind: 'play', id: 'me-play', label: `Jogar (${c.cost} {I})` }
      }
      return null
    }

    // from === 'board'
    // 1. Desafiar personagem do oponente
    for (const o of inZone(st, 'opp', 'play')) {
      if (card(st, o.uid).type === 'Character') {
        const el = root.querySelector<HTMLElement>(`[data-uid="${o.uid}"]`)
        if (el && inRect(x, y, el.getBoundingClientRect(), 16)) {
          return { kind: 'challenge', id: o.uid, label: 'Desafiar', danger: true }
        }
      }
    }

    // 2. Mover para um local próprio
    for (const l of inZone(st, 'me', 'play')) {
      const lc = card(st, l.uid)
      if (lc.type === 'Location' && inst.at !== l.uid) {
        const el = root.querySelector<HTMLElement>(`[data-uid="${l.uid}"]`)
        if (el && inRect(x, y, el.getBoundingClientRect(), 16)) {
          return { kind: 'move', id: l.uid, label: `Mover (${lc.move ?? 1} {I})` }
        }
      }
    }

    // 3. Missão no marcador de Lore
    const loreEl = root.querySelector<HTMLElement>('[data-zone="me-lore"]')
    if (loreEl && inRect(x, y, loreEl.getBoundingClientRect(), 30)) {
      return { kind: 'quest', id: 'me-lore', label: `Missão (+${c.lore ?? 0} {L})` }
    }

    return null
  }, [])

  /* ---------- execução ao soltar carta ---------- */
  const handleDrop = useCallback(
    (uid: string, hit: DropTarget, dropX: number, dropY: number) => {
      const st = sRef.current
      const exp = eRef.current
      if (!exp) return

      if (hit.kind === 'mulligan') {
        if (exp.kind === 'mulligan' && exp.uid === uid) {
          spawnBurst(dropX, dropY)
          complete(exp)
        } else {
          say('Boa carta inicial. Arraste o Hades (custo 7) até o deck.', 'info')
        }
        return
      }

      const reason = whyNot(st, hit.kind, uid)
      const isExpectedCard = exp.kind === hit.kind && 'uid' in exp && exp.uid === uid

      if (isExpectedCard && exp.kind === 'quest' && exp.fail) {
        setShake(uid)
        setTimeout(() => setShake(null), 600)
        say(reason ?? 'Está secando: entrou neste turno.', 'bad')
        setTimeout(() => enter(idxRef.current + 1), 900)
        return
      }

      if (reason) {
        say(reason, 'bad')
        return
      }

      if (hit.kind === 'challenge') {
        const oppInst = st.cards[hit.id]
        const oppCard = card(st, hit.id)
        if (!oppInst.exerted) {
          say(`${oppCard.namePt ?? oppCard.name} está pronto. Só exauridos podem ser desafiados.`, 'bad')
          return
        }
        if (exp.kind === 'challenge' && exp.uid === uid && exp.target === hit.id) {
          spawnBurst(dropX, dropY, true)
          complete(exp)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      if (hit.kind === 'shift') {
        if (exp.kind === 'shift' && exp.uid === uid && exp.base === hit.id) {
          spawnBurst(dropX, dropY)
          complete(exp)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      if (hit.kind === 'move') {
        if (exp.kind === 'move' && exp.uid === uid && exp.loc === hit.id) {
          spawnBurst(dropX, dropY)
          complete(exp)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      if (hit.kind === 'sing') {
        const singerCard = card(st, hit.id)
        if (singerValue(singerCard) < card(st, uid).cost) {
          say(`Custo ${singerCard.cost} é menor que o da canção.`, 'bad')
          return
        }
        if (exp.kind === 'sing' && exp.uid === uid && exp.singer === hit.id) {
          spawnBurst(dropX, dropY)
          setTg({ kind: 'sing', uid, singer: hit.id })
          setTgCursor({ x: dropX, y: dropY })
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      // ink, play, quest
      if (!isExpectedCard) {
        say('Siga o destaque do guia primeiro.', 'info')
        return
      }
      spawnBurst(dropX, dropY)
      complete(exp)
    },
    [complete, enter, say, spawnBurst],
  )

  const onTapCard = useCallback(
    (uid: string) => {
      if (busy) return
      if (tg) {
        const exp = eRef.current
        if (exp?.kind === 'sing' && uid === exp.target) {
          const el = stageRef.current?.querySelector<HTMLElement>(`[data-uid="${uid}"]`)
          if (el) {
            const r = el.getBoundingClientRect()
            spawnBurst(r.left + r.width / 2, r.top + r.height / 2)
          }
          complete(exp)
        } else {
          say('Toque na carta destacada como alvo.', 'info')
        }
        return
      }
      setSheet(uid)
    },
    [busy, tg, complete, say, spawnBurst],
  )

  const onCardPointerDown = useCallback(
    (ev: ReactPointerEvent<HTMLElement>, uid: string, from: 'hand' | 'board') => {
      if (busy || ev.button !== 0) return
      if (tg) {
        ev.preventDefault()
        onTapCard(uid)
        return
      }
      ev.preventDefault()
      const rect = ev.currentTarget.getBoundingClientRect()
      const initialDrag: DragState = {
        uid,
        from,
        startX: ev.clientX,
        startY: ev.clientY,
        x: ev.clientX,
        y: ev.clientY,
        vx: 0,
        originX: rect.left + rect.width / 2,
        originY: rect.top + rect.height / 2,
        cardW: rect.width,
        cardH: rect.height,
        active: false,
        hover: null,
      }
      dragRef.current = initialDrag
      setDrag(initialDrag)
    },
    [busy, tg, onTapCard],
  )

  /* Listeners globais enquanto há um gesto de ponteiro em curso */
  const hasPointerGesture = drag !== null
  useEffect(() => {
    if (!hasPointerGesture) return

    const onMove = (ev: PointerEvent) => {
      const prev = dragRef.current
      if (!prev) return
      const dist = Math.hypot(ev.clientX - prev.startX, ev.clientY - prev.startY)
      const active = prev.active || dist >= 8
      const vx = prev.vx * 0.55 + (ev.clientX - prev.x) * 0.45
      const hover = active ? hitTestDrop(ev.clientX, ev.clientY, prev.uid, prev.from) : null
      const next: DragState = { ...prev, x: ev.clientX, y: ev.clientY, vx, active, hover }
      dragRef.current = next
      setDrag(next)
    }

    const onUp = (ev: PointerEvent) => {
      const prev = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (!prev) return
      if (!prev.active) {
        onTapCard(prev.uid)
        return
      }
      const hit = hitTestDrop(ev.clientX, ev.clientY, prev.uid, prev.from) ?? prev.hover
      if (hit) handleDrop(prev.uid, hit, ev.clientX, ev.clientY)
    }

    const onCancel = () => {
      dragRef.current = null
      setDrag(null)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [hasPointerGesture, hitTestDrop, handleDrop, onTapCard])

  const onPass = () => {
    if (busy || !e) return
    if (s.active !== 'me') return
    if (e.kind === 'pass') return complete(e)
    say('Faça primeiro a jogada destacada.', 'info')
  }

  const doForMe = () => {
    if (!e || busy) return
    if (e.kind === 'quest' && e.fail) {
      setShake(e.uid)
      setTimeout(() => setShake(null), 600)
      say(whyNot(s, 'quest', e.uid) ?? 'Está secando: entrou neste turno.', 'bad')
      setTimeout(() => enter(idx + 1), 900)
      return
    }
    complete(e)
  }

  /* ---------- destaques & zonas de soltar ---------- */
  const hlIds = useMemo(() => {
    if (tg && e?.kind === 'sing') return [e.target]
    return step?.hl ?? []
  }, [step, tg, e])

  const hl = useMemo(() => new Set(hlIds), [hlIds])
  const isDragging = !!drag?.active
  const dimming = hl.size > 0 && !busy && !isDragging

  const dropHints = useMemo(() => {
    const map = new Map<string, DropHint>()
    if (!drag?.active) return map
    const c = card(s, drag.uid)
    const inst = s.cards[drag.uid]
    if (!inst) return map

    if (drag.from === 'hand') {
      if (e?.kind === 'mulligan') {
        map.set('me-deck', { label: 'Devolver ao deck' })
        return map
      }
      if (c.inkwell && !s.inked) map.set('me-ink', { label: 'Solte · +1 Tinta' })
      if (c.type !== 'Song') map.set('me-play', { label: `Solte na mesa (${c.cost})` })
      const sc = shiftCost(c)
      if (sc != null) {
        for (const p of inZone(s, 'me', 'play')) {
          if (card(s, p.uid).name === c.name) map.set(p.uid, { label: `Shift (${sc})` })
        }
      }
      if (c.type === 'Song') {
        for (const p of inZone(s, 'me', 'play')) {
          if (card(s, p.uid).type === 'Character' && !p.exerted && !p.drying && singerValue(card(s, p.uid)) >= c.cost) {
            map.set(p.uid, { label: 'Cantar grátis' })
          }
        }
      }
    } else {
      if (c.type === 'Character') {
        map.set('me-lore', { label: `Missão +${c.lore ?? 0}` })
        for (const o of inZone(s, 'opp', 'play')) {
          if (card(s, o.uid).type === 'Character' && o.exerted) {
            map.set(o.uid, { label: 'Desafiar', danger: true })
          }
        }
        for (const l of inZone(s, 'me', 'play')) {
          const lc = card(s, l.uid)
          if (lc.type === 'Location' && inst.at !== l.uid) {
            map.set(l.uid, { label: `Mover (${lc.move ?? 1})` })
          }
        }
      }
    }
    return map
  }, [drag, s, e])

  const ctx: BoardCtx = {
    s,
    hl,
    dimming,
    fx,
    shake,
    tapCard: onTapCard,
    startDrag: onCardPointerDown,
    dragUid: isDragging ? drag.uid : null,
    dragFrom: isDragging ? drag.from : null,
    dropHints,
    hotDropId: isDragging ? (drag.hover?.id ?? null) : null,
    shuffling,
  }

  return (
    <div
      data-step={idx}
      data-busy={busy ? 1 : 0}
      data-expect={JSON.stringify(e ?? null)}
      data-dragging={isDragging ? 1 : 0}
      className="fixed inset-0 flex select-none flex-col overflow-hidden bg-night text-fg"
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
          hidden={!!sheet || won || isDragging}
          next={() => enter(idx + 1)}
          back={() => idx > 0 && jump(idx - 1)}
          doForMe={doForMe}
          tg={tg}
          cancelTg={() => {
            setTg(null)
            setTgCursor(null)
          }}
        />

        {/* Camada de efeitos de arrastar e soltar: carta flutuante 3D, arco de mira e anéis hexagonais */}
        <DragOverlay drag={drag} s={s} tg={tg} tgCursor={tgCursor} stageRef={stageRef} bursts={bursts} />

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
        {sheet && <CardSheet s={s} uid={sheet} close={() => setSheet(null)} expected={e} />}
      </AnimatePresence>
      <AnimatePresence>{won && <Victory s={s} restart={() => jump(0)} />}</AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Camada visual de Drag & Drop (carta 3D, arco de mira, impacto hex)   */
/* ------------------------------------------------------------------ */
function DragOverlay({
  drag,
  s,
  tg,
  tgCursor,
  stageRef,
  bursts,
}: {
  drag: DragState | null
  s: GS
  tg: Targeting | null
  tgCursor: { x: number; y: number } | null
  stageRef: RefObject<HTMLDivElement | null>
  bursts: Burst[]
}) {
  const activeHand = drag?.active && drag.from === 'hand'
  const activeBoard = drag?.active && drag.from === 'board'

  // Origem para arco de canção (após soltar Let It Go na Ariel)
  let singOrigin: { x: number; y: number } | null = null
  if (tg && tgCursor && stageRef.current) {
    const el = stageRef.current.querySelector<HTMLElement>(`[data-uid="${tg.singer}"]`)
    if (el) {
      const r = el.getBoundingClientRect()
      singOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
  }

  const arcFrom = activeBoard
    ? { x: drag.originX, y: drag.originY }
    : singOrigin
  const arcTo = activeBoard
    ? { x: drag.x, y: drag.y }
    : tgCursor
  const arcDanger = activeBoard ? !!drag.hover?.danger : false
  const arcHot = activeBoard ? !!drag.hover : false
  const arcLabel = activeBoard ? drag.hover?.label : null

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Carta física arrastada da mão com inclinação dinâmica e sombra de altura */}
      {activeHand && (
        <div
          data-drag-ghost="1"
          style={{
            position: 'fixed',
            left: drag.x,
            top: drag.y,
            width: drag.cardW,
            transform: `translate(-50%, -58%) rotate(${clamp(drag.vx * 0.55, -14, 14).toFixed(1)}deg) scale(${
              drag.hover?.kind === 'ink' ? 0.86 : drag.hover ? 1.05 : 1.02
            })`,
            transition: 'transform 65ms linear',
          }}
          className="will-change-transform"
        >
          <div
            className={`relative rounded-[5%/3.5%] shadow-[0_26px_46px_rgb(0_0_0/.9)] ${
              drag.hover ? 'ring-2 ring-mark shadow-[0_26px_46px_rgb(0_0_0/.9),0_0_24px_rgb(255_217_90/.55)]' : ''
            }`}
          >
            <CardImage card={card(s, drag.uid)} onClick={null} eager />
            {drag.hover && (
              <span className="token-3d absolute -top-3.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border border-mark bg-gold px-2.5 py-0.5 text-[0.72rem] font-extrabold tracking-[0.03em] text-night shadow-[0_6px_14px_rgb(0_0_0/.85)]">
                <Icons text={drag.hover.label} />
              </span>
            )}
          </div>
        </div>
      )}

      {/* Arco curvo dourado/carmesim para ações de personagens na mesa e alvo de canção */}
      {arcFrom && arcTo && <TargetArc from={arcFrom} to={arcTo} danger={arcDanger} hot={arcHot} label={arcLabel} />}

      {/* Anel hexagonal de tinta ao soltar em um alvo válido */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.svg
            key={b.id}
            viewBox="0 0 80 80"
            initial={{ scale: 0.45, opacity: 0.95 }}
            animate={{ scale: 1.7, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.2, 0.7, 0.3, 1] }}
            style={{ position: 'fixed', left: b.x - 40, top: b.y - 40, width: 80, height: 80 }}
            className={b.danger ? 'text-danger' : 'text-mark'}
          >
            <path d="M40 6 70 23v34L40 74 10 57V23z" fill="none" stroke="currentColor" strokeWidth="3" />
          </motion.svg>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** Curva Bézier dourada/carmesim ligando o personagem ao cursor durante o arraste */
function TargetArc({
  from,
  to,
  danger,
  hot,
  label,
}: {
  from: { x: number; y: number }
  to: { x: number; y: number }
  danger: boolean
  hot: boolean
  label: string | null | undefined
}) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const dist = Math.hypot(dx, dy)
  if (dist < 14) return null

  const lift = clamp(dist * 0.24, 24, 95)
  const cx = (from.x + to.x) / 2
  const cy = Math.min(from.y, to.y) - lift
  const d = `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`

  // Ângulo tangente no ponto final da curva quadrática (vetor de controle -> destino)
  const angle = Math.atan2(to.y - cy, to.x - cx) * (180 / Math.PI)
  const stroke = danger ? 'var(--color-danger)' : hot ? 'var(--color-mark)' : 'var(--color-gold)'

  return (
    <>
      <svg className="fixed inset-0 h-full w-full overflow-visible" aria-hidden>
        {/* Sombra escura para contraste sobre cartas e tapete */}
        <path d={d} fill="none" stroke="rgb(6 9 20 / 0.78)" strokeWidth={8} strokeLinecap="round" />
        {/* Trilha dourada tracejada */}
        <path
          d={d}
          fill="none"
          stroke={stroke}
          strokeWidth={hot ? 4 : 3}
          strokeDasharray="10 7"
          strokeLinecap="round"
        />
        {/* Hexágono na origem */}
        <circle cx={from.x} cy={from.y} r={6} fill="#0c1126" stroke={stroke} strokeWidth={2.5} />
        {/* Ponta de seta hexagonal no cursor */}
        <g transform={`translate(${to.x}, ${to.y}) rotate(${angle})`}>
          <path
            d="M 10 0 L -8 -8 L -4 0 L -8 8 Z"
            fill={stroke}
            stroke="#0c1126"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {label && (
        <span
          style={{ position: 'fixed', left: to.x, top: to.y - 26, transform: 'translate(-50%, -100%)' }}
          className={`token-3d whitespace-nowrap rounded border px-2.5 py-0.5 text-[0.74rem] font-extrabold shadow-[0_6px_16px_rgb(0_0_0/.85)] ${
            danger
              ? 'border-[#ffb4a8] bg-danger text-night'
              : 'border-mark bg-gold text-night'
          }`}
        >
          <Icons text={label} />
        </span>
      )}
    </>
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
  }, [measure, visible, idx, hlKey, tg?.singer, stageRef])

  if (!visible || !step) return null
  const e = step.expect
  const tgText = tg ? 'Escolha o alvo da canção.' : null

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
  startDrag: (ev: ReactPointerEvent<HTMLElement>, uid: string, from: 'hand' | 'board') => void
  dragUid: string | null
  dragFrom: 'hand' | 'board' | null
  dropHints: Map<string, DropHint>
  hotDropId: string | null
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

/** Destaque de guia ou alvo de soltar em volta de uma zona do tapete */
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
  const hint = ctx.dropHints.get(id)
  const hot = ctx.hotDropId === id
  const ringClass = hot
    ? hint?.danger
      ? 'z-30 drop-danger'
      : 'z-30 drop-hot'
    : hint
      ? 'z-20 drop-ready'
      : on
        ? 'z-20 hl-halo'
        : ''

  return (
    <div
      data-zone={id}
      className={`relative rounded-lg transition-all duration-150 ${ringClass} ${className}`}
      style={style}
    >
      {children}
      {hint && (
        <span
          className={`token-3d pointer-events-none absolute -top-2.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border px-2 py-0.5 text-[0.64rem] font-extrabold uppercase tracking-[0.06em] shadow-[0_4px_10px_rgb(0_0_0/.85)] ${
            hot
              ? 'border-mark bg-gold text-night'
              : 'border-gold/75 bg-night/95 text-gold-2'
          }`}
        >
          {hint.label}
        </span>
      )}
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
          <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-gold/20" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-gold/25" />
          <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-gold/20" />

          <motion.div
            className={`h-full rounded-full ${mine ? 'bg-gradient-to-r from-gold-3 to-gold' : 'bg-gradient-to-r from-[#7e1a2b] to-[#d9586d]'}`}
            animate={{ width: `${pct}%` }}
            transition={EASE}
          />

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
      <Zone id={`${owner}-lore`} ctx={ctx} className="shrink-0">
        <LoreTracker owner={owner} s={s} />
      </Zone>

      <Zone
        id={`${owner}-ink`}
        ctx={ctx}
        className="mat-slot relative flex min-h-[calc(var(--cw)*0.56)] min-w-0 max-w-[calc(var(--cw)*4.1)] flex-1 items-center gap-1.5 px-2 py-1"
      >
        {ink.length === 0 && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center font-display text-[0.6rem] uppercase tracking-[0.22em] text-gold/25 sm:text-[0.68rem]">
            Tinteiro
          </span>
        )}

        <div
          className="token-3d relative z-10 flex shrink-0 items-center gap-1 rounded border border-gilt/80 bg-[#121936] px-1.5 py-0.5 text-[0.74rem] font-bold tabular-nums text-gold-2"
          title={`${ready} tinta(s) pronta(s) de ${ink.length}`}
        >
          <GameIcon k="I" size={12} className="text-gold" />
          <span>{ready}</span>
          <span className="font-normal text-fg-3">/{ink.length}</span>
        </div>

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
  const zoneId = `${owner}-play`
  const hint = ctx.dropHints.get(zoneId)
  const hot = ctx.hotDropId === zoneId

  return (
    <div
      data-zone={zoneId}
      className={`relative flex min-h-[calc(var(--cw)*1.42)] items-center justify-center gap-[calc(var(--cw)*0.16)] rounded-lg px-1 py-0.5 transition-all duration-150 ${
        hot ? 'drop-hot' : hint ? 'drop-ready' : ''
      }`}
    >
      {hint && play.length === 0 && (
        <span
          className={`pointer-events-none font-display text-[0.72rem] font-bold uppercase tracking-[0.14em] ${
            hot ? 'text-mark' : 'text-gold-2/80'
          }`}
        >
          {hint.label}
        </span>
      )}
      {hint && play.length > 0 && (
        <span
          className={`token-3d pointer-events-none absolute -top-2.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border px-2 py-0.5 text-[0.64rem] font-extrabold uppercase tracking-[0.06em] ${
            hot ? 'border-mark bg-gold text-night' : 'border-gold/75 bg-night/95 text-gold-2'
          }`}
        >
          {hint.label}
        </span>
      )}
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

/** Carta física apoiada sobre o tapete, com arraste para Missão/Desafio/Mover */
function BoardCard({ inst, ctx }: { inst: Inst; ctx: BoardCtx }) {
  const { s, hl, dimming, fx, dragUid, dropHints, hotDropId } = ctx
  const c = card(s, inst.uid)
  const on = hl.has(inst.uid)
  const isSource = dragUid === inst.uid
  const dropHint = dropHints.get(inst.uid)
  const isHot = hotDropId === inst.uid
  const lunge = fx.find((f) => f.kind === 'lunge' && f.uid === inst.uid)
  const pops = fx.filter((f) => f.uid === inst.uid && f.kind !== 'lunge')
  const width = c.landscape ? 'calc(var(--cw) * 1.4)' : 'var(--cw)'
  const base = inst.under ? card(s, inst.under) : null
  const canDrag = inst.owner === 'me' && c.type === 'Character'

  const haloClass = isHot
    ? dropHint?.danger
      ? 'drop-danger'
      : 'drop-hot'
    : dropHint
      ? 'drop-ready'
      : on || isSource
        ? 'hl-halo'
        : ''

  return (
    <motion.div
      layoutId={inst.uid}
      transition={EASE}
      animate={
        lunge
          ? { y: [0, lunge.dir! * 38, 0], scale: [1, 1.09, 1] }
          : ctx.shake === inst.uid
            ? { x: [0, -6, 6, -4, 4, 0] }
            : { y: isSource ? -10 : isHot ? -6 : on ? -5 : 0, x: 0, scale: isSource || isHot ? 1.06 : on ? 1.03 : 1 }
      }
      whileHover={dragUid ? undefined : { y: -7, scale: 1.05 }}
      className={`card-on-mat relative shrink-0 transition-opacity ${
        canDrag ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer'
      } ${dimming && !on ? 'opacity-45' : ''} ${on || isSource || dropHint ? 'z-20' : 'z-10'}`}
      style={{ width }}
      data-uid={inst.uid}
      draggable={false}
      onPointerDown={canDrag ? (ev) => ctx.startDrag(ev, inst.uid, 'board') : undefined}
      onClick={canDrag ? undefined : () => ctx.tapCard(inst.uid)}
    >
      {base && (
        <div className="pointer-events-none absolute inset-0 -z-10 -translate-y-[9%] translate-x-[9%] opacity-90 drop-shadow-[0_4px_6px_rgb(0_0_0/.8)]">
          <CardImage card={base} onClick={null} />
        </div>
      )}

      <div className={`relative rounded-[5%/3.5%] ${inst.drying ? 'drying' : ''} ${haloClass}`}>
        <CardImage card={c} exerted={inst.exerted} onClick={null} eager />
      </div>

      {/* Etiqueta de alvo ao arrastar outra carta sobre esta */}
      {dropHint && (
        <span
          className={`token-3d pointer-events-none absolute -top-2.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border px-1.5 py-0.5 text-[0.6rem] font-extrabold uppercase tracking-[0.06em] shadow-[0_4px_10px_rgb(0_0_0/.85)] ${
            isHot
              ? dropHint.danger
                ? 'border-[#ffb4a8] bg-danger text-night'
                : 'border-mark bg-gold text-night'
              : dropHint.danger
                ? 'border-danger/80 bg-night/95 text-danger'
                : 'border-gold/75 bg-night/95 text-gold-2'
          }`}
        >
          {dropHint.label}
        </span>
      )}

      {inst.dmg > 0 && (
        <span
          className="token-damage absolute -right-2 -top-2 z-30 grid h-6 w-6 place-items-center rounded-full text-[0.75rem] font-extrabold leading-none tabular-nums sm:h-7 sm:w-7 sm:text-[0.82rem]"
          aria-label={`${inst.dmg} de dano`}
        >
          -{inst.dmg}
        </span>
      )}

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

      {inst.under && (
        <span className="token-3d pointer-events-none absolute -left-1.5 -top-1.5 z-20 rounded border border-gold-2/60 bg-gold px-1 py-0.5 text-[0.56rem] font-bold uppercase tracking-wider text-night">
          Shift
        </span>
      )}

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
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-gold/35 to-transparent" />

      <span
        className={`shrink-0 rounded border px-2 py-0.5 font-display text-[0.7rem] font-bold tracking-[0.06em] sm:px-2.5 sm:text-[0.76rem] ${
          mine ? 'border-gilt bg-night/90 text-gold-2' : 'border-line bg-night/80 text-fg-3'
        }`}
      >
        {s.phase < 0 ? 'Preparação' : mine ? `Turno ${s.turn.me}` : 'Oponente'}
      </span>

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

      <button
        data-zone="pass"
        onClick={onPass}
        disabled={!mine}
        className={`relative shrink-0 rounded-full px-3.5 py-1 text-[0.76rem] font-bold tracking-[0.03em] transition-all disabled:opacity-45 sm:px-4 sm:py-1.5 sm:text-[0.82rem] ${
          passHl ? 'token-coin hl-halo' : mine ? 'token-coin' : 'token-coin-idle'
        }`}
      >
        Passar
      </button>
    </div>
  )
}

/** Sua mão em leque 3D natural na borda frontal da mesa (arraste para agir, toque para ler) */
function Hand({ ctx }: { ctx: BoardCtx }) {
  const { s, hl, dimming, dragUid } = ctx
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
        const draggingThis = dragUid === c.uid
        const offset = i - mid
        const angle = on ? 0 : offset * spread
        const arcY = on ? -14 : Math.pow(Math.abs(offset), 1.5) * 2.2
        return (
          <motion.div
            key={c.uid}
            layoutId={c.uid}
            transition={EASE}
            animate={{
              rotate: angle,
              y: arcY,
              opacity: draggingThis ? 0.14 : dimming && !on ? 0.5 : 1,
              scale: draggingThis ? 0.94 : 1,
            }}
            whileHover={dragUid ? undefined : { y: -24, rotate: 0, scale: 1.09, zIndex: 40 }}
            className="relative w-[calc(var(--cw)*1.08)] shrink-0 origin-bottom cursor-grab touch-none drop-shadow-[0_10px_18px_rgb(0_0_0/.85)] active:cursor-grabbing"
            style={{
              marginLeft: i ? `calc(var(--cw) * ${hand.length > 5 ? -0.36 : -0.22})` : 0,
              zIndex: on ? 30 : i + 1,
            }}
            data-uid={c.uid}
            draggable={false}
            onPointerDown={(ev) => ctx.startDrag(ev, c.uid, 'hand')}
          >
            <div className={`relative rounded-[5%/3.5%] ${on && !draggingThis ? 'hl-halo' : ''}`}>
              <CardImage card={card(s, c.uid)} onClick={null} eager />
            </div>
          </motion.div>
        )
      })}
    </Zone>
  )
}

/* ------------------------------------------------------------------ */
/* Painel limpo de inspeção e tradução da carta (sem botões de ação)    */
/* ------------------------------------------------------------------ */
function dragHintText(expected?: Expect, uid?: string): string | null {
  if (!expected || !('uid' in expected) || expected.uid !== uid) return null
  switch (expected.kind) {
    case 'mulligan':
      return 'Arraste esta carta até o seu deck para trocá-la.'
    case 'ink':
      return 'Arraste esta carta até o tinteiro para gerar +1 tinta.'
    case 'play':
      return 'Arraste esta carta para a mesa para jogá-la.'
    case 'quest':
      return 'Arraste este personagem até o marcador de Lore para missão.'
    case 'challenge':
      return 'Arraste este personagem sobre um personagem exaurido do oponente.'
    case 'sing':
      return 'Arraste esta canção sobre a Ariel para cantá-la de graça.'
    case 'shift':
      return 'Arraste sobre o Stitch na mesa para fazer Shift.'
    case 'move':
      return 'Arraste este personagem até Pedra do Reino para movê-lo.'
    default:
      return null
  }
}

function CardSheet({
  s,
  uid,
  close,
  expected,
}: {
  s: GS
  uid: string
  close: () => void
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
  const kws = ['Bodyguard', 'Rush', 'Reckless', 'Evasive', 'Challenger', 'Singer', 'Shift', 'Ward', 'Resist', 'Support'].filter((k) =>
    has(c, k),
  )
  const tip = dragHintText(expected, uid)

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

            {c.pt.length > 0 && (
              <div className="mt-3 space-y-1.5 text-[0.86rem] leading-snug text-fg-2">
                {c.pt.map((l, k) => (
                  <p key={k}>
                    <Icons text={l} />
                  </p>
                ))}
              </div>
            )}

            {tip && (
              <p className="mt-auto pt-3 text-[0.8rem] italic text-gold-2/90">
                {tip}
              </p>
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
