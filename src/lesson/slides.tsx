import type { ComponentType } from 'react'
import { AnatomyStage, DeckStage, GoalStage, InksStage, InkwellStage, IntroStage, SetupStage, TurnStage } from './stagesA'
import { ChallengeStage, DryingStage, FinalStage, KeywordsStage, LocationStage, QuizStage, ShiftStage, SongStage, TypesStage } from './stagesB'

export interface Slide {
  id: string
  chapter: string
  emoji: string
  title: string
  lead: string
  points?: string[]
  try?: string
  wide?: boolean
  Stage: ComponentType
}

// Roteiro baseado nos tutoriais brasileiros mais assistidos:
// o que é → objetivo → deck → cores → anatomia → tinta → preparação → turno → ações → tipos → palavras-chave
export const SLIDES: Slide[] = [
  {
    id: 'bem-vindo',
    chapter: 'Introdução',
    emoji: '✨',
    title: 'Bem-vindo, Iluminador!',
    lead: 'Em Lorcana você é um Iluminador: usa tinta mágica para dar vida a personagens da Disney, os glimmers.',
    points: ['Jogo de cartas para 2 ou mais jogadores', 'Partidas de 20 a 30 minutos', 'Cartas em inglês — o site traduz pra você'],
    try: 'Toque nas manchas de tinta',
    Stage: IntroStage,
  },
  {
    id: 'objetivo',
    chapter: 'Introdução',
    emoji: '🏆',
    title: 'O objetivo: 20 de lore',
    lead: 'Quem juntar 20 de lore primeiro vence. Você ganha lore mandando personagens em missão.',
    points: ['Missão = exaurir (virar de lado) o personagem', 'Ganha o lore {L} indicado na carta', 'Perde quem precisar comprar com o deck vazio'],
    try: 'Toque nos personagens para sair em missão',
    Stage: GoalStage,
  },
  {
    id: 'deck',
    chapter: 'O deck',
    emoji: '🃏',
    title: 'Montando o deck',
    lead: 'Três regras simples:',
    points: ['Pelo menos 60 cartas', 'No máximo 4 cópias de cada carta', 'No máximo 2 tintas (cores)'],
    try: 'Tente escolher 3 tintas ou 5 cópias',
    Stage: DeckStage,
  },
  {
    id: 'tintas',
    chapter: 'O deck',
    emoji: '🎨',
    title: 'As 6 tintas',
    lead: 'Cada cor tem um jeito de jogar. Combine duas que se completem.',
    points: ['Âmbar, Ametista, Esmeralda', 'Rubi, Safira e Aço', 'Algumas cartas novas têm duas cores'],
    Stage: InksStage,
  },
  {
    id: 'anatomia',
    chapter: 'As cartas',
    emoji: '🔍',
    title: 'Anatomia de uma carta',
    lead: 'Tudo que você precisa saber está na própria carta.',
    try: 'Toque nos números',
    Stage: AnatomyStage,
  },
  {
    id: 'tinteiro',
    chapter: 'As cartas',
    emoji: '◈',
    title: 'O tinteiro',
    lead: 'Não existem cartas de “mana”: qualquer carta com o anel dourado pode virar tinta.',
    points: ['1 carta por turno, virada para baixo', 'Cada tinta paga 1 de custo', 'Tintas gastas voltam no seu próximo turno'],
    try: 'Coloque tinta e jogue personagens',
    Stage: InkwellStage,
  },
  {
    id: 'preparacao',
    chapter: 'A partida',
    emoji: '🎲',
    title: 'Preparando a partida',
    lead: 'Embaralhe, decida quem começa e compre 7 cartas.',
    points: ['Mulligan: devolva quantas quiser ao fundo do deck', 'Compre o mesmo número e embaralhe', 'Só uma vez por partida'],
    try: 'Role o dado e faça seu mulligan',
    Stage: SetupStage,
  },
  {
    id: 'turno',
    chapter: 'A partida',
    emoji: '⏳',
    title: 'O turno',
    lead: 'Cada jogador faz o turno inteiro e depois passa a vez.',
    try: 'Avance pelas fases',
    Stage: TurnStage,
  },
  {
    id: 'tinta-secando',
    chapter: 'A partida',
    emoji: '💧',
    title: 'A tinta precisa secar',
    lead: 'Um personagem recém-jogado não pode sair em missão, desafiar nem usar {E} neste turno.',
    points: ['Ele “seca” no seu próximo turno', 'Itens e locais não precisam secar', 'Ímpeto permite desafiar na hora'],
    try: 'Jogue o Mickey e tente a missão',
    Stage: DryingStage,
  },
  {
    id: 'desafios',
    chapter: 'A partida',
    emoji: '⚔️',
    title: 'Desafios',
    lead: 'Exaura um personagem seu para desafiar um personagem EXAURIDO do oponente.',
    points: ['Os dois causam dano igual à força {S}', 'Dano ≥ vontade {W} = banido', 'O dano fica de um turno para o outro'],
    try: 'Desafie o Iago e a Aurora',
    Stage: ChallengeStage,
  },
  {
    id: 'tipos',
    chapter: 'Tipos de carta',
    emoji: '📚',
    title: 'Tipos de carta',
    lead: 'Personagens, ações, canções, itens e locais.',
    Stage: TypesStage,
  },
  {
    id: 'cancoes',
    chapter: 'Tipos de carta',
    emoji: '🎤',
    title: 'Canções',
    lead: 'Pague o custo… ou exaura um personagem de custo igual ou maior para cantar de graça.',
    points: ['O cantor precisa estar seco', 'Cantor N conta como custo N', 'Cantar Juntos soma vários personagens'],
    try: 'Escolha quem canta',
    Stage: SongStage,
  },
  {
    id: 'locais',
    chapter: 'Tipos de carta',
    emoji: '🏰',
    title: 'Locais',
    lead: 'Locais ficam em jogo, dão lore no início do seu turno e fortalecem quem está neles.',
    points: ['Mover um personagem custa tinta', 'Podem ser desafiados a qualquer momento', 'Não causam dano de volta'],
    try: 'Mova o Simba para a Pedra do Reino',
    Stage: LocationStage,
  },
  {
    id: 'palavras-chave',
    chapter: 'Habilidades',
    emoji: '✨',
    title: 'Palavras-chave',
    lead: 'Habilidades comuns têm nome curto. Decore as principais!',
    Stage: KeywordsStage,
  },
  {
    id: 'shift',
    chapter: 'Habilidades',
    emoji: '🦋',
    title: 'Shift: evolua!',
    lead: 'Jogue uma versão mais forte por cima de um personagem com o mesmo nome, pagando menos.',
    points: ['Paga o custo de Shift, não o normal', 'Mantém dano e estado da carta de baixo', 'Se a de baixo estava seca, age na hora'],
    try: 'Faça o Shift do Stitch',
    Stage: ShiftStage,
  },
  {
    id: 'quiz',
    chapter: 'Revisão',
    emoji: '🧠',
    title: 'Teste rápido',
    lead: 'Sete perguntas para fixar.',
    Stage: QuizStage,
  },
  {
    id: 'pronto',
    chapter: 'Revisão',
    emoji: '🚀',
    title: 'Pronto para jogar!',
    lead: 'Você já sabe o essencial. Agora é praticar.',
    wide: true,
    Stage: FinalStage,
  },
]
