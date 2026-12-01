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
  | { op: 'returnDeck'; uid: string }
  | { op: 'ink'; uid: string }
  | { op: 'play'; uid: string; exerted?: boolean }
  | { op: 'quest'; uid: string }
  | { op: 'challenge'; a: string; b: string }
  | { op: 'cleanup' }
  | { op: 'sing'; uid: string; singer: string; target?: string }
  | { op: 'shift'; uid: string; base: string }
  | { op: 'move'; uid: string; loc: string }
  | { op: 'heal'; uid: string; n: number; source?: string; exertSource?: boolean }
  | { op: 'action'; uid: string; target?: string; dmg?: number; banish?: boolean; aoeOwner?: Owner; singer?: string }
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
export const resist = (c: Card) => {
  const m = line(c, /^Resist \+(\d+)/)
  return m ? +m[1] : 0
}

/* ---------- estado inicial ---------- */
type DeckEntry = string | [key: string, uid: string]

const ME_DECK: DeckEntry[] = [
  'stitch-newdog',
  'aurora-regal',
  'ariel-singer',
  'lilo-wish',
  'mcduck-manor',
  'let-it-go',
  'hades-schemer',
  'stitch-rockstar',
  'mickey-friend',
  'cri-kee',
  'hakuna-matata',
  'pride-lands',
  // Turnos 6 a 8 (partida completa até 20 de lore, sem acelerar)
  'rapunzel-healing',
  'dinglehopper',
  'pumbaa',
  'aurora-guardian',
  'heihei',
  'moana',
]

const OPP_DECK: DeckEntry[] = [
  'captain-hook',
  'gaston',
  'hercules',
  'peter-pan-rush',
  'robin-hood',
  'eeyore',
  'fire-cannons',
  'mickey-tailor',
  'maleficent-dragon',
  'dragon-fire',
  'grab-your-sword',
  // Turnos 5 a 8 (2ª cópia de Ió com Resistência +1 e reforços)
  ['eeyore', 'o-eeyore-2'],
  ['robin-hood', 'o-robin-hood-2'],
  'simba-heir',
  ['gaston', 'o-gaston-2'],
]

export const UID: Record<string, string> = {}
export function initial(): GS {
  const cards: Record<string, Inst> = {}
  let seq = 0
  const add = (owner: Owner, entry: DeckEntry) => {
    const key = Array.isArray(entry) ? entry[0] : entry
    const uid = Array.isArray(entry) ? entry[1] : (owner === 'me' ? 'm-' : 'o-') + key
    if (!UID[key]) UID[key] = uid
    cards[uid] = { uid, key, owner, zone: 'deck', seq: seq++, exerted: false, dmg: 0, drying: false }
  }
  ME_DECK.forEach((e) => add('me', e))
  OPP_DECK.forEach((e) => add('opp', e))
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
  if (s.active !== 'me') return 'Espere seu turno.'
  switch (kind) {
    case 'ink':
      if (!c.inkwell) return 'Sem anel dourado no custo.'
      if (s.inked) return 'Já usou o tinteiro neste turno.'
      return null
    case 'play':
      if (c.type === 'Song' || c.type === 'Action' || c.type === 'Character' || c.type === 'Item' || c.type === 'Location')
        return readyInk(s, 'me') < c.cost ? `Falta tinta (${readyInk(s, 'me')}/${c.cost}).` : null
      return null
    case 'shift': {
      const cost = shiftCost(c)
      if (cost == null) return null
      if (!inZone(s, 'me', 'play').some((x) => card(s, x.uid).name === c.name && x.uid !== uid)) return `Precisa de ${c.name} em jogo.`
      return readyInk(s, 'me') < cost ? `Shift custa ${cost} tinta.` : null
    }
    case 'quest':
      if (i.exerted) return 'Já está exaurido.'
      if (i.drying) return 'Secando: entrou neste turno.'
      if (has(c, 'Reckless')) return 'Imprudente: não faz missão.'
      return null
    case 'challenge':
      if (i.exerted) return 'Já está exaurido.'
      if (i.drying && !has(c, 'Rush')) return 'Secando: entrou neste turno.'
      if (!inZone(s, 'opp', 'play').some((x) => x.exerted && card(s, x.uid).type === 'Character')) return 'Nenhum alvo exaurido.'
      return null
    case 'move': {
      const locs = inZone(s, 'me', 'play').filter((x) => card(s, x.uid).type === 'Location')
      if (!locs.length) return 'Sem local em jogo.'
      const mv = Math.min(...locs.map((l) => card(s, l.uid).move ?? 0))
      return readyInk(s, 'me') < mv ? `Mover custa ${mv} tinta.` : null
    }
    case 'sing': {
      const singers = inZone(s, 'me', 'play').filter((x) => !x.exerted && !x.drying && card(s, x.uid).type === 'Character' && singerValue(card(s, x.uid)) >= c.cost)
      return singers.length ? null : `Precisa de personagem pronto de custo ${c.cost}+.`
    }
    case 'activate':
      if (i.exerted) return 'Este item já foi exaurido neste turno.'
      return null
    case 'triggerHeal':
      return null
  }
  return null
}

/** Ações possíveis para uma carta (para o menu) */
export function actionsFor(s: GS, uid: string): { kind: string; label: string }[] {
  const i = s.cards[uid]
  const c = card(s, uid)
  if (i.owner !== 'me') return []
  if (i.zone === 'hand') {
    const out = [{ kind: 'ink', label: 'Tinteiro' }]
    if (c.type === 'Song') out.push({ kind: 'sing', label: 'Cantar (grátis)' })
    out.push({ kind: 'play', label: `Jogar · ${c.cost} {I}` })
    const sc = shiftCost(c)
    if (sc != null) out.push({ kind: 'shift', label: `Shift · ${sc} {I}` })
    return out
  }
  if (i.zone === 'play' && c.type === 'Character')
    return [
      { kind: 'quest', label: `Missão · +${c.lore ?? 0} {L}` },
      { kind: 'challenge', label: 'Desafiar' },
      { kind: 'move', label: 'Mover' },
    ]
  if (i.zone === 'play' && c.type === 'Item') return [{ kind: 'activate', label: 'Ativar ({E})' }]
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
          s.lore[o.who] = Math.min(20, s.lore[o.who] + (card(s, l.uid).lore ?? 0))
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
    case 'returnDeck': {
      const owner = s.cards[o.uid].owner
      moveTo(s, o.uid, 'deck')
      s.deckCount[owner]++
      log(`${WHO(owner)} devolveu ${nm(s, o.uid)} ao deck`, owner)
      break
    }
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
      s.lore[i.owner] = Math.min(20, s.lore[i.owner] + (card(s, o.uid).lore ?? 0))
      log(`${nm(s, o.uid)} saiu em missão: +${card(s, o.uid).lore ?? 0} lore`, i.owner)
      break
    }
    case 'challenge': {
      const a = s.cards[o.a]
      const b = s.cards[o.b]
      const ca = card(s, o.a)
      const cb = card(s, o.b)
      a.exerted = true
      b.dmg += Math.max(0, (ca.strength ?? 0) + challenger(ca) - resist(cb))
      if (cb.type === 'Character') a.dmg += Math.max(0, (cb.strength ?? 0) - resist(ca))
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
    case 'heal': {
      const target = s.cards[o.uid]
      if (o.source && o.exertSource) s.cards[o.source].exerted = true
      const healed = Math.min(target.dmg, o.n)
      target.dmg -= healed
      log(`${nm(s, o.uid)} curou ${healed} de dano`, target.owner)
      break
    }
    case 'action': {
      const i = s.cards[o.uid]
      const c = card(s, o.uid)
      if (o.singer) s.cards[o.singer].exerted = true
      else payInk(s, i.owner, c.cost)
      moveTo(s, o.uid, 'discard')
      if (o.target) {
        const t = s.cards[o.target]
        const ct = card(s, o.target)
        if (o.banish) {
          log(`${nm(s, o.uid)} baniu ${nm(s, o.target)}`, i.owner)
          moveTo(s, o.target, 'discard')
        } else if (o.dmg) {
          const dealt = Math.max(0, o.dmg - resist(ct))
          t.dmg += dealt
          log(`${nm(s, o.uid)} causou ${dealt} de dano em ${nm(s, o.target)}`, i.owner)
        }
      } else if (o.aoeOwner && o.dmg) {
        for (const x of inZone(s, o.aoeOwner, 'play')) {
          const cx = card(s, x.uid)
          if (cx.type === 'Character') {
            x.dmg += Math.max(0, o.dmg - resist(cx))
          }
        }
        log(`${nm(s, o.uid)} causou ${o.dmg} de dano em cada personagem`, i.owner)
      }
      break
    }
    case 'lore':
      s.lore[o.who] = Math.min(20, s.lore[o.who] + o.n)
      log(`${WHO(o.who)}: +${o.n} lore em missões`, o.who)
      break
  }
  return s
}
