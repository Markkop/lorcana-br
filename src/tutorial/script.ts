import type { Op, Owner } from './engine'

export type Expect =
  | { kind: 'next'; label?: string }
  | { kind: 'mulligan'; uid: string }
  | { kind: 'ink' | 'play' | 'quest'; uid: string; fail?: boolean }
  | { kind: 'challenge'; uid: string; target: string }
  | { kind: 'sing'; uid: string; singer: string; target: string }
  | { kind: 'shift'; uid: string; base: string }
  | { kind: 'move'; uid: string; loc: string }
  | { kind: 'pass' }

export interface Step {
  chapter: string
  say: string
  note?: string
  hl?: string[]
  auto?: Op[]
  expect: Expect
  /** frase curta mostrada quando o jogador acerta */
  win?: string
}

const turn = (who: Owner): Op[] => [{ op: 'turn', who }, { op: 'phase', p: 1 }, { op: 'phase', p: 2 }]
const main: Op = { op: 'phase', p: 3 }

export function expectOps(e: Expect): Op[] {
  switch (e.kind) {
    case 'mulligan':
      return [{ op: 'returnDeck', uid: e.uid }, { op: 'draw', who: 'me' }]
    case 'ink':
      return [{ op: 'ink', uid: e.uid }]
    case 'play':
      return [{ op: 'play', uid: e.uid }]
    case 'quest':
      return e.fail ? [] : [{ op: 'quest', uid: e.uid }]
    case 'challenge':
      return [{ op: 'challenge', a: e.uid, b: e.target }, { op: 'cleanup' }]
    case 'sing':
      return [{ op: 'sing', uid: e.uid, singer: e.singer, target: e.target }]
    case 'shift':
      return [{ op: 'shift', uid: e.uid, base: e.base }]
    case 'move':
      return [{ op: 'move', uid: e.uid, loc: e.loc }]
    case 'pass':
      return [{ op: 'phase', p: 4 }]
    default:
      return []
  }
}

const N = (label?: string): Expect => ({ kind: 'next', label })

export const STEPS: Step[] = [
  /* -------------------- PREPARAÇÃO -------------------- */
  {
    chapter: 'Preparação',
    say: 'Partida guiada, passo a passo.',
    note: 'Arraste as cartas para agir. Toque em qualquer carta para ler e traduzir.',
    expect: N('Começar'),
  },
  { chapter: 'Preparação', say: 'Sua metade embaixo. Oponente em cima.', hl: ['opp-area', 'me-area'], expect: N() },
  { chapter: 'Preparação', say: 'Objetivo: chegar a 20 de lore {L} primeiro.', hl: ['me-lore', 'opp-lore'], expect: N() },
  {
    chapter: 'Preparação',
    say: 'Decks de 60 cartas e até 2 tintas. Seu: Âmbar e Safira.',
    hl: ['me-deck', 'opp-deck'],
    expect: N(),
  },
  {
    chapter: 'Preparação',
    say: 'Cada um compra 7 cartas.',
    hl: ['me-hand'],
    auto: [
      { op: 'draw', who: 'me', n: 7 },
      { op: 'draw', who: 'opp', n: 7 },
    ],
    expect: N(),
  },
  {
    chapter: 'Preparação',
    say: 'Mulligan: devolva cartas pesadas ao fundo do deck e compre novas (1 vez).',
    note: 'Hades custa 7 e não vira tinta. Arraste-o até o seu deck.',
    hl: ['m-hades-schemer'],
    expect: { kind: 'mulligan', uid: 'm-hades-schemer' },
    win: 'Carta trocada e deck embaralhado!',
  },
  {
    chapter: 'Preparação',
    say: 'Hades voltou ao fundo do deck e você comprou o Stitch Rock Star.',
    note: 'Depois de comprar, embaralhe o deck.',
    hl: ['m-stitch-rockstar'],
    expect: N('Começar turno 1'),
  },

  /* -------------------- TURNO 1 -------------------- */
  {
    chapter: 'Turno 1',
    say: 'Seu turno tem 5 fases. Quem começa não compra no 1º turno.',
    hl: ['phases'],
    auto: [...turn('me'), main],
    expect: N(),
  },
  {
    chapter: 'Turno 1',
    say: 'Arraste a Mansão McPato para o tinteiro.',
    note: '1 por turno, só cartas com anel dourado.',
    hl: ['m-mcduck-manor'],
    expect: { kind: 'ink', uid: 'm-mcduck-manor' },
    win: '+1 tinta',
  },
  {
    chapter: 'Turno 1',
    say: 'Cartas no tinteiro ficam viradas e pagam 1 {I} por turno.',
    hl: ['me-ink'],
    expect: N(),
  },
  {
    chapter: 'Turno 1',
    say: 'Arraste o Stitch para a mesa (1 {I}).',
    hl: ['m-stitch-newdog'],
    expect: { kind: 'play', uid: 'm-stitch-newdog' },
  },
  {
    chapter: 'Turno 1',
    say: 'Tente arrastar o Stitch para o Lore (Missão).',
    hl: ['m-stitch-newdog'],
    expect: { kind: 'quest', uid: 'm-stitch-newdog', fail: true },
  },
  {
    chapter: 'Turno 1',
    say: 'Tinta secando! Quem entra agora só age no próximo turno.',
    hl: ['m-stitch-newdog'],
    expect: N(),
  },
  { chapter: 'Turno 1', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 1',
    say: 'Oponente comprou, pôs tinta e jogou o Capitão Gancho.',
    note: 'Desafiante +2 ao atacar.',
    hl: ['o-captain-hook'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-robin-hood' }, { op: 'play', uid: 'o-captain-hook' }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 2 -------------------- */
  {
    chapter: 'Turno 2',
    say: 'Preparar desvira tudo. Comprar: +1 carta. Stitch secou!',
    hl: ['m-mickey-friend', 'm-stitch-newdog'],
    auto: [{ op: 'turn', who: 'me' }, { op: 'phase', p: 1 }, { op: 'phase', p: 2 }, { op: 'draw', who: 'me' }, main],
    expect: N(),
  },
  {
    chapter: 'Turno 2',
    say: 'Lilo não tem anel dourado: nunca pode ir para o tinteiro.',
    hl: ['m-lilo-wish'],
    expect: N(),
  },
  { chapter: 'Turno 2', say: 'Arraste o Mickey para o tinteiro.', hl: ['m-mickey-friend'], expect: { kind: 'ink', uid: 'm-mickey-friend' } },
  {
    chapter: 'Turno 2',
    say: 'Arraste o Stitch para o Lore: ele exaure e dá +1 {L}.',
    hl: ['m-stitch-newdog'],
    expect: { kind: 'quest', uid: 'm-stitch-newdog' },
    win: '+1 lore!',
  },
  { chapter: 'Turno 2', say: 'Com 2 tintas, arraste a Aurora para a mesa (2 {I}).', hl: ['m-aurora-regal'], expect: { kind: 'play', uid: 'm-aurora-regal' } },
  { chapter: 'Turno 2', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 2',
    say: 'Gancho saiu em missão (+1 {L}) e exauriu. Entrou o Gaston.',
    note: 'Imprudente: não faz missão e precisa desafiar.',
    hl: ['o-captain-hook', 'o-gaston', 'opp-lore'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-eeyore' }, { op: 'quest', uid: 'o-captain-hook' }, { op: 'play', uid: 'o-gaston' }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 3 -------------------- */
  {
    chapter: 'Turno 3',
    say: 'Comprou Cri-Kee. Arraste-o para o tinteiro.',
    hl: ['m-cri-kee'],
    auto: [...turn('me'), { op: 'draw', who: 'me' }, main],
    expect: { kind: 'ink', uid: 'm-cri-kee' },
  },
  {
    chapter: 'Turno 3',
    say: 'Só personagens exauridos podem ser desafiados. Gancho está aberto!',
    hl: ['o-captain-hook'],
    expect: N(),
  },
  {
    chapter: 'Turno 3',
    say: 'Desafie o Gancho com a Aurora.',
    note: 'Arraste a Aurora até o Capitão Gancho.',
    hl: ['m-aurora-regal'],
    expect: { kind: 'challenge', uid: 'm-aurora-regal', target: 'o-captain-hook' },
  },
  {
    chapter: 'Turno 3',
    say: 'Trocam dano pela força {S}. Gancho banido; Aurora ficou com 1 de dano.',
    note: 'O dano fica entre turnos.',
    hl: ['m-aurora-regal', 'opp-discard'],
    expect: N(),
  },
  { chapter: 'Turno 3', say: 'Arraste o Stitch para o Lore.', hl: ['m-stitch-newdog'], expect: { kind: 'quest', uid: 'm-stitch-newdog' } },
  {
    chapter: 'Turno 3',
    say: 'Arraste a Ariel para a mesa (3 {I}). Ela tem Cantora 5.',
    hl: ['m-ariel-singer'],
    expect: { kind: 'play', uid: 'm-ariel-singer' },
  },
  { chapter: 'Turno 3', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 3',
    say: 'Gaston (Imprudente) desafiou a Aurora. Os dois foram banidos.',
    hl: ['opp-discard', 'me-discard'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-mickey-tailor' }, { op: 'challenge', a: 'o-gaston', b: 'm-aurora-regal' }, { op: 'cleanup' }],
    expect: N(),
  },
  {
    chapter: 'Turno 3',
    say: 'Entrou Hércules exaurido, com Guarda-costas.',
    note: 'Enquanto exaurido, precisa ser desafiado primeiro.',
    hl: ['o-hercules'],
    auto: [{ op: 'play', uid: 'o-hercules', exerted: true }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 4 -------------------- */
  {
    chapter: 'Turno 4',
    say: 'Arraste Hakuna Matata para o tinteiro.',
    hl: ['m-hakuna-matata'],
    auto: [...turn('me'), { op: 'draw', who: 'me' }, main],
    expect: { kind: 'ink', uid: 'm-hakuna-matata' },
  },
  {
    chapter: 'Turno 4',
    say: 'Canções saem grátis exaurindo um personagem de custo igual ou maior.',
    note: 'Ariel (Cantora 5) canta Let It Go (5).',
    hl: ['m-let-it-go', 'm-ariel-singer'],
    expect: N(),
  },
  {
    chapter: 'Turno 4',
    say: 'Cante Let It Go com a Ariel no Hércules.',
    note: 'Arraste Let It Go até a Ariel e escolha Hércules.',
    hl: ['m-let-it-go'],
    expect: { kind: 'sing', uid: 'm-let-it-go', singer: 'm-ariel-singer', target: 'o-hercules' },
  },
  {
    chapter: 'Turno 4',
    say: 'Hércules saiu da mesa e virou tinta para o oponente.',
    hl: ['opp-ink'],
    expect: N(),
  },
  {
    chapter: 'Turno 4',
    say: 'Shift: arraste Stitch Rock Star sobre o Stitch por 4 {I}.',
    hl: ['m-stitch-rockstar'],
    expect: { kind: 'shift', uid: 'm-stitch-rockstar', base: 'm-stitch-newdog' },
  },
  {
    chapter: 'Turno 4',
    say: 'Herda o estado da base: já está seco! Arraste para o Lore (+3 {L}).',
    hl: ['m-stitch-rockstar'],
    expect: { kind: 'quest', uid: 'm-stitch-rockstar' },
  },
  { chapter: 'Turno 4', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 4',
    say: 'Peter Pan (Ímpeto) desafiou ao entrar. Rock Star aguentou 3; Peter caiu.',
    hl: ['m-stitch-rockstar', 'opp-discard'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-maleficent-dragon' }, { op: 'play', uid: 'o-peter-pan-rush' }, { op: 'challenge', a: 'o-peter-pan-rush', b: 'm-stitch-rockstar' }, { op: 'cleanup' }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 5 -------------------- */
  {
    chapter: 'Turno 5',
    say: 'Locais dão lore {L} no começo do turno. Arraste Pedra do Reino para a mesa (2 {I}).',
    hl: ['m-pride-lands'],
    auto: [...turn('me'), { op: 'draw', who: 'me' }, main],
    expect: { kind: 'play', uid: 'm-pride-lands' },
  },
  {
    chapter: 'Turno 5',
    say: 'Arraste o Rock Star até Pedra do Reino (2 {I}). Lá ele ganha +2 {W}.',
    hl: ['m-stitch-rockstar'],
    expect: { kind: 'move', uid: 'm-stitch-rockstar', loc: 'm-pride-lands' },
  },
  { chapter: 'Turno 5', say: 'Personagens em locais também fazem missão. Arraste para o Lore.', hl: ['m-stitch-rockstar'], expect: { kind: 'quest', uid: 'm-stitch-rockstar' } },
  { chapter: 'Turno 5', say: 'Arraste a Ariel para o Lore também.', hl: ['m-ariel-singer'], expect: { kind: 'quest', uid: 'm-ariel-singer' } },
  { chapter: 'Turno 5', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },

  /* -------------------- FINAL -------------------- */
  {
    chapter: 'Final',
    say: 'O ritmo segue igual até 20 de lore. Vamos acelerar…',
    hl: ['me-lore', 'opp-lore'],
    auto: [
      { op: 'turn', who: 'opp' },
      { op: 'lore', who: 'opp', n: 2 },
      { op: 'turn', who: 'me' },
      { op: 'lore', who: 'me', n: 4 },
      { op: 'turn', who: 'opp' },
      { op: 'lore', who: 'opp', n: 3 },
      { op: 'turn', who: 'me' },
      { op: 'lore', who: 'me', n: 5 },
    ],
    expect: N('Ver resultado'),
  },
]

export const CHAPTERS = [...new Set(STEPS.map((s) => s.chapter))]
