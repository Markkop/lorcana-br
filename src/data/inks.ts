export type InkId = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel'

export interface InkInfo {
  id: InkId
  pt: string
  nick: string
  color: string
  vibe: string
  traits: string[]
  cards: string[]
  pairs: InkId[]
}

export const INKS: InkInfo[] = [
  {
    id: 'Amber',
    pt: 'Âmbar',
    nick: 'amarelo',
    color: '#f4b223',
    vibe: 'Muitos personagens juntos, cura e canções.',
    traits: ['Remove dano', 'Canções e Cantores', 'Guarda-costas', 'Personagens baratos'],
    cards: ['stitch-rockstar', 'ariel-singer', 'hakuna-matata', 'rapunzel-healing'],
    pairs: ['Amethyst', 'Steel'],
  },
  {
    id: 'Amethyst',
    pt: 'Ametista',
    nick: 'roxo',
    color: '#9a4fa8',
    vibe: 'Compra cartas, manipula o tabuleiro e confunde.',
    traits: ['Compra de cartas', 'Devolve à mão', 'Move dano', 'Desafiante'],
    cards: ['elsa-winter', 'friends-other-side', 'magic-mirror', 'rajah'],
    pairs: ['Steel', 'Sapphire'],
  },
  {
    id: 'Emerald',
    pt: 'Esmeralda',
    nick: 'verde',
    color: '#2a9d4a',
    vibe: 'Difícil de pegar: some, desvia e atrapalha.',
    traits: ['Evasivo', 'Proteção', 'Descarte do oponente', 'Surpresas'],
    cards: ['genie-job', 'mother-gothel', 'aladdin-ali', 'iago'],
    pairs: ['Ruby', 'Sapphire'],
  },
  {
    id: 'Ruby',
    pt: 'Rubi',
    nick: 'vermelho',
    color: '#d3082f',
    vibe: 'Rápido e agressivo: desafia e bane.',
    traits: ['Ímpeto', 'Banir personagens', 'Evasivo', 'Imprudente'],
    cards: ['maleficent-dragon', 'mickey-tailor', 'gaston', 'dragon-fire'],
    pairs: ['Amethyst', 'Sapphire'],
  },
  {
    id: 'Sapphire',
    pt: 'Safira',
    nick: 'azul',
    color: '#0a8fd0',
    vibe: 'Tinta extra, itens e controle do deck.',
    traits: ['Rampa de tinta', 'Itens', 'Olhar o topo do deck', 'Jogadas grandes'],
    cards: ['aurora-guardian', 'hades-schemer', 'let-it-go', 'fishbone-quill'],
    pairs: ['Steel', 'Amber'],
  },
  {
    id: 'Steel',
    pt: 'Aço',
    nick: 'cinza',
    color: '#9aa6b6',
    vibe: 'Personagens fortes, dano direto e defesa.',
    traits: ['Causa dano', 'Resistência', 'Guarda-costas', 'Itens de combate'],
    cards: ['hercules', 'simba-heir', 'fire-cannons', 'grab-your-sword'],
    pairs: ['Amber', 'Sapphire'],
  },
]

export const INK_BY_ID = Object.fromEntries(INKS.map((i) => [i.id, i])) as Record<InkId, InkInfo>
