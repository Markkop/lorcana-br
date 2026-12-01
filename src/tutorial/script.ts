import type { Op, Owner } from './engine'

export type Expect =
  | { kind: 'next'; label?: string }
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
  { chapter: 'Preparação', say: 'Bem-vindo, Iluminador! Vamos jogar uma partida de verdade, passo a passo.', note: 'Eu destaco o que tocar. Você joga.', expect: N('Vamos lá') },
  { chapter: 'Preparação', say: 'Você joga embaixo. Seu oponente, em cima.', hl: ['opp-area', 'me-area'], expect: N() },
  { chapter: 'Preparação', say: 'Objetivo: juntar 20 de lore {L}. Quem chegar primeiro vence.', hl: ['me-lore', 'opp-lore'], expect: N() },
  {
    chapter: 'Preparação',
    say: 'Cada deck tem 60 cartas de até 2 tintas. O seu é Âmbar e Safira. O dele, Rubi e Aço.',
    hl: ['me-deck', 'opp-deck'],
    expect: N(),
  },
  {
    chapter: 'Preparação',
    say: 'Os dois compram 7 cartas.',
    hl: ['me-hand'],
    auto: [
      { op: 'draw', who: 'me', n: 7 },
      { op: 'draw', who: 'opp', n: 7 },
    ],
    expect: N(),
  },
  {
    chapter: 'Preparação',
    say: 'Não gostou da mão? Dá para devolver cartas e comprar outras, uma única vez (mulligan).',
    note: 'Esta mão está ótima.',
    hl: ['me-hand'],
    expect: N('Manter a mão'),
  },

  /* -------------------- TURNO 1 -------------------- */
  {
    chapter: 'Turno 1',
    say: 'Seu turno! Ele passa por 5 fases. Quem começa a partida não compra no 1º turno.',
    hl: ['phases'],
    auto: [...turn('me'), main],
    expect: N(),
  },
  {
    chapter: 'Turno 1',
    say: 'Primeiro, tinta. Coloque a Mansão McDuck no tinteiro.',
    note: 'Só cartas com o anel dourado no custo. Só 1 por turno.',
    hl: ['m-mcduck-manor'],
    expect: { kind: 'ink', uid: 'm-mcduck-manor' },
    win: 'Agora você tem 1 tinta.',
  },
  {
    chapter: 'Turno 1',
    say: 'Cada carta do tinteiro paga 1 {I} por turno. Ela fica virada para baixo.',
    hl: ['me-ink'],
    expect: N(),
  },
  {
    chapter: 'Turno 1',
    say: 'Jogue o Stitch. Ele custa 1 {I}.',
    hl: ['m-stitch-newdog'],
    expect: { kind: 'play', uid: 'm-stitch-newdog' },
  },
  {
    chapter: 'Turno 1',
    say: 'Ele acabou de chegar. Tente sair em missão com ele.',
    hl: ['m-stitch-newdog'],
    expect: { kind: 'quest', uid: 'm-stitch-newdog', fail: true },
  },
  {
    chapter: 'Turno 1',
    say: 'A tinta dele ainda está secando! Quem entra neste turno não sai em missão, não desafia e não canta.',
    note: 'Ele seca no começo do seu próximo turno.',
    hl: ['m-stitch-newdog'],
    expect: N(),
  },
  { chapter: 'Turno 1', say: 'Nada mais a fazer. Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 1',
    say: 'Vez do oponente: ele comprou, colocou tinta e jogou o Capitão Gancho.',
    note: 'Desafiante +2: fica mais forte quando ataca.',
    hl: ['o-captain-hook'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-robin-hood' }, { op: 'play', uid: 'o-captain-hook' }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 2 -------------------- */
  {
    chapter: 'Turno 2',
    say: 'Preparar: tudo seu desvira. Comprar: 1 carta. O Stitch secou!',
    hl: ['m-mickey-friend', 'm-stitch-newdog'],
    auto: [{ op: 'turn', who: 'me' }, { op: 'phase', p: 1 }, { op: 'phase', p: 2 }, { op: 'draw', who: 'me' }, main],
    expect: N(),
  },
  {
    chapter: 'Turno 2',
    say: 'Repare: a Lilo não tem o anel dourado no custo. Ela nunca pode virar tinta.',
    hl: ['m-lilo-wish'],
    expect: N(),
  },
  { chapter: 'Turno 2', say: 'Coloque o Mickey no tinteiro.', hl: ['m-mickey-friend'], expect: { kind: 'ink', uid: 'm-mickey-friend' } },
  {
    chapter: 'Turno 2',
    say: 'Mande o Stitch em missão: ele exaure (vira de lado) e você ganha o lore dele.',
    hl: ['m-stitch-newdog'],
    expect: { kind: 'quest', uid: 'm-stitch-newdog' },
    win: '+1 lore!',
  },
  { chapter: 'Turno 2', say: 'Com 2 tintas, jogue a Aurora (custo 2).', hl: ['m-aurora-regal'], expect: { kind: 'play', uid: 'm-aurora-regal' } },
  { chapter: 'Turno 2', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 2',
    say: 'O Gancho saiu em missão (+1 para ele) e ficou exaurido. Depois ele jogou o Gaston.',
    note: 'Gaston é Imprudente: não sai em missão e precisa desafiar todo turno, se puder.',
    hl: ['o-captain-hook', 'o-gaston', 'opp-lore'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-eeyore' }, { op: 'quest', uid: 'o-captain-hook' }, { op: 'play', uid: 'o-gaston' }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 3 -------------------- */
  {
    chapter: 'Turno 3',
    say: 'Turno 3: você comprou o Cri-Kee. Coloque-o no tinteiro.',
    hl: ['m-cri-kee'],
    auto: [...turn('me'), { op: 'draw', who: 'me' }, main],
    expect: { kind: 'ink', uid: 'm-cri-kee' },
  },
  {
    chapter: 'Turno 3',
    say: 'Quem está exaurido pode ser desafiado. O Gancho está exaurido!',
    hl: ['o-captain-hook'],
    expect: N(),
  },
  {
    chapter: 'Turno 3',
    say: 'Desafie o Gancho com a Aurora.',
    note: 'Toque na Aurora, escolha Desafiar e depois o alvo.',
    hl: ['m-aurora-regal'],
    expect: { kind: 'challenge', uid: 'm-aurora-regal', target: 'o-captain-hook' },
  },
  {
    chapter: 'Turno 3',
    say: 'Os dois causam dano igual à força {S}, ao mesmo tempo. Gancho levou 2 = banido. Aurora levou 1.',
    note: 'O dano fica na carta de um turno para o outro.',
    hl: ['m-aurora-regal', 'opp-discard'],
    expect: N(),
  },
  { chapter: 'Turno 3', say: 'Stitch em missão de novo.', hl: ['m-stitch-newdog'], expect: { kind: 'quest', uid: 'm-stitch-newdog' } },
  {
    chapter: 'Turno 3',
    say: 'Jogue a Ariel (custo 3). Ela é Cantora 5, guarde isso.',
    hl: ['m-ariel-singer'],
    expect: { kind: 'play', uid: 'm-ariel-singer' },
  },
  { chapter: 'Turno 3', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 3',
    say: 'Gaston é Imprudente e desafiou a Aurora: 4 de dano nela, 2 nele. Os dois foram banidos.',
    hl: ['opp-discard', 'me-discard'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-mickey-tailor' }, { op: 'challenge', a: 'o-gaston', b: 'm-aurora-regal' }, { op: 'cleanup' }],
    expect: N(),
  },
  {
    chapter: 'Turno 3',
    say: 'Depois jogou o Hércules, que tem Guarda-costas.',
    note: 'Ele pode entrar exaurido. Enquanto estiver assim, você é obrigado a desafiá-lo primeiro.',
    hl: ['o-hercules'],
    auto: [{ op: 'play', uid: 'o-hercules', exerted: true }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 4 -------------------- */
  {
    chapter: 'Turno 4',
    say: 'Turno 4. Coloque Hakuna Matata no tinteiro.',
    hl: ['m-hakuna-matata'],
    auto: [...turn('me'), { op: 'draw', who: 'me' }, main],
    expect: { kind: 'ink', uid: 'm-hakuna-matata' },
  },
  {
    chapter: 'Turno 4',
    say: 'Canções podem sair de graça: basta exaurir um personagem de custo igual ou maior que o da canção.',
    note: 'Let It Go custa 5. A Ariel é Cantora 5: ela pode cantar.',
    hl: ['m-let-it-go', 'm-ariel-singer'],
    expect: N(),
  },
  {
    chapter: 'Turno 4',
    say: 'Toque em Let It Go, escolha Cantar, depois a Ariel e por fim o Hércules.',
    hl: ['m-let-it-go'],
    expect: { kind: 'sing', uid: 'm-let-it-go', singer: 'm-ariel-singer', target: 'o-hercules' },
  },
  {
    chapter: 'Turno 4',
    say: 'O Hércules foi para o tinteiro do oponente: saiu da mesa, mas virou 1 tinta para ele.',
    hl: ['opp-ink'],
    expect: N(),
  },
  {
    chapter: 'Turno 4',
    say: 'Shift: jogue o Stitch Rock Star por cima do seu Stitch pagando só 4 {I}, em vez de 6.',
    note: 'Toque no Stitch Rock Star e escolha Shift.',
    hl: ['m-stitch-rockstar'],
    expect: { kind: 'shift', uid: 'm-stitch-rockstar', base: 'm-stitch-newdog' },
  },
  {
    chapter: 'Turno 4',
    say: 'Ele herda o estado de quem está embaixo: já está seco! Missão: +3 {L}.',
    hl: ['m-stitch-rockstar'],
    expect: { kind: 'quest', uid: 'm-stitch-rockstar' },
  },
  { chapter: 'Turno 4', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },
  {
    chapter: 'Turno 4',
    say: 'Peter Pan tem Ímpeto: pode desafiar no turno em que entra. O Rock Star aguentou 3 de dano; Peter foi banido.',
    hl: ['m-stitch-rockstar', 'opp-discard'],
    auto: [...turn('opp'), { op: 'draw', who: 'opp' }, main, { op: 'ink', uid: 'o-maleficent-dragon' }, { op: 'play', uid: 'o-peter-pan-rush' }, { op: 'challenge', a: 'o-peter-pan-rush', b: 'm-stitch-rockstar' }, { op: 'cleanup' }, { op: 'phase', p: 4 }],
    expect: N(),
  },

  /* -------------------- TURNO 5 -------------------- */
  {
    chapter: 'Turno 5',
    say: 'Locais ficam em jogo e dão lore {L} no começo do seu turno. Jogue a Pedra do Reino (custo 2).',
    hl: ['m-pride-lands'],
    auto: [...turn('me'), { op: 'draw', who: 'me' }, main],
    expect: { kind: 'play', uid: 'm-pride-lands' },
  },
  {
    chapter: 'Turno 5',
    say: 'Mova o Rock Star ferido para lá. Mover custa 2 {I}, e lá ele ganha +2 {W}.',
    note: 'Toque no Rock Star e escolha Mover.',
    hl: ['m-stitch-rockstar'],
    expect: { kind: 'move', uid: 'm-stitch-rockstar', loc: 'm-pride-lands' },
  },
  { chapter: 'Turno 5', say: 'Personagens em um local também saem em missão. Vai!', hl: ['m-stitch-rockstar'], expect: { kind: 'quest', uid: 'm-stitch-rockstar' } },
  { chapter: 'Turno 5', say: 'A Ariel também.', hl: ['m-ariel-singer'], expect: { kind: 'quest', uid: 'm-ariel-singer' } },
  { chapter: 'Turno 5', say: 'Passe o turno.', hl: ['pass'], expect: { kind: 'pass' } },

  /* -------------------- FINAL -------------------- */
  {
    chapter: 'Final',
    say: 'Daqui em diante é o mesmo ritmo: tinta, jogar, missão, desafiar. Vamos acelerar…',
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
