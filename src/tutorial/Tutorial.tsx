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
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { CardImage } from '../components/CardView'
import { DamageDice } from '../components/DamageDice'
import { Icons } from '../components/RichText'
import { GameIcon, InkColorIcon } from '../components/Icons'
import { CardBack } from '../components/CardBack'
import type { InkId } from '../data/inks'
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
  willpower,
  type GS,
  type Inst,
  type Op,
  type Owner,
} from './engine'
import { CHAPTERS, expectOps, STEPS, type Expect } from './script'
import { ChallengeShowcase, type ChallengePayload } from './ChallengeShowcase'
import { HelperText, TutorialHelpProvider } from './RichHelperText'
import { VictoryHub } from './VictoryHub'

/* ------------------------------------------------------------------ */
/* Estado: reconstrução determinística                                 */
/* ------------------------------------------------------------------ */
type ExpandedOp = { op: Op; batch?: { i: number; total: number } }

const expandOps = (ops: Op[]): ExpandedOp[] =>
  ops.flatMap((o) =>
    o.op === 'draw' && (o.n ?? 1) > 1
      ? Array.from({ length: o.n! }, (_, i) => ({
          op: { op: 'draw', who: o.who } as Op,
          batch: { i, total: o.n! },
        }))
      : [{ op: o }],
  )

function replay(i: number, withAuto: boolean): GS {
  let s = initial()
  for (let k = 0; k < i; k++)
    for (const o of [...(STEPS[k].auto ?? []), ...expectOps(STEPS[k].expect)]) s = apply(s, o)
  if (withAuto && STEPS[i]) for (const o of STEPS[i].auto ?? []) s = apply(s, o)
  return s
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const EASE = { duration: 0.32, ease: [0.2, 0.7, 0.3, 1] as const }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

type Pt = { x: number; y: number }
type Fx = { id: number; kind: 'lore' | 'dmg' | 'lunge' | 'heal'; uid: string; n?: number; dx?: number; dy?: number }
type Burst = { id: number; x: number; y: number; danger?: boolean }
type Targeting = { kind: 'sing'; uid: string; singer: string; origin: Pt | null }

type Flight = {
  id: number
  kind: 'draw' | 'ink' | 'play' | 'banish' | 'returnDeck' | 'shift' | 'move' | 'sing' | 'action'
  uid: string
  owner: Owner
  from: Pt
  to: Pt
  focus?: Pt
  w: number
  duration: number
  startBack: boolean
  endBack: boolean
  revealMid?: boolean
  exerted?: boolean
  danger?: boolean
  label?: string
}

type AutoArc = {
  id: number
  from: Pt
  to: Pt
  danger?: boolean
  label?: string
}

type LoreSpark = {
  id: number
  from: Pt
  to: Pt
  n: number
  owner: Owner
  duration: number
}

type TurnBanner = {
  id: number
  text: string
  owner: Owner
}

type DropTarget = {
  kind: 'mulligan' | 'ink' | 'play' | 'shift' | 'sing' | 'quest' | 'challenge' | 'move' | 'triggerHeal' | 'activate'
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
  const [flights, setFlights] = useState<Flight[]>([])
  const [inFlight, setInFlight] = useState<Set<string>>(() => new Set())
  const [autoArc, setAutoArc] = useState<AutoArc | null>(null)
  const [sparks, setSparks] = useState<LoreSpark[]>([])
  const [turnBanner, setTurnBanner] = useState<TurnBanner | null>(null)
  const [challengeView, setChallengeView] = useState<{ payload: ChallengePayload; done: () => void } | null>(null)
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
  const challengeResolveRef = useRef<(() => void) | null>(null)
  const token = useRef(0)
  const sRef = useRef(s)
  sRef.current = s

  const step = STEPS[idx]
  const e = step?.expect
  const eRef = useRef(e)
  eRef.current = e
  const idxRef = useRef(idx)
  idxRef.current = idx

  const cancelSequence = useCallback(() => {
    token.current++
    challengeResolveRef.current?.()
  }, [])

  useEffect(() => {
    document.title = 'Aprender jogando · Lorcana BR · Fansite não oficial'
    return cancelSequence
  }, [cancelSequence])

  const modalOpen = !!sheet || !!challengeView || won
  useEffect(() => {
    if (!modalOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [modalOpen])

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
    setTimeout(() => setBursts((b) => b.filter((item) => item.id !== id)), 440)
  }, [])

  // Os efeitos usam coordenadas da mesa para acompanhar a rolagem da página.
  const rectOf = useCallback((sel: string): DOMRect | null => {
    const stage = stageRef.current
    const rect = stage?.querySelector<HTMLElement>(sel)?.getBoundingClientRect()
    if (!stage || !rect) return null
    const origin = stage.getBoundingClientRect()
    return new DOMRect(rect.x - origin.x, rect.y - origin.y, rect.width, rect.height)
  }, [])

  const centerOf = useCallback(
    (sel: string): Pt | null => {
      const r = rectOf(sel)
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
    },
    [rectOf],
  )

  /** Largura real de uma carta na mesa (derivada do deck, que tem 0.58 * --cw) */
  const cardWidth = useCallback(() => {
    const dr = rectOf('[data-zone="me-deck"]')
    if (dr && dr.width > 12) return clamp(dr.width / 0.58, 62, 132)
    return 94
  }, [rectOf])

  const hideWhileFlying = useCallback((uid: string, ms: number) => {
    setInFlight((prev) => {
      const next = new Set(prev)
      next.add(uid)
      return next
    })
    setTimeout(() => {
      setInFlight((prev) => {
        if (!prev.has(uid)) return prev
        const next = new Set(prev)
        next.delete(uid)
        return next
      })
    }, ms)
  }, [])

  const launchFlight = useCallback((f: Omit<Flight, 'id'>) => {
    const id = Date.now() + Math.random()
    setFlights((list) => [...list, { ...f, id }])
    setTimeout(() => {
      setFlights((list) => list.filter((item) => item.id !== id))
    }, f.duration + 40)
  }, [])

  const launchSpark = useCallback((sp: Omit<LoreSpark, 'id'>) => {
    const id = Date.now() + Math.random()
    setSparks((list) => [...list, { ...sp, id }])
    setTimeout(() => {
      setSparks((list) => list.filter((item) => item.id !== id))
    }, sp.duration + 80)
  }, [])

  /** Executa operações com animações completas em tela (compra, tinta, baixar carta, missão, desafio e descarte) */
  const run = useCallback(
    async (ops: Op[], opts?: { skipFlight?: boolean }) => {
      const my = ++token.current
      const skip = !!opts?.skipFlight
      setBusy(true)

      const commit = (next: GS) => {
        sRef.current = next
        setS(next)
      }

      const list = expandOps(ops)
      for (let i = 0; i < list.length; i++) {
        if (token.current !== my) return false
        const { op: o, batch } = list[i]
        const before = sRef.current
        let after: GS
        try {
          after = apply(before, o)
        } catch (err) {
          console.error('Passo inválido', o, err)
          continue
        }
        const cw = cardWidth()

        if (o.op === 'turn') {
          const prevLore = before.lore[o.who]
          commit(after)
          const label = o.who === 'opp' ? 'Turno do oponente' : `Seu turno ${after.turn.me}`
          const bid = Date.now() + Math.random()
          setTurnBanner({ id: bid, text: label, owner: o.who })
          setTimeout(() => setTurnBanner((cur) => (cur?.id === bid ? null : cur)), 640)
          if (after.lore[o.who] > prevLore) {
            const lp = centerOf(`[data-zone="${o.who}-lore"]`)
            if (lp) spawnBurst(lp.x, lp.y)
          }
          await sleep(o.who === 'opp' ? 380 : 340)
          continue
        }

        if (o.op === 'phase') {
          commit(after)
          await sleep(145)
          continue
        }

        if (o.op === 'draw') {
          const top = inZone(before, o.who, 'deck')[0]
          const from = centerOf(`[data-zone="${o.who}-deck"]`)
          const handRect = rectOf(`[data-zone="${o.who}-hand"]`)
          if (top && from && handRect) {
            const isBatch = !!batch
            const spreadOffset = isBatch ? (batch.i - (batch.total - 1) / 2) * (cw * 0.42) : 0
            const to: Pt = {
              x: clamp(handRect.left + handRect.width / 2 + spreadOffset, handRect.left + 26, handRect.right - 26),
              y: handRect.top + handRect.height / 2,
            }
            const dur = isBatch ? 290 : 410
            hideWhileFlying(top.uid, dur)
            commit(after)
            launchFlight({
              kind: 'draw',
              uid: top.uid,
              owner: o.who,
              from,
              to,
              w: cw * (o.who === 'opp' ? 0.72 : 1.0),
              duration: dur,
              startBack: true,
              endBack: o.who === 'opp',
              label: !isBatch && o.who === 'opp' ? 'Comprou 1 carta' : undefined,
            })
            if (isBatch) {
              const isLastOfBatch = batch.i === batch.total - 1
              await sleep(isLastOfBatch ? 260 : 105)
            } else {
              await sleep(dur + 45)
            }
          } else {
            commit(after)
            await sleep(140)
          }
          continue
        }

        if (o.op === 'returnDeck') {
          if (!skip) {
            const from = centerOf(`[data-uid="${o.uid}"]`) ?? centerOf('[data-zone="me-hand"]')
            const to = centerOf('[data-zone="me-deck"]')
            if (from && to) {
              hideWhileFlying(o.uid, 420)
              launchFlight({
                kind: 'returnDeck',
                uid: o.uid,
                owner: 'me',
                from,
                to,
                w: cw,
                duration: 420,
                startBack: false,
                endBack: true,
                label: 'Ao fundo do deck',
              })
              await sleep(360)
              if (token.current !== my) return false
              spawnBurst(to.x, to.y)
            }
          }
          commit(after)
          setShuffling(true)
          setTimeout(() => setShuffling(false), 760)
          await sleep(skip ? 520 : 440)
          continue
        }

        if (o.op === 'ink') {
          const owner = before.cards[o.uid].owner
          const from = centerOf(`[data-uid="${o.uid}"]`) ?? centerOf(`[data-zone="${owner}-hand"]`)
          const inkRect = rectOf(`[data-zone="${owner}-ink"]`)
          if (!skip && from && inkRect) {
            const count = inZone(before, owner, 'ink').length
            const slotX =
              owner === 'me'
                ? Math.min(inkRect.left + 64 + count * (cw * 0.36), inkRect.right - 22)
                : Math.max(inkRect.right - 64 - count * (cw * 0.36), inkRect.left + 22)
            const to: Pt = { x: slotX, y: inkRect.top + inkRect.height / 2 }
            const dur = 620
            hideWhileFlying(o.uid, dur)
            launchFlight({
              kind: 'ink',
              uid: o.uid,
              owner,
              from,
              to,
              w: cw,
              duration: dur,
              startBack: owner === 'opp',
              endBack: true,
              revealMid: true,
              label: '+1 Tinta',
            })
            await sleep(510)
            if (token.current !== my) return false
            commit(after)
            spawnBurst(to.x, to.y)
            await sleep(160)
          } else {
            commit(after)
            await sleep(340)
          }
          continue
        }

        if (o.op === 'play') {
          const owner = before.cards[o.uid].owner
          const c = card(before, o.uid)
          const from = centerOf(`[data-uid="${o.uid}"]`) ?? centerOf(`[data-zone="${owner}-hand"]`)
          const playRect = rectOf(`[data-zone="${owner}-play"]`)
          if (!skip && from && playRect) {
            const existing = inZone(before, owner, 'play').length
            const to: Pt = {
              x: clamp(playRect.left + playRect.width / 2 + existing * (cw * 0.42), playRect.left + cw * 0.7, playRect.right - cw * 0.7),
              y: playRect.top + playRect.height / 2,
            }
            const dur = 680
            const displayName = c.namePt ?? c.name
            hideWhileFlying(o.uid, dur)
            launchFlight({
              kind: 'play',
              uid: o.uid,
              owner,
              from,
              to,
              w: c.landscape ? cw * 1.4 : cw,
              duration: dur,
              startBack: owner === 'opp',
              endBack: false,
              exerted: !!o.exerted,
              label: o.exerted ? `${displayName} · Exaurido` : `${displayName} · ${c.cost} {I}`,
            })
            await sleep(575)
            if (token.current !== my) return false
            commit(after)
            spawnBurst(to.x, to.y)
            await sleep(175)
          } else {
            commit(after)
            await sleep(380)
          }
          continue
        }

        if (o.op === 'quest') {
          const owner = before.cards[o.uid].owner
          const loreGain = card(before, o.uid).lore ?? 0
          const from = centerOf(`[data-uid="${o.uid}"]`)
          const to = centerOf(`[data-zone="${owner}-lore"]`)
          const id = Date.now() + Math.random()

          if (!skip && from && to) {
            setAutoArc({ id, from, to, label: `Missão (+${loreGain} {L})` })
            await sleep(240)
            if (token.current !== my) {
              setAutoArc(null)
              return false
            }
          }

          if (from && to) {
            launchSpark({ from, to, n: loreGain, owner, duration: 360 })
          }
          commit(after)
          const pop: Fx = { id, kind: 'lore', uid: o.uid, n: loreGain }
          setFx((f) => [...f, pop])
          setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1150)

          await sleep(320)
          if (token.current !== my) {
            setAutoArc(null)
            return false
          }
          setAutoArc(null)
          if (to) spawnBurst(to.x, to.y)
          await sleep(skip ? 260 : 280)
          continue
        }

        if (o.op === 'challenge') {
          const from = centerOf(`[data-uid="${o.a}"]`)
          const to = centerOf(`[data-uid="${o.b}"]`)
          const id = Date.now() + Math.random()

          if (!skip && from && to) {
            setAutoArc({ id, from, to, danger: true, label: 'Desafiar' })
            await sleep(300)
            if (token.current !== my) {
              setAutoArc(null)
              return false
            }
            setAutoArc(null)
          }

          await new Promise<void>((resolve) => {
            let settled = false
            const finish = () => {
              if (settled) return
              settled = true
              if (challengeResolveRef.current === finish) challengeResolveRef.current = null
              setChallengeView(null)
              resolve()
            }
            challengeResolveRef.current = finish
            setChallengeView({
              payload: { before, after, aUid: o.a, bUid: o.b },
              done: finish,
            })
          })

          if (token.current !== my) return false

          commit(after)
          if (to) spawnBurst(to.x, to.y, true)
          setShake(o.b)
          setTimeout(() => setShake((cur) => (cur === o.b ? null : cur)), 380)

          await sleep(400)
          continue
        }

        if (o.op === 'cleanup') {
          const doomed = Object.values(before.cards).filter(
            (x) => x.zone === 'play' && x.dmg > 0 && x.dmg >= willpower(before, x),
          )
          if (doomed.length === 0) {
            commit(after)
            continue
          }
          const dur = 470
          const targets: Pt[] = []
          for (const d of doomed) {
            const from = centerOf(`[data-uid="${d.uid}"]`)
            const to = centerOf(`[data-zone="${d.owner}-discard"]`)
            if (from && to) {
              hideWhileFlying(d.uid, dur)
              targets.push(to)
              launchFlight({
                kind: 'banish',
                uid: d.uid,
                owner: d.owner,
                from,
                to,
                w: cw,
                duration: dur,
                startBack: false,
                endBack: false,
                danger: true,
                label: 'Banido',
              })
            }
          }
          commit(after)
          await sleep(dur - 40)
          if (token.current !== my) return false
          for (const pt of targets) spawnBurst(pt.x, pt.y, true)
          await sleep(120)
          continue
        }

        if (o.op === 'sing') {
          const from = centerOf(`[data-uid="${o.uid}"]`) ?? centerOf('[data-zone="me-hand"]')
          const singerPt = centerOf(`[data-uid="${o.singer}"]`)
          const targetPt = o.target ? centerOf(`[data-uid="${o.target}"]`) : null
          if (!skip && from && singerPt) {
            hideWhileFlying(o.uid, 420)
            launchFlight({
              kind: 'sing',
              uid: o.uid,
              owner: 'me',
              from,
              to: singerPt,
              w: cw,
              duration: 420,
              startBack: false,
              endBack: false,
              label: 'Cantar (0 {I})',
            })
            await sleep(360)
            if (token.current !== my) return false
            spawnBurst(singerPt.x, singerPt.y)
          }
          if (singerPt && targetPt) {
            const aid = Date.now() + Math.random()
            setAutoArc({ id: aid, from: singerPt, to: targetPt, label: 'Let It Go' })
            await sleep(260)
            if (token.current !== my) {
              setAutoArc(null)
              return false
            }
            setAutoArc(null)
            spawnBurst(targetPt.x, targetPt.y)
          }
          commit(after)
          await sleep(380)
          continue
        }

        if (o.op === 'shift') {
          const from = centerOf(`[data-uid="${o.uid}"]`) ?? centerOf('[data-zone="me-hand"]')
          const to = centerOf(`[data-uid="${o.base}"]`)
          if (!skip && from && to) {
            hideWhileFlying(o.uid, 460)
            launchFlight({
              kind: 'shift',
              uid: o.uid,
              owner: 'me',
              from,
              to,
              w: cw,
              duration: 460,
              startBack: false,
              endBack: false,
              label: 'Shift',
            })
            await sleep(410)
            if (token.current !== my) return false
            spawnBurst(to.x, to.y)
          }
          commit(after)
          await sleep(360)
          continue
        }

        if (o.op === 'move') {
          const from = centerOf(`[data-uid="${o.uid}"]`)
          const to = centerOf(`[data-uid="${o.loc}"]`)
          if (!skip && from && to) {
            hideWhileFlying(o.uid, 440)
            launchFlight({
              kind: 'move',
              uid: o.uid,
              owner: 'me',
              from,
              to,
              w: cw,
              duration: 440,
              startBack: false,
              endBack: false,
              label: 'Mover',
            })
            await sleep(390)
            if (token.current !== my) return false
            spawnBurst(to.x, to.y)
          }
          commit(after)
          await sleep(340)
          continue
        }

        if (o.op === 'heal') {
          const from = o.source ? centerOf(`[data-uid="${o.source}"]`) : null
          const to = centerOf(`[data-uid="${o.uid}"]`)
          const healed = Math.min(before.cards[o.uid]?.dmg ?? 0, o.n)
          const id = Date.now() + Math.random()
          if (!skip && from && to) {
            setAutoArc({ id, from, to, label: `Curar ${healed}` })
            await sleep(280)
            if (token.current !== my) {
              setAutoArc(null)
              return false
            }
            setAutoArc(null)
          }
          commit(after)
          if (to) spawnBurst(to.x, to.y)
          if (healed > 0) {
            const pop: Fx = { id, kind: 'heal', uid: o.uid, n: healed }
            setFx((f) => [...f, pop])
            setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1150)
          }
          await sleep(340)
          continue
        }

        if (o.op === 'action') {
          const owner = before.cards[o.uid].owner
          const c = card(before, o.uid)
          const displayName = c.namePt ?? c.name
          const from = centerOf(`[data-uid="${o.uid}"]`) ?? centerOf(`[data-zone="${owner}-hand"]`)
          const discardPt = centerOf(`[data-zone="${owner}-discard"]`)
          const stage = stageRef.current
          const focus = stage ? { x: stage.clientWidth / 2, y: stage.clientHeight * 0.44 } : undefined
          const dur = 820

          if (from && discardPt) {
            hideWhileFlying(o.uid, dur)
            launchFlight({
              kind: 'action',
              uid: o.uid,
              owner,
              from,
              to: discardPt,
              focus,
              w: cw,
              duration: dur,
              startBack: owner === 'opp',
              endBack: false,
              danger: true,
              label: `${displayName} · ${c.cost} {I}`,
            })
            await sleep(430)
            if (token.current !== my) return false
          }

          if (o.target) {
            const targetPt = centerOf(`[data-uid="${o.target}"]`)
            const midPt = focus ?? from
            if (midPt && targetPt) {
              const aid = Date.now() + Math.random()
              setAutoArc({
                id: aid,
                from: midPt,
                to: targetPt,
                danger: true,
                label: o.banish ? 'Banir' : `-${o.dmg ?? 0} dano`,
              })
              await sleep(250)
              if (token.current !== my) {
                setAutoArc(null)
                return false
              }
              setAutoArc(null)
              spawnBurst(targetPt.x, targetPt.y, true)
            }

            if (o.banish) {
              const tOwner = before.cards[o.target].owner
              const tFrom = centerOf(`[data-uid="${o.target}"]`)
              const tDiscard = centerOf(`[data-zone="${tOwner}-discard"]`)
              if (tFrom && tDiscard) {
                hideWhileFlying(o.target, 460)
                launchFlight({
                  kind: 'banish',
                  uid: o.target,
                  owner: tOwner,
                  from: tFrom,
                  to: tDiscard,
                  w: cw,
                  duration: 460,
                  startBack: false,
                  endBack: false,
                  danger: true,
                  label: 'Banido',
                })
              }
            } else {
              setShake(o.target)
              setTimeout(() => setShake((cur) => (cur === o.target ? null : cur)), 380)
            }
          } else if (o.aoeOwner) {
            for (const x of inZone(before, o.aoeOwner, 'play')) {
              if (card(before, x.uid).type === 'Character') {
                const pt = centerOf(`[data-uid="${x.uid}"]`)
                if (pt) spawnBurst(pt.x, pt.y, true)
              }
            }
          }

          commit(after)
          await sleep(420)
          continue
        }

        if (o.op === 'lore') {
          const to = centerOf(`[data-zone="${o.who}-lore"]`)
          const playCenter = centerOf(`[data-zone="${o.who}-play"]`)
          if (playCenter && to) {
            launchSpark({ from: playCenter, to, n: o.n, owner: o.who, duration: 300 })
            await sleep(240)
            if (token.current !== my) return false
          }
          commit(after)
          if (to) spawnBurst(to.x, to.y)
          await sleep(320)
          continue
        }

        commit(after)
        await sleep(350)
      }

      if (token.current === my) setBusy(false)
      return token.current === my
    },
    [cardWidth, centerOf, hideWhileFlying, launchFlight, launchSpark, rectOf, spawnBurst],
  )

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
    cancelSequence()
    setChallengeView(null)
    setBusy(false)
    setWon(false)
    setSheet(null)
    setTg(null)
    setTgCursor(null)
    dragRef.current = null
    setDrag(null)
    setShuffling(false)
    setFx([])
    setFlights([])
    setInFlight(new Set())
    setAutoArc(null)
    setSparks([])
    setTurnBanner(null)
    const ns = replay(i, true)
    sRef.current = ns
    setS(ns)
    setIdx(i)
  }

  /** Conclui o passo atual executando a ação esperada */
  const complete = useCallback(
    async (exp: Expect, manual = false) => {
      setSheet(null)
      setTg(null)
      setTgCursor(null)
      dragRef.current = null
      setDrag(null)
      const ok = await run(expectOps(exp), { skipFlight: manual })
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
      if (sheet || challengeView || won) return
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
  }, [sheet, challengeView, won, tg, busy, e, enter, idx])

  /* Cursor vivo para o arco da canção depois de soltar sobre o cantor */
  useEffect(() => {
    if (!tg) return
    const onMove = (ev: PointerEvent) => {
      const origin = stageRef.current?.getBoundingClientRect()
      if (origin) setTgCursor({ x: ev.clientX - origin.left, y: ev.clientY - origin.top })
    }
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
    // 0a. Habilidade desencadeada de cura (ex.: Rapunzel -> Stitch)
    if (exp?.kind === 'triggerHeal' && uid === exp.uid) {
      for (const p of inZone(st, 'me', 'play')) {
        if (card(st, p.uid).type === 'Character' && p.dmg > 0) {
          const el = root.querySelector<HTMLElement>(`[data-uid="${p.uid}"]`)
          if (el && inRect(x, y, el.getBoundingClientRect(), 18)) {
            return {
              kind: 'triggerHeal',
              id: p.uid,
              label: exp.draw ? `Curar ${exp.n} · +${exp.draw} cartas` : `Curar ${exp.n}`,
            }
          }
        }
      }
      return null
    }

    // 0b. Ativar Item (ex.: Garfinho -> Rapunzel)
    if (c.type === 'Item') {
      for (const p of inZone(st, 'me', 'play')) {
        if (card(st, p.uid).type === 'Character' && p.dmg > 0) {
          const el = root.querySelector<HTMLElement>(`[data-uid="${p.uid}"]`)
          if (el && inRect(x, y, el.getBoundingClientRect(), 18)) {
            return { kind: 'activate', id: p.uid, label: 'Ativar ({E}) · Curar 1' }
          }
        }
      }
      return null
    }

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
          complete(exp, true)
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

      if (hit.kind === 'triggerHeal') {
        if (exp.kind === 'triggerHeal' && exp.uid === uid && exp.target === hit.id) {
          spawnBurst(dropX, dropY)
          complete(exp, true)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      if (hit.kind === 'activate') {
        if (exp.kind === 'activate' && exp.uid === uid && exp.target === hit.id) {
          spawnBurst(dropX, dropY)
          complete(exp, true)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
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
          complete(exp, true)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      if (hit.kind === 'shift') {
        if (exp.kind === 'shift' && exp.uid === uid && exp.base === hit.id) {
          spawnBurst(dropX, dropY)
          complete(exp, true)
        } else {
          say('Siga o destaque do guia primeiro.', 'info')
        }
        return
      }

      if (hit.kind === 'move') {
        if (exp.kind === 'move' && exp.uid === uid && exp.loc === hit.id) {
          spawnBurst(dropX, dropY)
          complete(exp, true)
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
          setTg({ kind: 'sing', uid, singer: hit.id, origin: centerOf(`[data-uid="${hit.id}"]`) })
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
      complete(exp, true)
    },
    [centerOf, complete, enter, say, spawnBurst],
  )

  const onTapCard = useCallback(
    (uid: string) => {
      if (busy) return
      const exp = eRef.current
      if (tg) {
        if (exp?.kind === 'sing' && uid === exp.target) {
          const pt = centerOf(`[data-uid="${uid}"]`)
          if (pt) spawnBurst(pt.x, pt.y)
          complete(exp, true)
        } else {
          say('Toque na carta destacada como alvo.', 'info')
        }
        return
      }
      if (exp?.kind === 'triggerHeal' && uid === exp.target) {
        const pt = centerOf(`[data-uid="${uid}"]`)
        if (pt) spawnBurst(pt.x, pt.y)
        complete(exp, false)
        return
      }
      setSheet(uid)
    },
    [busy, tg, centerOf, complete, say, spawnBurst],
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
      const origin = stageRef.current?.getBoundingClientRect()
      if (!origin) return
      const initialDrag: DragState = {
        uid,
        from,
        startX: ev.clientX,
        startY: ev.clientY,
        x: ev.clientX - origin.left,
        y: ev.clientY - origin.top,
        vx: 0,
        originX: rect.left + rect.width / 2 - origin.left,
        originY: rect.top + rect.height / 2 - origin.top,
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
      const origin = stageRef.current?.getBoundingClientRect()
      if (!prev || !origin) return
      const dist = Math.hypot(ev.clientX - prev.startX, ev.clientY - prev.startY)
      const active = prev.active || dist >= 8
      const x = ev.clientX - origin.left
      const y = ev.clientY - origin.top
      const vx = prev.vx * 0.55 + (x - prev.x) * 0.45
      const hover = active ? hitTestDrop(ev.clientX, ev.clientY, prev.uid, prev.from) : null
      const next: DragState = { ...prev, x, y, vx, active, hover }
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
      const origin = stageRef.current?.getBoundingClientRect()
      if (hit && origin) handleDrop(prev.uid, hit, ev.clientX - origin.left, ev.clientY - origin.top)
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
    if (e.kind === 'pass') return complete(e, true)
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
    complete(e, false)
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
      if (e?.kind === 'triggerHeal' && drag.uid === e.uid) {
        map.set(e.target, { label: `Curar ${e.n}` })
      } else if (c.type === 'Item') {
        for (const p of inZone(s, 'me', 'play')) {
          if (card(s, p.uid).type === 'Character' && p.dmg > 0) {
            map.set(p.uid, { label: 'Curar 1' })
          }
        }
      } else if (c.type === 'Character') {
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
    inFlight,
    tapCard: onTapCard,
    startDrag: onCardPointerDown,
    dragUid: isDragging ? drag.uid : null,
    dragFrom: isDragging ? drag.from : null,
    dropHints,
    hotDropId: isDragging ? (drag.hover?.id ?? null) : null,
    shuffling,
  }

  return (
    <TutorialHelpProvider state={s}>
      <div
        data-step={idx}
        data-busy={busy ? 1 : 0}
        data-expect={JSON.stringify(e ?? null)}
        data-dragging={isDragging ? 1 : 0}
        data-flights={flights.length}
        data-challenge={challengeView ? 1 : 0}
        className="flex h-(--tutorial-height) select-none flex-col bg-night text-fg [--tutorial-height:max(28rem,calc(100dvh-var(--site-nav-height)-1px))]"
      >
        <h1 className="sr-only">Aprender jogando</h1>
        <ChapterBar idx={idx} jump={jump} />

        <div ref={stageRef} className="tabletop relative isolate flex min-h-0 flex-1 flex-col overflow-hidden">
          <LayoutGroup>
            <Board ctx={ctx} onPass={onPass} passHl={hl.has('pass')} />
          </LayoutGroup>

          <CoachCallout
            stageRef={stageRef}
            idx={idx}
            hlIds={hlIds}
            busy={busy}
            hidden={!!sheet || !!challengeView || won || isDragging}
            next={() => enter(idx + 1)}
            back={() => idx > 0 && jump(idx - 1)}
            doForMe={doForMe}
            tg={tg}
            cancelTg={() => {
              setTg(null)
              setTgCursor(null)
            }}
          />

          {/* Camada de efeitos: cartas em voo 3D, arcos de mira, gemas de lore, faixa de turno e anéis hexagonais */}
          <DragOverlay
            drag={drag}
            s={s}
            tg={tg}
            tgCursor={tgCursor}
            bursts={bursts}
            flights={flights}
            autoArc={autoArc}
            sparks={sparks}
            turnBanner={turnBanner}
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
                className={`pointer-events-none absolute left-1/2 top-[44%] z-[60] max-w-[min(90vw,360px)] -translate-x-1/2 rounded-md border bg-night/95 px-4 py-2.5 text-center text-[0.92rem] font-semibold shadow-[0_14px_34px_rgb(0_0_0/.85)] ${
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
          {challengeView && <ChallengeShowcase payload={challengeView.payload} onDone={challengeView.done} />}
        </AnimatePresence>
        <AnimatePresence>
          {sheet && <CardSheet s={s} uid={sheet} close={() => setSheet(null)} expected={e} />}
        </AnimatePresence>
        <AnimatePresence>{won && <VictoryHub s={s} restart={() => jump(0)} jumpTo={jump} />}</AnimatePresence>
      </div>
    </TutorialHelpProvider>
  )
}

/* ------------------------------------------------------------------ */
/* Camada visual: Drag & Drop + Voos 3D das ações do oponente           */
/* ------------------------------------------------------------------ */
function DragOverlay({
  drag,
  s,
  tg,
  tgCursor,
  bursts,
  flights,
  autoArc,
  sparks,
  turnBanner,
}: {
  drag: DragState | null
  s: GS
  tg: Targeting | null
  tgCursor: Pt | null
  bursts: Burst[]
  flights: Flight[]
  autoArc: AutoArc | null
  sparks: LoreSpark[]
  turnBanner: TurnBanner | null
}) {
  const activeHand = drag?.active && drag.from === 'hand'
  const activeBoard = drag?.active && drag.from === 'board'
  const arcFrom = activeBoard ? { x: drag.originX, y: drag.originY } : tg?.origin
  const arcTo = activeBoard ? drag : tgCursor
  const arcDanger = activeBoard ? !!drag.hover?.danger : false
  const arcHot = activeBoard ? !!drag.hover : false
  const arcLabel = activeBoard ? drag.hover?.label : null

  return (
    <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden">
      {/* Faixa breve de troca de turno sobre a linha central */}
      <AnimatePresence>
        {turnBanner && (
          <motion.div
            key={turnBanner.id}
            data-turn-banner="1"
            initial={{ opacity: 0, scale: 0.9, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}
            className="absolute left-1/2 top-[47%] z-40 -translate-x-1/2 -translate-y-1/2"
          >
            <div
              className={`token-3d flex items-center gap-2 rounded-md border px-4 py-1.5 font-display text-[0.82rem] font-bold uppercase tracking-[0.14em] shadow-[0_14px_30px_rgb(0_0_0/.85)] sm:text-[0.9rem] ${
                turnBanner.owner === 'opp'
                  ? 'border-[#d9586d] bg-night/95 text-[#f7cbd2]'
                  : 'border-gold bg-night/95 text-gold-2'
              }`}
            >
              <span
                className={`inline-block h-2 w-2 rotate-45 ${
                  turnBanner.owner === 'opp' ? 'bg-[#d9586d]' : 'bg-gold'
                }`}
              />
              <span>{turnBanner.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cartas em voo 3D (compra, tinteiro com revelação e giro, jogar na mesa, banimento) */}
      {flights.map((f) => (
        <FlyingCard key={f.id} f={f} s={s} />
      ))}

      {/* Gemas de lore voando ao marcador em Missões */}
      {sparks.map((sp) => (
        <FlyingLoreSpark key={sp.id} sp={sp} />
      ))}

      {/* Carta física arrastada da mão com inclinação dinâmica e sombra de altura */}
      {activeHand && (
        <div
          data-drag-ghost="1"
          style={{
            position: 'absolute',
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

      {/* Arco curvo dourado/carmesim (arraste do jogador, canção ou ação automática do oponente) */}
      {arcFrom && arcTo && <TargetArc from={arcFrom} to={arcTo} danger={arcDanger} hot={arcHot} label={arcLabel} />}
      {autoArc && (
        <TargetArc from={autoArc.from} to={autoArc.to} danger={!!autoArc.danger} hot label={autoArc.label} />
      )}

      {/* Anel hexagonal de tinta ao soltar ou concluir uma ação */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.svg
            key={b.id}
            viewBox="0 0 80 80"
            initial={{ scale: 0.45, opacity: 0.95 }}
            animate={{ scale: 1.7, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.2, 0.7, 0.3, 1] }}
            style={{ position: 'absolute', left: b.x - 40, top: b.y - 40, width: 80, height: 80 }}
            className={b.danger ? 'text-danger' : 'text-mark'}
          >
            <path d="M40 6 70 23v34L40 74 10 57V23z" fill="none" stroke="currentColor" strokeWidth="3" />
          </motion.svg>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** Carta física animada em voo 3D (com flip real frente/verso, arco e etiqueta de ação) */
function FlyingCard({ f, s }: { f: Flight; s: GS }) {
  const c = card(s, f.uid)
  const dur = f.duration / 1000
  const startY = f.startBack ? 180 : 0
  const endY = f.endBack ? 180 : 0

  let xKeys: number[]
  let yKeys: number[]
  let scaleKeys: number[]
  let rotKeys: number[]
  let flipKeys: number[]
  let times: number[]

  if (f.kind === 'ink' && f.revealMid) {
    const midX = (f.from.x + f.to.x) / 2
    const midY = f.owner === 'opp' ? Math.max(f.from.y, f.to.y) + 76 : Math.min(f.from.y, f.to.y) - 64
    xKeys = [f.from.x, midX, midX, f.to.x]
    yKeys = [f.from.y, midY, midY, f.to.y]
    scaleKeys = [0.76, 1.22, 1.16, 0.42]
    rotKeys = [f.owner === 'opp' ? -6 : 6, 0, 0, 0]
    flipKeys = [startY, 0, 0, 180]
    times = [0, 0.28, 0.62, 1]
  } else if (f.kind === 'play') {
    const midX = (f.from.x + f.to.x) / 2
    const midY = (f.from.y + f.to.y) / 2 + (f.owner === 'opp' ? 24 : -26)
    xKeys = [f.from.x, midX, f.to.x, f.to.x]
    yKeys = [f.from.y, midY, f.to.y - 18, f.to.y]
    scaleKeys = [0.72, 1.26, 1.15, 1.0]
    rotKeys = [f.owner === 'opp' ? -8 : 8, 0, f.exerted ? 50 : 0, f.exerted ? 90 : 0]
    flipKeys = [startY, 0, 0, 0]
    times = [0, 0.3, 0.78, 1]
  } else if (f.kind === 'draw') {
    const midX = (f.from.x + f.to.x) / 2
    const midY = f.owner === 'opp' ? Math.max(f.from.y, f.to.y) + 36 : Math.min(f.from.y, f.to.y) - 42
    xKeys = [f.from.x, midX, f.to.x]
    yKeys = [f.from.y, midY, f.to.y]
    scaleKeys = [0.68, f.owner === 'opp' ? 1.04 : 1.16, f.owner === 'opp' ? 0.78 : 1.0]
    rotKeys = [f.owner === 'opp' ? 10 : -10, f.owner === 'opp' ? -4 : 4, 0]
    flipKeys = [startY, f.endBack ? 180 : 90, endY]
    times = [0, 0.5, 1]
  } else if (f.kind === 'action') {
    const midX = f.focus?.x ?? (f.from.x + f.to.x) / 2
    const midY = f.focus?.y ?? (f.from.y + f.to.y) / 2
    xKeys = [f.from.x, midX, midX, f.to.x]
    yKeys = [f.from.y, midY, midY, f.to.y]
    scaleKeys = [0.76, 1.38, 1.32, 0.56]
    rotKeys = [f.owner === 'opp' ? -8 : 8, 0, 0, 3]
    flipKeys = [startY, 0, 0, 0]
    times = [0, 0.24, 0.68, 1]
  } else if (f.kind === 'banish') {
    const midX = (f.from.x + f.to.x) / 2
    const midY = Math.min(f.from.y, f.to.y) - 36
    xKeys = [f.from.x, midX, f.to.x]
    yKeys = [f.from.y, midY, f.to.y]
    scaleKeys = [1.0, 0.94, 0.56]
    rotKeys = [0, -14, 2]
    flipKeys = [0, 0, 0]
    times = [0, 0.45, 1]
  } else {
    const midX = (f.from.x + f.to.x) / 2
    const midY = Math.min(f.from.y, f.to.y) - 44
    xKeys = [f.from.x, midX, f.to.x]
    yKeys = [f.from.y, midY, f.to.y]
    scaleKeys = [0.92, 1.18, f.kind === 'returnDeck' ? 0.58 : 1.0]
    rotKeys = [-5, 2, 0]
    flipKeys = [startY, startY, endY]
    times = [0, 0.52, 1]
  }

  return (
    <motion.div
      data-flight={f.kind}
      data-flight-owner={f.owner}
      initial={{ x: xKeys[0], y: yKeys[0], scale: scaleKeys[0], rotate: rotKeys[0], opacity: 0.96 }}
      animate={{ x: xKeys, y: yKeys, scale: scaleKeys, rotate: rotKeys, opacity: 1 }}
      transition={{ duration: dur, times, ease: [0.22, 0.8, 0.3, 1] }}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: f.w,
        marginLeft: -f.w / 2,
        marginTop: -(f.w * (c.landscape ? 0.72 : 1.4)) / 2,
        perspective: 900,
      }}
      className="will-change-transform"
    >
      <motion.div
        initial={{ rotateY: flipKeys[0] }}
        animate={{ rotateY: flipKeys }}
        transition={{ duration: dur, times, ease: [0.22, 0.8, 0.3, 1] }}
        style={{ transformStyle: 'preserve-3d' }}
        className={`relative rounded-[5%/3.5%] shadow-[0_24px_42px_rgb(0_0_0/.88)] ${
          f.danger
            ? 'ring-2 ring-danger shadow-[0_24px_42px_rgb(0_0_0/.88),0_0_22px_rgb(239_91_91/.55)]'
            : 'ring-1 ring-gold/80 shadow-[0_24px_42px_rgb(0_0_0/.88),0_0_20px_rgb(255_217_90/.35)]'
        }`}
      >
        <div style={{ backfaceVisibility: 'hidden' }}>
          <CardImage card={c} onClick={null} eager />
        </div>
        <div
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          className="absolute inset-0"
        >
          <CardBack className="h-full w-full" />
        </div>
      </motion.div>

      {f.label && (
        <span
          className={`token-3d absolute -top-3.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border px-2 py-0.5 text-[0.68rem] font-extrabold tracking-[0.03em] shadow-[0_6px_14px_rgb(0_0_0/.88)] ${
            f.danger
              ? 'border-[#ffb4a8] bg-danger text-night'
              : 'border-mark bg-gold text-night'
          }`}
        >
          <Icons text={f.label} />
        </span>
      )}
    </motion.div>
  )
}

/** Gema dourada de Lore voando em arco até o marcador ao completar uma Missão */
function FlyingLoreSpark({ sp }: { sp: LoreSpark }) {
  const cx = (sp.from.x + sp.to.x) / 2
  const cy = Math.min(sp.from.y, sp.to.y) - clamp(Math.hypot(sp.to.x - sp.from.x, sp.to.y - sp.from.y) * 0.24, 24, 90)
  const dur = sp.duration / 1000
  const opp = sp.owner === 'opp'

  return (
    <motion.div
      initial={{ x: sp.from.x, y: sp.from.y, scale: 0.65, opacity: 0.9 }}
      animate={{ x: [sp.from.x, cx, sp.to.x], y: [sp.from.y, cy, sp.to.y], scale: [0.65, 1.35, 0.9], opacity: [0.9, 1, 0.85] }}
      transition={{ duration: dur, ease: [0.22, 0.8, 0.3, 1] }}
      style={{ position: 'absolute', left: 0, top: 0, marginLeft: -16, marginTop: -16 }}
      className="pointer-events-none z-50"
    >
      <div
        className={`grid h-8 w-8 place-items-center rounded-full border shadow-[0_0_18px_rgb(255_217_90/.7)] ${
          opp ? 'border-[#f7cbd2] bg-[#521523] text-[#f7cbd2]' : 'border-mark bg-[#2b2416] text-mark'
        }`}
      >
        <GameIcon k="L" size={16} />
      </div>
    </motion.div>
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
      <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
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
          style={{ position: 'absolute', left: to.x, top: to.y - 26, transform: 'translate(-50%, -100%)' }}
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
/* Navegação da partida                                                */
/* ------------------------------------------------------------------ */
function ChapterBar({ idx, jump }: { idx: number; jump: (i: number) => void }) {
  const chapter = STEPS[Math.min(idx, STEPS.length - 1)].chapter
  return (
    <div className="shrink-0 border-b border-gilt/50 bg-night">
      <div className="mx-auto flex h-10 max-w-6xl items-center gap-3 px-4 sm:px-6">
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
      </div>
      <div className="h-[2px] bg-night-2">
        <motion.div
          className="h-full bg-gold"
          animate={{ width: `${(Math.min(idx, STEPS.length) / STEPS.length) * 100}%` }}
          transition={EASE}
        />
      </div>
    </div>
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
        <HelperText text={tgText ?? step.say} />
      </p>
      {step.note && !tg && (
        <p className="mt-1 text-[0.78rem] leading-snug text-fg-2 sm:text-[0.84rem]">
          <HelperText text={step.note} />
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
  inFlight: Set<string>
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
    <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between px-1.5 pb-1 pt-1 [--cw:min(19vw,10.2dvh,calc((var(--tutorial-height)-140px)/5.2))] sm:px-4 md:[--cw:min(11.5vw,11.2dvh,calc((var(--tutorial-height)-125px)/5.15))] lg:[--cw:min(9.4vw,12dvh,calc((var(--tutorial-height)-115px)/5.1))]">
      {/* Palco 3D com a mão do oponente sobreposta à borda superior do tapete */}
      <div className="relative flex min-h-0 w-full max-w-[1120px] flex-1 flex-col items-center justify-center px-1 sm:px-3">
        <OppHand s={s} inFlight={ctx.inFlight} />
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
function OppHand({ s, inFlight }: { s: GS; inFlight: Set<string> }) {
  const hand = inZone(s, 'opp', 'hand')
  const mid = (hand.length - 1) / 2
  return (
    <div
      data-zone="opp-hand"
      className="pointer-events-none relative z-30 -mb-5 flex h-[calc(var(--cw)*0.54)] shrink-0 items-start justify-center overflow-visible sm:-mb-6"
    >
      {hand.map((c, i) => {
        const offset = i - mid
        const hidden = inFlight.has(c.uid)
        return (
          <motion.div
            key={c.uid}
            data-uid={c.uid}
            layout
            transition={EASE}
            animate={{
              rotate: -offset * 2.8,
              y: Math.max(0, 6 - Math.abs(offset) * 1.4),
              opacity: hidden ? 0 : 1,
            }}
            className="w-[calc(var(--cw)*0.62)] origin-top drop-shadow-[0_10px_14px_rgb(0_0_0/.85)]"
            style={{
              marginLeft: i ? 'calc(var(--cw) * -0.24)' : 0,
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
  const inks: InkId[] = mine ? ['Amber', 'Sapphire'] : ['Ruby', 'Steel']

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
            {inks.map((ink) => (
              <InkColorIcon key={ink} ink={ink} size={13} standalone />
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
  const { s, shuffling, inFlight } = ctx
  const ink = inZone(s, owner, 'ink')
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
              layout
              initial={{ scale: 1.15, opacity: 0.5 }}
              animate={{ scale: 1, opacity: inFlight.has(c.uid) ? 0 : 1 }}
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
              initial={{ scale: 1.08, opacity: 0.4 }}
              animate={{ scale: 1, opacity: inFlight.has(top.uid) ? 0 : 1 }}
              transition={{ duration: 0.2 }}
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
        </motion.div>
        <motion.span
          key={s.deckCount[owner]}
          initial={{ scale: 1.25 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.22 }}
          className="token-3d absolute -bottom-1.5 -right-1.5 z-10 grid min-w-[20px] place-items-center rounded-full border border-gold-2/70 bg-night px-1 py-0.5 text-[0.62rem] font-bold leading-none tabular-nums text-gold-2"
        >
          {s.deckCount[owner]}
        </motion.span>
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
  const { s, hl, dimming, fx, dragUid, dropHints, hotDropId, inFlight } = ctx
  const c = card(s, inst.uid)
  const on = hl.has(inst.uid)
  const isSource = dragUid === inst.uid
  const dropHint = dropHints.get(inst.uid)
  const isHot = hotDropId === inst.uid
  const hidden = inFlight.has(inst.uid)
  const lunge = fx.find((f) => f.kind === 'lunge' && f.uid === inst.uid)
  const pops = fx.filter((f) => f.uid === inst.uid && f.kind !== 'lunge')
  const width = c.landscape ? 'calc(var(--cw) * 1.4)' : 'var(--cw)'
  const base = inst.under ? card(s, inst.under) : null
  const canDrag = inst.owner === 'me' && (c.type === 'Character' || c.type === 'Item')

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
      layout
      initial={{ scale: 1.12, y: -8, opacity: 0.75 }}
      transition={lunge ? { duration: 0.42, times: [0, 0.42, 1], ease: [0.22, 0.85, 0.3, 1] } : EASE}
      animate={
        hidden
          ? { opacity: 0, scale: 0.96 }
          : lunge
            ? { x: [0, lunge.dx ?? 0, 0], y: [0, lunge.dy ?? 0, 0], scale: [1, 1.14, 1], opacity: 1 }
            : ctx.shake === inst.uid
              ? { x: [0, -7, 7, -5, 5, 0], opacity: 1 }
              : {
                  y: isSource ? -10 : isHot ? -6 : on ? -5 : 0,
                  x: 0,
                  scale: isSource || isHot ? 1.06 : on ? 1.03 : 1,
                  opacity: dimming && !on ? 0.45 : 1,
                }
      }
      whileHover={dragUid || lunge ? undefined : { y: -7, scale: 1.05 }}
      className={`card-on-mat relative shrink-0 ${
        canDrag ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer'
      } ${lunge ? 'z-40' : on || isSource || dropHint ? 'z-20' : 'z-10'}`}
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
        <div className="pointer-events-none absolute -right-2.5 -top-2.5 z-30">
          <DamageDice value={inst.dmg} size="sm" />
        </div>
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
            className="token-3d pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-2.5 py-0.5 text-sm font-bold text-night"
          >
            {p.kind === 'heal' ? `-${p.n} dano` : `+${p.n} lore`}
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
  const { s, hl, dimming, dragUid, inFlight } = ctx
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
        const hidden = inFlight.has(c.uid)
        const offset = i - mid
        const angle = on ? 0 : offset * spread
        const arcY = on ? -14 : Math.pow(Math.abs(offset), 1.5) * 2.2
        return (
          <motion.div
            key={c.uid}
            layout
            transition={EASE}
            animate={{
              rotate: angle,
              y: arcY,
              opacity: hidden ? 0 : draggingThis ? 0.14 : dimming && !on ? 0.5 : 1,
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
      return 'Arraste este personagem até Terras do Reino para movê-lo.'
    case 'triggerHeal':
      return 'Arraste esta carta até o Stitch (ou toque nele) para curar 3 de dano e comprar 3 cartas.'
    case 'activate':
      return 'Arraste este Item até a Rapunzel para exauri-lo e curar 1 de dano.'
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
              {tr ? 'Ver original (EN)' : 'Ver tradução do fansite'}
            </button>
            {!!c.illustrators?.length && <p className="mt-2 text-[13px] text-fg-3">Ilustração de {c.illustrators.join(', ')}</p>}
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
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.76rem]">
                {kws.map((k) => (
                  <span key={k} className="rounded border border-gilt/60 bg-night-2 px-1.5 py-0.5 font-semibold text-gold-2">
                    {k}
                  </span>
                ))}
                {i.drying && (
                  <span className="rounded border border-line bg-night-2 px-1.5 py-0.5 text-fg-2">Secando</span>
                )}
                {i.dmg > 0 && (
                  <span className="inline-flex items-center gap-1 rounded border border-danger/50 bg-danger/15 py-0.5 pl-1 pr-2 font-semibold text-danger">
                    <DamageDice value={i.dmg} size="sm" animateRoll={false} className="-my-1.5 scale-[0.78]" />
                    <span>dano</span>
                  </span>
                )}
              </div>
            )}

            {c.pt.length > 0 && (
              <div className="mt-3 space-y-1.5 text-[0.86rem] leading-snug text-fg-2">
                {c.pt.map((l, k) => (
                  <p key={k}>
                    <HelperText text={l} excludeCardKey={i.key} />
                  </p>
                ))}
              </div>
            )}

            {tip && (
              <p className="mt-auto pt-3 text-[0.8rem] italic text-gold-2/90">
                <HelperText text={tip} excludeCardKey={i.key} />
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
