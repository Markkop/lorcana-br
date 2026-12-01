import type { InkId } from '../data/inks'
import featuredRaw from '../data/featured.json'

export type CardType = 'Character' | 'Action' | 'Song' | 'Item' | 'Location'

export interface Card {
  key?: string
  id: string
  name: string
  version?: string
  namePt?: string
  versionPt?: string
  inks: InkId[]
  cost: number
  inkwell: boolean
  type: CardType
  classifications: string[]
  illustrators?: string[]
  strength?: number
  willpower?: number
  lore?: number
  move?: number
  rarity: string
  set: string
  setName?: string
  num: string
  en: string[]
  pt: string[]
  flavorEn?: string
  flavorPt?: string
  img: string
  imgSmall: string
  landscape: boolean
  reviewed: boolean
}

export const FEATURED: Record<string, Card> = featuredRaw as unknown as Record<string, Card>

export function fc(key: string): Card {
  const c = FEATURED[key]
  if (!c) throw new Error('Carta não encontrada: ' + key)
  return c
}

/** Formato compacto de public/data/cards.json */
interface Compact {
  i: string
  n: string
  v?: string
  np?: string
  vp?: string
  k: InkId[]
  c: number
  w: 0 | 1
  t: CardType
  cl?: string[]
  a?: string[]
  s?: number
  h?: number
  l?: number
  m?: number
  r: string
  st: string
  no: string
  e: string
  p: string
  fe?: string
  fp?: string
  q: string
  rv?: 1
}

let cache: Promise<{ cards: Card[]; sets: { code: string; name: string }[] }> | null = null

const IMG = 'https://cards.lorcast.io/card/digital'

export function loadAllCards() {
  if (!cache) {
    cache = fetch('/data/cards.json')
      .then((r) => r.json())
      .then((d: { sets: { code: string; name: string }[]; cards: Compact[] }) => {
        const setName = Object.fromEntries(d.sets.map((s) => [s.code, s.name]))
        const cards = d.cards.map<Card>((x) => ({
          id: x.i,
          name: x.n,
          version: x.v,
          namePt: x.np,
          versionPt: x.vp,
          inks: x.k,
          cost: x.c,
          inkwell: !!x.w,
          type: x.t,
          classifications: x.cl ?? [],
          illustrators: x.a,
          strength: x.s,
          willpower: x.h,
          lore: x.l,
          move: x.m,
          rarity: x.r,
          set: x.st,
          setName: setName[x.st],
          num: x.no,
          en: x.e ? x.e.split('\n') : [],
          pt: x.p ? x.p.split('\n') : [],
          flavorEn: x.fe,
          flavorPt: x.fp,
          img: `${IMG}/large/${x.i}.avif?${x.q}`,
          imgSmall: `${IMG}/normal/${x.i}.avif?${x.q}`,
          landscape: x.t === 'Location',
          reviewed: !!x.rv,
        }))
        return { cards, sets: d.sets }
      })
  }
  return cache
}

export const TYPE_PT: Record<CardType, string> = {
  Character: 'Personagem',
  Action: 'Ação',
  Song: 'Canção',
  Item: 'Item',
  Location: 'Local',
}

export const RARITY_PT: Record<string, string> = {
  Common: 'Comum',
  Uncommon: 'Incomum',
  Rare: 'Rara',
  Super_rare: 'Super Rara',
  Legendary: 'Lendária',
  Epic: 'Épica',
  Enchanted: 'Encantada',
  Iconic: 'Icônica',
  Promo: 'Promo',
}

export const CLASS_PT: Record<string, string> = {
  Storyborn: 'Nascido da História',
  Dreamborn: 'Nascido do Sonho',
  Floodborn: 'Nascido da Enchente',
  Hero: 'Herói',
  Villain: 'Vilão',
  Ally: 'Aliado',
  Princess: 'Princesa',
  Prince: 'Príncipe',
  King: 'Rei',
  Queen: 'Rainha',
  Sorcerer: 'Feiticeiro',
  Mentor: 'Mentor',
  Pirate: 'Pirata',
  Alien: 'Alienígena',
  Inventor: 'Inventor',
  Super: 'Super',
  Captain: 'Capitão',
  Detective: 'Detetive',
  Madrigal: 'Madrigal',
  Deity: 'Divindade',
  Whisper: 'Sussurro',
  Fairy: 'Fada',
  Toy: 'Brinquedo',
  Vineling: 'Trepadeira',
  Team: 'Equipe',
  Dragon: 'Dragão',
  Knight: 'Cavaleiro',
  Racer: 'Piloto',
  Monster: 'Monstro',
  'Seven Dwarfs': 'Sete Anões',
  Hunny: 'Mel',
  Robot: 'Robô',
  Puppy: 'Filhote',
  Gargoyle: 'Gárgula',
  'Red Panda': 'Panda-vermelho',
  Musketeer: 'Mosqueteiro',
  Broom: 'Vassoura',
  Tigger: 'Tigrão',
  Hyena: 'Hiena',
  Ghost: 'Fantasma',
  Illusion: 'Ilusão',
  Coconut: 'Coco',
  Titan: 'Titã',
  Dinosaur: 'Dinossauro',
  Giant: 'Gigante',
  Boss: 'Chefe',
}

export const typeLine = (c: Card, pt: boolean) =>
  [
    c.type === 'Song' ? (pt ? 'Ação · Canção' : 'Action · Song') : pt ? TYPE_PT[c.type] : c.type,
    ...c.classifications.map((x) => (pt ? CLASS_PT[x] ?? x : x)),
  ].join(' · ')
