import type { InkId } from './inks'
import decks from './product-decks.json'

export type DeckLine = { id: string; q: number; foil?: 1 }

export interface ProductDeck {
  key: string
  name: string
  inks: InkId[]
  lead: string
  style: string
  /** cartas foil confirmadas por fontes */
  foilNote?: string
}

export interface Product {
  slug: string
  kind: string
  title: string
  short: string
  set: string
  setName: string
  release: string
  inks: InkId[]
  blurb: string
  contents: { icon: string; n?: string; label: string; sub?: string }[]
  decks: ProductDeck[]
  boosters?: { set: string; setName: string; count: number }
  promo?: boolean
  note?: string
  sources: { label: string; url: string }[]
}

export const DECKS = decks as unknown as Record<string, DeckLine[]> & { covers: Record<string, string[]> }

const STARTER_SOLO = (setName: string) => [
  { icon: '🃏', n: '60', label: 'cartas prontas para jogar', sub: 'inclui 2 cartas foil' },
  { icon: '🎁', n: '1', label: `booster de ${setName}`, sub: '12 cartas aleatórias' },
  { icon: '🔴', n: '11', label: 'marcadores de dano' },
  { icon: '🗺️', n: '1', label: 'tapete de papel' },
  { icon: '📘', n: '1', label: 'guia de regras rápidas' },
]

export const PRODUCTS: Product[] = [
  {
    slug: 'archazia-ametista-aco',
    kind: 'Deck Inicial',
    title: "Archazia's Island · Ametista e Aço",
    short: 'Ametista e Aço',
    set: '7',
    setName: "Archazia's Island",
    release: 'Coleção 7 · 2025',
    inks: ['Amethyst', 'Steel'],
    blurb: 'Ilusões fantasmagóricas e o Jafar, que traz de volta os aliados banidos.',
    contents: STARTER_SOLO("Archazia's Island"),
    decks: [{ key: 'ai-amethyst-steel', name: 'Jafar & Iago', inks: ['Amethyst', 'Steel'], lead: 'Jafar', style: 'Ilusões baratas que voltam para a mão quando banidas.' }],
    boosters: { set: '7', setName: "Archazia's Island", count: 1 },
    sources: [
      { label: 'StarCityGames (lista)', url: 'https://starcitygames.com/lorcana-archazias-island-starter-deck-amethyst-steel-sld-lor-int-007-en-amethyststeel/' },
      { label: 'Bleeding Cool (lista e foils)', url: 'https://bleedingcool.com/collectibles/disney-lorcana-arcazias-island-amethyst-steel-starter-deck-revealed/' },
    ],
  },
  {
    slug: 'archazia-rubi-safira',
    kind: 'Deck Inicial',
    title: "Archazia's Island · Rubi e Safira",
    short: 'Rubi e Safira',
    set: '7',
    setName: "Archazia's Island",
    release: 'Coleção 7 · 2025',
    inks: ['Ruby', 'Sapphire'],
    blurb: 'Bela, Fera e muitos itens: inventores que constroem vantagem.',
    contents: STARTER_SOLO("Archazia's Island"),
    decks: [{ key: 'ai-ruby-sapphire', name: 'Bela & Fera', inks: ['Ruby', 'Sapphire'], lead: 'Bela', style: 'Itens e inventores: jogue itens baratos e transforme-os em lore.' }],
    boosters: { set: '7', setName: "Archazia's Island", count: 1 },
    sources: [
      { label: 'StarCityGames (lista)', url: 'https://starcitygames.com/lorcana-archazias-island-starter-deck-ruby-sapphire-sld-lor-int-007-en-rubysapphire/' },
      { label: 'Lorcana Collectors (conteúdo e foils)', url: 'https://lorcanacollectors.com/archazias-island-ruby-sapphire-starter-deck-review/' },
    ],
  },
  {
    slug: 'jafar-ambar-ametista',
    kind: 'Deck Inicial',
    title: 'Reign of Jafar · Âmbar e Ametista',
    short: 'Âmbar e Ametista',
    set: '8',
    setName: 'Reign of Jafar',
    release: 'Coleção 8 · 2025',
    inks: ['Amber', 'Amethyst'],
    blurb: 'A família Madrigal e a Tiana: muitos personagens e canções.',
    contents: STARTER_SOLO('Reign of Jafar'),
    decks: [{ key: 'rj-amber-amethyst', name: 'Tiana & Bruno', inks: ['Amber', 'Amethyst'], lead: 'Madrigal', style: 'Muitos personagens baratos e canções que se pagam sozinhas.' }],
    boosters: { set: '8', setName: 'Reign of Jafar', count: 1 },
    sources: [
      { label: 'TheGamer (lista)', url: 'https://www.thegamer.com/disney-lorcana-starter-decks-complete-decks-cards-lists/' },
      { label: 'Lorcana Collectors (conteúdo e foils)', url: 'https://lorcanacollectors.com/reign-of-jafar-amber-amethyst-starter-deck-review/' },
    ],
  },
  {
    slug: 'jafar-rubi-aco',
    kind: 'Deck Inicial',
    title: 'Reign of Jafar · Rubi e Aço',
    short: 'Rubi e Aço',
    set: '8',
    setName: 'Reign of Jafar',
    release: 'Coleção 8 · 2025',
    inks: ['Ruby', 'Steel'],
    blurb: 'Mulan, Mushu e Stitch partindo para o ataque.',
    contents: STARTER_SOLO('Reign of Jafar'),
    decks: [{ key: 'rj-ruby-steel', name: 'Mulan & Stitch', inks: ['Ruby', 'Steel'], lead: 'Mulan', style: 'Agressivo: desafie cedo, bana personagens e corra para os 20.' }],
    boosters: { set: '8', setName: 'Reign of Jafar', count: 1 },
    note: 'Foils: as fontes dizem que são os 2 personagens da capa (Mulan e Stitch).',
    sources: [
      { label: 'TheGamer (lista)', url: 'https://www.thegamer.com/disney-lorcana-starter-decks-complete-decks-cards-lists/' },
      { label: 'StarCityGames (conteúdo)', url: 'https://starcitygames.com/lorcana-reign-of-jafar-starter-deck-ruby-steel-sld-lor-int-008-rubysteel/' },
    ],
  },
  {
    slug: 'rapunzel-kit',
    kind: 'Kit Colecionável',
    title: 'Collection Starter Set · Rapunzel',
    short: 'Rapunzel',
    set: '13',
    setName: 'Attack of the Vine!',
    release: 'Coleção 13 · Set/2026',
    inks: [],
    blurb: 'Para começar a coleção: 4 boosters, uma promo exclusiva e um portfólio.',
    contents: [
      { icon: '🎁', n: '4', label: 'boosters de Attack of the Vine!', sub: '48 cartas aleatórias' },
      { icon: '🌟', n: '1', label: 'carta promocional', sub: 'Rapunzel – Ethereal Protector (foil)' },
      { icon: '📒', n: '1', label: 'portfólio de 4 bolsos', sub: 'arte de Rapunzel – High Climber' },
      { icon: '📖', n: '1', label: 'guia do colecionador' },
    ],
    decks: [],
    boosters: { set: '13', setName: 'Attack of the Vine!', count: 4 },
    promo: true,
    note: 'Não é um deck pronto: é um kit para começar a colecionar.',
    sources: [
      { label: 'Disney Lorcana (oficial)', url: 'https://www.disneylorcana.com/en-US/product/collection-starter-set' },
      { label: 'StarCityGames', url: 'https://articles.starcitygames.com/lorcana/new-disney-lorcana-collection-starter-kit-includes-exclusive-rapunzel-promo/' },
    ],
  },
  {
    slug: 'hyperia-2p',
    kind: 'Kit Inicial',
    title: 'Hyperia City · Kit para 2 jogadores',
    short: 'Hyperia City 2P',
    set: '14',
    setName: 'Hyperia City',
    release: 'Coleção 14 · Out/2026',
    inks: ['Emerald', 'Sapphire', 'Amethyst', 'Steel'],
    blurb: 'Dois decks prontos para jogar um contra o outro, já com gotas de tinta.',
    contents: [
      { icon: '🃏', n: '2', label: 'decks de 60 cartas', sub: '2 cartas especiais em cada' },
      { icon: '📦', n: '2', label: 'caixas de deck' },
      { icon: '🔴', n: '13', label: 'marcadores', sub: 'alguns varejistas listam 17' },
      { icon: '🏆', n: '2', label: 'contadores de lore' },
      { icon: '📘', n: '1', label: 'livro de regras' },
    ],
    decks: [
      { key: 'hc-technically-terrific', name: 'Technically Terrific', inks: ['Emerald', 'Sapphire'], lead: 'Baymax', style: 'Itens e controle: Baymax e a turma do Hiro transformam gotas de tinta em vantagem.', foilNote: 'Baymax – Amped Up é foil; a 2ª foil não foi confirmada.' },
      { key: 'hc-madcap-whimsy', name: 'Madcap Whimsy', inks: ['Amethyst', 'Steel'], lead: 'Madame Min', style: 'Compra de cartas e locais, com Merlin, Arthur e Madame Min.', foilNote: 'As 2 foils deste deck não foram confirmadas.' },
    ],
    note: 'Sem boosters: só os dois decks.',
    sources: [
      { label: 'Disney Lorcana (oficial)', url: 'https://www.disneylorcana.com/en-US/product/2-player-starter-set' },
      { label: 'StarCityGames (listas)', url: 'https://starcitygames.com/lorcana-hyperia-city-2-player-starter-set-sld-lor-std-014-en/' },
    ],
  },
]

export const PRODUCT_BY_SLUG = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]))

/* Raridades e booster ------------------------------------------------ */
export const RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Super_rare', 'Legendary', 'Epic', 'Enchanted', 'Iconic'] as const
export type Rarity = (typeof RARITY_ORDER)[number]

export const RARITY_STYLE: Record<Rarity, { pt: string; color: string; bg: string }> = {
  Common: { pt: 'Comum', color: '#cfd3dc', bg: 'rgba(207,211,220,.12)' },
  Uncommon: { pt: 'Incomum', color: '#7fd6a4', bg: 'rgba(127,214,164,.12)' },
  Rare: { pt: 'Rara', color: '#e0a368', bg: 'rgba(224,163,104,.14)' },
  Super_rare: { pt: 'Super Rara', color: '#b9d3ff', bg: 'rgba(185,211,255,.14)' },
  Legendary: { pt: 'Lendária', color: '#f3d98b', bg: 'rgba(243,217,139,.16)' },
  Epic: { pt: 'Épica', color: '#f09be0', bg: 'rgba(240,155,224,.14)' },
  Enchanted: { pt: 'Encantada', color: '#a9f0ff', bg: 'linear-gradient(90deg,rgba(255,120,200,.25),rgba(120,220,255,.25),rgba(255,230,120,.25))' },
  Iconic: { pt: 'Icônica', color: '#ff9b7a', bg: 'rgba(255,155,122,.16)' },
}

/** Chance aproximada por pacote — estimativas da comunidade (a Ravensburger não publica). */
export const PACK_ODDS: Partial<Record<Rarity, string>> = {
  Super_rare: '~1 a cada 2 pacotes',
  Legendary: '~1 a cada 4 pacotes',
  Epic: '~1 a cada 10 pacotes',
  Enchanted: '~1 a cada 70–100 pacotes',
  Iconic: '~1 a cada 1.600 pacotes',
}
