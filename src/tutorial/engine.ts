/* Motor simplificado de Lorcana para a partida guiada.
 * O estado em qualquer passo é reconstruído aplicando as operações de todos os
 * passos anteriores (determinístico), então dá para voltar e pular capítulos. */
import { fc, type Card } from '../lib/cards'

export type Owner = 'me' | 'opp'
export type ZoneId = 'deck' | 'hand' | 'ink' | 'play' | 'discard' | 'under'

export interface Inst {
  uid: string
  key: string
  owner: Owner
  zone: ZoneId
  seq: number
  exerted: boolean
  dmg: number
  drying: boolean
  under?: string
  at?: string
}

export interface GS {
  cards: Record<string, Inst>
  seq: number
  lore: Record<Owner, number>
  deckCount: Record<Owner, number>
  active: Owner
  turn: Record<Owner, number>
  phase: number
  inked: boolean
  log: { t: string; who: Owner | 'sys' }[]
}

export type Op =
  | { op: 'turn'; who: Owner }
  | { op: 'phase'; p: number }
  | { op: 'draw'; who: Owner; n?: number }
  | { op: 'ink'; uid: string }
  | { op: 'play'; uid: string; exerted?: boolean }
  | { op: 'quest'; uid: string }
  | { op: 'challenge'; a: string; b: string }
  | { op: 'cleanup' }
  | { op: 'sing'; uid: string; singer: string; target?: string }
  | { op: 'shift'; uid: string; base: string }
  | { op: 'move'; uid: string; loc: string }
  | { op: 'lore'; who: Owner; n: number }

export const PHASES = ['Preparar', 'Começo', 'Comprar', 'Principal', 'Fim']

/* ---------- cartas ---------- */
export const card = (s: GS | null, uid: string): Card => fc(s ? s.cards[uid].key : uid)
const line = (c: Card, re: RegExp) => c.en.map((l) => l.match(re)).find(Boolean)
export const shiftCost = (c: Card) => {
  const m = line(c, /^Shift (\d+)/)
  return m ? +m[1] : null
}
export const singerValue = (c: Card) => {
  const m = line(c, /^Singer (\d+)/)
  return m ? +m[1] : c.cost
}
export const has = (c: Card, kw: string) => c.en.some((l) => l.startsWith(kw))
export const challenger = (c: Card) => {
  const m = line(c, /^Challenger \+(\d+)/)
  return m ? +m[1] : 0
}

/* ---------- estado inicial ---------- */
const ME_DECK = ['stitch-newdog', 'aurora-regal', 'ariel-singer', 'lilo-wish', 'mcduck-manor', 'let-it-go', 'stitch-rockstar', 'mickey-friend', 'cri-kee', 'hakuna-matata', 'pride-lands']
const OPP_DECK = ['captain-hook', 'gaston', 'hercules', 'peter-pan-rush', 'robin-hood', 'eeyore', 'fire-cannons', 'mickey-tailor', 'maleficent-dragon', 'dragon-fire', 'grab-your-sword']

export const UID: Record<string, string> = {}
export function initial(): GS {
  const cards: Record<string, Inst> = {}
  let seq = 0
  const add = (owner: Owner, key: string) => {
    const uid = (owner === 'me' ? 'm-' : 'o-') + key
    UID[key] = uid
    cards[uid] = { uid, key, owner, zone: 'deck', seq: seq++, exerted: false, dmg: 0, drying: false }
  }
  ME_DECK.forEach((k) => add('me', k))
  OPP_DECK.forEach((k) => add('opp', k))
  return { cards, seq, lore: { me: 0, opp: 0 }, deckCount: { me: 60, opp: 60 }, active: 'me', turn: { me: 0, opp: 0 }, phase: -1, inked: false, log: [] }
}

/* ---------- consultas ---------- */
export const inZone = (s: GS, owner: Owner, zone: ZoneId) =>
  Object.values(s.cards)
    .filter((c) => c.owner === owner && c.zone === zone)
    .sort((a, b) => a.seq - b.seq)

export const readyInk = (s: GS, owner: Owner) => inZone(s, owner, 'ink').filter((c) => !c.exerted).length

export const willpower = (s: GS, i: Inst) => {
  const c = card(s, i.uid)
  const loc = i.at ? card(s, i.at) : null
  const bonus = loc && loc.en.some((l) => /\+2 \{W\}/.test(l)) ? 2 : 0
  return (c.willpower ?? 0) + bonus
}

/* ---------- regras: por que uma ação é (i)legal ---------- */
export function whyNot(s: GS, kind: string, uid: string): string | null {
  const i = s.cards[uid]
  const c = card(s, uid)
  if (s.active !== 'me') return 'Espere o seu turno.'
  switch (kind) {
    case 'ink':
      if (!c.inkwell) return 'Sem o anel dourado no custo: esta carta não pode ir para o tinteiro.'
      if (s.inked) return 'Você já colocou 1 carta no tinteiro neste turno.'
      return null
    case 'play':
      if (c.type === 'Song' || c.type === 'Action' || c.type === 'Character' || c.type === 'Item' || c.type === 'Location')
        return readyInk(s, 'me') < c.cost ? `Falta tinta: custa ${c.cost} e você tem ${readyInk(s, 'me')} pronta(s).` : null
      return null
    case 'shift': {
      const cost = shiftCost(c)
      if (cost == null) return null
      if (!inZone(s, 'me', 'play').some((x) => card(s, x.uid).name === c.name && x.uid !== uid)) return `Precisa de um personagem chamado ${c.name} em jogo.`
      return readyInk(s, 'me') < cost ? `Falta tinta: o Shift custa ${cost}.` : null
    }
    case 'quest':
      if (i.exerted) return 'Já está exaurido neste turno.'
      if (i.drying) return 'Está secando: entrou neste turno, só age no próximo.'
      if (has(c, 'Reckless')) return 'Imprudente: não pode sair em missão.'
      return null
    case 'challenge':
      if (i.exerted) return 'Já está exaurido neste turno.'
      if (i.drying && !has(c, 'Rush')) return 'Está secando: entrou neste turno.'
      if (!inZone(s, 'opp', 'play').some((x) => x.exerted && card(s, x.uid).type === 'Character')) return 'Nenhum personagem do oponente está exaurido.'
      return null
    case 'move': {
      const locs = inZone(s, 'me', 'play').filter((x) => card(s, x.uid).type === 'Location')
      if (!locs.length) return 'Você não tem um local em jogo.'
      const mv = Math.min(...locs.map((l) => card(s, l.uid).move ?? 0))
      return readyInk(s, 'me') < mv ? `Falta tinta: mover custa ${mv}.` : null
    }
    case 'sing': {
      const singers = inZone(s, 'me', 'play').filter((x) => !x.exerted && !x.drying && card(s, x.uid).type === 'Character' && singerValue(card(s, x.uid)) >= c.cost)
      return singers.length ? null : `Precisa de um personagem seco e pronto de custo ${c.cost} ou mais.`
    }
  }
  return null
}

/** Ações possíveis para uma carta (para o menu) */
export function actionsFor(s: GS, uid: string): { kind: string; label: string }[] {
  const i = s.cards[uid]
  const c = card(s, uid)
  if (i.owner !== 'me') return []
  if (i.zone === 'hand') {
    const out = [{ kind: 'ink', label: 'Colocar no tinteiro' }]
    if (c.type === 'Song') out.push({ kind: 'sing', label: 'Cantar (grátis)' })
    out.push({ kind: 'play', label: `Jogar · ${c.cost} {I}` })
    const sc = shiftCost(c)
    if (sc != null) out.push({ kind: 'shift', label: `Shift · ${sc} {I}` })
    return out
  }
  if (i.zone === 'play' && c.type === 'Character')
    return [
      { kind: 'quest', label: `Sair em missão · +${c.lore ?? 0} {L}` },
      { kind: 'challenge', label: 'Desafiar' },
      { kind: 'move', label: 'Mover para um local' },
    ]
  return []
}

/* ---------- aplicação das operações ---------- */
const payInk = (s: GS, owner: Owner, n: number) => {
  for (const x of inZone(s, owner, 'ink')) {
    if (n <= 0) break
    if (!x.exerted) {
      x.exerted = true
      n--
    }
  }
}
const moveTo = (s: GS, uid: string, zone: ZoneId) => {
  const i = s.cards[uid]
  i.zone = zone
  i.seq = s.seq++
  if (zone !== 'play') {
    i.dmg = 0
    i.at = undefined
    i.drying = false
    if (zone !== 'ink') i.exerted = false
  }
}

const nm = (s: GS, uid: string) => {
  const c = card(s, uid)
  return c.namePt ?? c.name
}
const WHO = (o: Owner) => (o === 'me' ? 'Você' : 'Oponente')

export function apply(prev: GS, o: Op): GS {
  const s: GS = structuredClone(prev)
  const log = (t: string, who: Owner | 'sys' = 'sys') => {
    s.log.push({ t, who })
    if (s.log.length > 40) s.log.shift()
  }
  switch (o.op) {
    case 'turn': {
      s.active = o.who
      s.turn[o.who]++
      s.phase = 0
      s.inked = false
      log(o.who === 'me' ? `Seu turno ${s.turn.me}` : 'Turno do oponente')
      for (const x of Object.values(s.cards))
        if (x.owner === o.who) {
          if (x.zone === 'play' || x.zone === 'ink') x.exerted = false
          x.drying = false
        }
      // locais dão lore no começo do turno
      for (const l of inZone(s, o.who, 'play'))
        if (card(s, l.uid).type === 'Location' && card(s, l.uid).lore) {
          s.lore[o.who] += card(s, l.uid).lore ?? 0
          log(`${nm(s, l.uid)} deu +${card(s, l.uid).lore} lore`, o.who)
        }
      break
    }
    case 'phase':
      s.phase = o.p
      break
    case 'draw':
      for (let k = 0; k < (o.n ?? 1); k++) {
        const top = inZone(s, o.who, 'deck')[0]
        if (top) moveTo(s, top.uid, 'hand')
        s.deckCount[o.who]--
      }
      break
    case 'ink':
      log(s.cards[o.uid].owner === 'me' ? `Você pôs ${nm(s, o.uid)} no tinteiro` : 'Oponente pôs uma carta no tinteiro', s.cards[o.uid].owner)
      moveTo(s, o.uid, 'ink')
      s.inked = true
      break
    case 'play': {
      const i = s.cards[o.uid]
      const c = card(s, o.uid)
      payInk(s, i.owner, c.cost)
      moveTo(s, o.uid, 'play')
      i.drying = c.type === 'Character'
      i.exerted = !!o.exerted
      log(`${WHO(i.owner)} jogou ${nm(s, o.uid)} (${c.cost} tinta)`, i.owner)
      break
    }
    case 'quest': {
      const i = s.cards[o.uid]
      i.exerted = true
      s.lore[i.owner] += card(s, o.uid).lore ?? 0
      log(`${nm(s, o.uid)} saiu em missão: +${card(s, o.uid).lore ?? 0} lore`, i.owner)
      break
    }
    case 'challenge': {
      const a = s.cards[o.a]
      const b = s.cards[o.b]
      const ca = card(s, o.a)
      const cb = card(s, o.b)
      a.exerted = true
      b.dmg += (ca.strength ?? 0) + challenger(ca)
      if (cb.type === 'Character') a.dmg += Math.max(0, (cb.strength ?? 0) - (has(ca, 'Resist') ? 1 : 0))
      log(`${nm(s, o.a)} desafiou ${nm(s, o.b)}`, a.owner)
      break
    }
    case 'cleanup':
      for (const x of Object.values(s.cards))
        if (x.zone === 'play' && x.dmg > 0 && x.dmg >= willpower(s, x)) {
          log(`${nm(s, x.uid)} foi banido`, x.owner)
          moveTo(s, x.uid, 'discard')
        }
      break
    case 'sing': {
      s.cards[o.singer].exerted = true
      log(`${nm(s, o.singer)} cantou ${nm(s, o.uid)}`, s.cards[o.singer].owner)
      moveTo(s, o.uid, 'discard')
      if (o.target) {
        const t = s.cards[o.target]
        moveTo(s, o.target, 'ink')
        t.exerted = true
      }
      break
    }
    case 'shift': {
      const base = s.cards[o.base]
      const i = s.cards[o.uid]
      payInk(s, i.owner, shiftCost(card(s, o.uid)) ?? 0)
      i.zone = 'play'
      i.seq = base.seq
      i.exerted = base.exerted
      i.drying = base.drying
      i.dmg = base.dmg
      i.at = base.at
      i.under = o.base
      base.zone = 'under'
      log(`Shift: ${nm(s, o.uid)} sobre ${nm(s, o.base)}`, i.owner)
      break
    }
    case 'move': {
      const i = s.cards[o.uid]
      payInk(s, i.owner, card(s, o.loc).move ?? 0)
      i.at = o.loc
      log(`${nm(s, o.uid)} foi para ${nm(s, o.loc)}`, i.owner)
      break
    }
    case 'lore':
      s.lore[o.who] = Math.min(20, s.lore[o.who] + o.n)
      log(`${WHO(o.who)}: +${o.n} lore em missões`, o.who)
      break
  }
  return s
}
