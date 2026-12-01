import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CardImage } from '../components/CardView'
import { DamageDice } from '../components/DamageDice'
import { GameIcon, InkColorIcon } from '../components/Icons'
import { Icons } from '../components/RichText'
import { INK_BY_ID, type InkId } from '../data/inks'
import { KEYWORDS, type Keyword } from '../data/keywords'
import { fc, FEATURED, loadAllCards, TYPE_PT, typeLine, type Card } from '../lib/cards'
import type { GS, Inst } from './engine'

export type HelpTarget =
  | { kind: 'card'; cardKey?: string; card?: Card; uidHint?: string }
  | { kind: 'keyword'; en: string }
  | { kind: 'mechanic'; id: string }
  | { kind: 'ink'; id: InkId }

interface MechanicEntry {
  id: string
  title: string
  en: string
  category: string
  summary: string
  rules: string[]
  watchOut: string
  exampleCards: [string, string, string]
}

const MECHANICS: Record<string, MechanicEntry> = {
  mulligan: {
    id: 'mulligan',
    title: 'Mulligan',
    en: 'Alter Hand',
    category: 'Preparação',
    summary: 'Troca única da mão inicial antes do 1º turno para evitar cartas caras demais ou sem anel dourado.',
    rules: [
      'Escolha quantas cartas quiser da sua mão inicial de 7 cartas e coloque-as no fundo do deck.',
      'Compre o mesmo número de novas cartas do topo do deck.',
      'Por fim, embaralhe o deck inteiro. Só pode ser feito 1 vez por partida.',
    ],
    watchOut: 'Cartas sem anel dourado e de custo alto (como Hades, custo 7) travam seus primeiros turnos; devolvê-las no Mulligan costuma ser a melhor jogada.',
    exampleCards: ['hades-schemer', 'maleficent-dragon', 'lilo-wish'],
  },
  tinteiro: {
    id: 'tinteiro',
    title: 'Tinteiro e Anel Dourado',
    en: 'Inkwell',
    category: 'Recursos',
    summary: 'Sua reserva de energia para pagar custos de tinta {I}. Toda carta no tinteiro gera 1 {I} por turno.',
    rules: [
      'Você pode colocar até 1 carta da mão no tinteiro por turno, em qualquer momento da fase Principal.',
      'Somente cartas com o anel dourado ao redor do custo podem ir para o tinteiro.',
      'Revele a carta ao oponente e vire-a para baixo: ela entra pronta e já paga 1 {I} no mesmo turno.',
    ],
    watchOut: 'Cartas sem o anel dourado (como Lilo e Hades) nunca podem virar tinta. Na fase Preparar, todas as tintas viradas desviram juntas.',
    exampleCards: ['fishbone-quill', 'mickey-friend', 'lilo-wish'],
  },
  secando: {
    id: 'secando',
    title: 'Tinta Secando',
    en: 'Drying',
    category: 'Estado',
    summary: 'Personagens recém-jogados entram com a tinta fresca e só podem agir a partir do seu próximo turno.',
    rules: [
      'No turno em que entra na mesa, um personagem não pode sair em Missão, Desafiar, Cantar ou usar habilidades que exijam exaurir {E}.',
      'Ele ainda pode receber efeitos de outras cartas e ser movido para um Local.',
      'No início do seu próximo turno, a tinta seca e ele fica livre para agir.',
    ],
    watchOut: 'Exceções importantes: Ímpeto (Rush) permite desafiar na hora; Shift herda o estado seco da carta de baixo; Itens e Locais nunca secam.',
    exampleCards: ['stitch-newdog', 'peter-pan-rush', 'stitch-rockstar'],
  },
  exaurir: {
    id: 'exaurir',
    title: 'Exaurir e Exaurido',
    en: 'Exert / Exerted',
    category: 'Estado',
    summary: 'Virar a carta de lado ({E}) para realizar uma ação ou pagar um custo. Cartas exauridas ficam vulneráveis a desafios.',
    rules: [
      'Sair em Missão, Desafiar, Cantar uma canção ou ativar uma habilidade com {E} exige exaurir a carta.',
      'Personagens exauridos podem ser desafiados pelo oponente no turno seguinte.',
      'Na fase Preparar do seu próximo turno, todas as suas cartas exauridas voltam a ficar em pé (prontas).',
    ],
    watchOut: 'Personagens prontos (em pé) não podem ser desafiados, a menos que alguma habilidade diga o contrário.',
    exampleCards: ['captain-hook', 'dinglehopper', 'goofy-musketeer'],
  },
  missao: {
    id: 'missao',
    title: 'Missão e Lore',
    en: 'Quest & Lore',
    category: 'Objetivo',
    summary: 'O caminho principal para vencer a partida: exaura um personagem pronto e seco para somar os losangos de Lore {L} dele.',
    rules: [
      'Escolha um personagem pronto (em pé) e seco na sua mesa e exaura-o para sair em Missão.',
      'Some imediatamente o valor de Lore {L} da carta ao seu placar.',
      'Quem alcançar 20 de Lore {L} primeiro vence a partida na mesma hora.',
    ],
    watchOut: 'Sair em Missão deixa o personagem exaurido e aberto a desafios no turno do oponente. Pese sempre risco contra recompensa.',
    exampleCards: ['lilo-wish', 'stitch-rockstar', 'mickey-tailor'],
  },
  desafiar: {
    id: 'desafiar',
    title: 'Desafiar (Combate)',
    en: 'Challenge',
    category: 'Combate',
    summary: 'Combate simultâneo entre um personagem pronto e seco seu contra um personagem exaurido ou um Local do oponente.',
    rules: [
      'Exaura o seu desafiante e escolha um personagem oponente exaurido (ou qualquer Local oponente).',
      'Ambos causam dano igual à sua Força {S} ao mesmo tempo. Se o alvo for um Local, não há dano de volta.',
      'O dano fica acumulado na carta em dados 3D entre turnos; ao atingir ou passar a Vontade {W}, a carta é banida.',
    ],
    watchOut: 'Se o oponente tiver um personagem com Guarda-costas exaurido, você é obrigado a desafiá-lo antes dos outros personagens dele.',
    exampleCards: ['captain-hook', 'hercules', 'pumbaa'],
  },
  cancao: {
    id: 'cancao',
    title: 'Canções e Cantar',
    en: 'Song / Sing',
    category: 'Tipo de carta',
    summary: 'Um subtipo especial de Ação que pode ser pago com tinta normal {I} ou cantado de graça por um personagem.',
    rules: [
      'Para cantar de graça, exaura um personagem pronto e seco cujo custo seja igual ou maior ao custo da Canção.',
      'Personagens com Cantor N (ex.: Ariel, Cantora 5) contam como custo N ao cantar.',
      'Você também pode pagar a Canção normalmente com tinta {I} caso queira manter seus personagens livres.',
    ],
    watchOut: 'Como toda Ação, após resolver o efeito a Canção vai direto para a pilha de descarte.',
    exampleCards: ['let-it-go', 'ariel-singer', 'hakuna-matata'],
  },
  local: {
    id: 'local',
    title: 'Locais',
    en: 'Location',
    category: 'Tipo de carta',
    summary: 'Cartas horizontais permanentes que geram Lore {L} automático todo turno e oferecem bônus a personagens movidos até elas.',
    rules: [
      'No passo Começo do seu turno (antes de comprar), cada Local seu na mesa soma automaticamente seu Lore {L}.',
      'Pague o custo de movimento do Local para colocar um personagem seu lá, mesmo que o personagem esteja secando.',
      'Oponentes podem desafiar Locais diretamente, mas Locais não têm Força {S} e não causam dano de volta.',
    ],
    watchOut: 'Estar em um Local não impede o personagem de sair em Missão ou Desafiar normalmente.',
    exampleCards: ['pride-lands', 'mcduck-manor', 'rapunzel-tower'],
  },
  item: {
    id: 'item',
    title: 'Itens',
    en: 'Item',
    category: 'Tipo de carta',
    summary: 'Objetos mágicos permanentes que ficam na mesa, nunca secam e não podem ser desafiados.',
    rules: [
      'Ao jogar um Item, ele permanece em jogo até ser removido por algum efeito.',
      'Itens ignoram secagem: você pode usar habilidades com {E} no mesmo turno em que eles entram.',
      'Na fase Preparar, Itens exauridos desviram normalmente para serem usados de novo.',
    ],
    watchOut: 'Diferente de Ações (uso único), um Item gera valor repetido turno após turno.',
    exampleCards: ['dinglehopper', 'magic-mirror', 'coconut-basket'],
  },
  acao: {
    id: 'acao',
    title: 'Ações',
    en: 'Action',
    category: 'Tipo de carta',
    summary: 'Feitiços e eventos de efeito imediato e uso único que vão para o descarte assim que resolvem.',
    rules: [
      'Pague o custo de tinta {I}, execute o texto da carta na hora e coloque-a na pilha de descarte.',
      'Ações podem causar dano direto, banir personagens, curar, comprar cartas ou afetar a mesa inteira.',
    ],
    watchOut: 'Se a Ação disser "personagem escolhido", ela é bloqueada por Proteção (Ward). Se disser "cada personagem", atravessa Proteção.',
    exampleCards: ['dragon-fire', 'fire-cannons', 'grab-your-sword'],
  },
  desencadeada: {
    id: 'desencadeada',
    title: 'Habilidade Desencadeada',
    en: 'Triggered Ability',
    category: 'Habilidades',
    summary: 'Habilidade automática que dispara sozinha quando uma condição acontece (ex.: "Quando você jogar..." ou "Sempre que...").',
    rules: [
      'Você não paga custo extra para disparar: basta cumprir o gatilho escrito na carta.',
      'Se a habilidade disser "pode" ou "até N", você escolhe se quer aplicar e qual alvo válido selecionar.',
    ],
    watchOut: 'A habilidade de Rapunzel dispara logo que ela entra em jogo, removendo até 3 de dano de um personagem escolhido e comprando 1 carta por dano curado.',
    exampleCards: ['rapunzel-healing', 'moana', 'stitch-surfer'],
  },
  ativada: {
    id: 'ativada',
    title: 'Habilidade Ativada',
    en: 'Activated Ability',
    category: 'Habilidades',
    summary: 'Habilidade que você decide usar durante a sua fase Principal pagando o custo indicado antes do travessão (ex.: {E} ou tinta {I}).',
    rules: [
      'O custo fica à esquerda (como exaurir {E} ou pagar {I}) e o efeito fica à direita.',
      'Em Itens, você pode ativar no turno em que entra; em personagens, habilidades com {E} exigem que o personagem já esteja seco.',
    ],
    watchOut: 'Ativar uma habilidade com {E} em um personagem deixa-o exaurido e sujeito a desafios.',
    exampleCards: ['dinglehopper', 'magic-mirror', 'fishbone-quill'],
  },
  banir: {
    id: 'banir',
    title: 'Banir e Descarte',
    en: 'Banish',
    category: 'Combate',
    summary: 'Retira uma carta de jogo e a envia para a pilha de descarte do dono.',
    rules: [
      'Um personagem ou Local é banido automaticamente quando seu dano acumulado iguala ou supera sua Vontade {W}.',
      'Cartas de banimento direto (como Fogo de Dragão) banem o alvo na hora, sem causar dano.',
    ],
    watchOut: 'Banir direto ignora Vontade {W} alta e ignora Resistência, pois não causa dano; mas ainda respeita Proteção (Ward) se exigir escolher um alvo.',
    exampleCards: ['dragon-fire', 'maleficent-dragon', 'be-prepared'],
  },
  preparar: {
    id: 'preparar',
    title: 'Fase Preparar',
    en: 'Ready Step',
    category: 'Fluxo de turno',
    summary: 'A 1ª fase de todo turno: todas as suas cartas exauridas (personagens, Itens e tinteiro) voltam a ficar em pé.',
    rules: [
      'Desvire todos os seus personagens, Itens e cartas do tinteiro ao mesmo tempo.',
      'Todos os seus personagens que estavam secando passam a ficar secos e prontos para agir.',
      'Em seguida vêm as fases Começo (Lore de Locais), Comprar (+1 carta), Principal e Fim.',
    ],
    watchOut: 'No 1º turno da partida, o jogador que começa pula a fase Comprar.',
    exampleCards: ['moana', 'dinglehopper', 'mickey-friend'],
  },
  aoe: {
    id: 'aoe',
    title: 'Dano em Área vs. Proteção',
    en: 'Area of Effect',
    category: 'Combate',
    summary: 'Efeitos que atingem "cada" ou "todos" os personagens não escolhem alvos individuais e por isso atravessam Proteção (Ward).',
    rules: [
      'Proteção (Ward) bloqueia apenas efeitos do oponente que dizem "escolhido" (chosen).',
      'Cartas como Peguem Suas Espadas dizem "cada personagem oponente", atingindo toda a mesa mesmo com Aurora em jogo.',
      'Resistência continua funcionando normalmente contra dano em área, reduzindo o dano sofrido.',
    ],
    watchOut: 'Sempre leia se o texto da carta diz "escolhido" ou "cada": essa palavra decide se Proteção funciona ou não.',
    exampleCards: ['grab-your-sword', 'be-prepared', 'aurora-guardian'],
  },
  forca: {
    id: 'forca',
    title: 'Força {S}',
    en: 'Strength',
    category: 'Atributos',
    summary: 'Indica quanto dano o personagem causa quando desafia ou quando é desafiado.',
    rules: [
      'Em um desafio, atacante e defensor aplicam sua Força {S} um no outro ao mesmo tempo.',
      'Habilidades como Desafiante +N somam bônus de {S} apenas quando o personagem está atacando.',
    ],
    watchOut: 'Locais não possuem Força {S} e por isso não revidam quando desafiados.',
    exampleCards: ['captain-hook', 'gaston', 'heihei'],
  },
  vontade: {
    id: 'vontade',
    title: 'Vontade {W}',
    en: 'Willpower',
    category: 'Atributos',
    summary: 'Indica quanto dano acumulado um personagem ou Local aguenta antes de ser banido.',
    rules: [
      'O dano fica marcado sobre a carta com dados 3D entre turnos, sem curar automaticamente.',
      'Assim que o dano total igualar ou superar a Vontade {W}, a carta é banida para o descarte.',
      'Locais como Terras do Reino podem aumentar a Vontade {W} dos personagens presentes neles.',
    ],
    watchOut: 'Efeitos de cura (como Rapunzel e Garfinho) removem dados de dano e prolongam a vida da carta.',
    exampleCards: ['rapunzel-healing', 'eeyore', 'pride-lands'],
  },
}

interface TokenDef {
  pattern: string
  target: HelpTarget | 'ctx-aurora' | 'ctx-stitch'
}

const KEYWORD_BY_EN: Record<string, Keyword> = Object.fromEntries(KEYWORDS.map((k) => [k.en, k]))

function buildTokenDefs(): TokenDef[] {
  const defs: TokenDef[] = [
    // Cartas e personagens (frases mais longas primeiro)
    { pattern: 'Stitch Rock Star', target: { kind: 'card', cardKey: 'stitch-rockstar', uidHint: 'm-stitch-rockstar' } },
    { pattern: 'Rock Star', target: { kind: 'card', cardKey: 'stitch-rockstar', uidHint: 'm-stitch-rockstar' } },
    { pattern: 'Stitch', target: 'ctx-stitch' },
    { pattern: 'Capitão Gancho', target: { kind: 'card', cardKey: 'captain-hook', uidHint: 'o-captain-hook' } },
    { pattern: 'Gancho', target: { kind: 'card', cardKey: 'captain-hook', uidHint: 'o-captain-hook' } },
    { pattern: 'Terras do Reino', target: { kind: 'card', cardKey: 'pride-lands', uidHint: 'm-pride-lands' } },
    { pattern: 'Mansão McPato', target: { kind: 'card', cardKey: 'mcduck-manor', uidHint: 'm-mcduck-manor' } },
    { pattern: 'Fogo nos Canhões!', target: { kind: 'card', cardKey: 'fire-cannons', uidHint: 'o-fire-cannons' } },
    { pattern: 'Fogo nos Canhões', target: { kind: 'card', cardKey: 'fire-cannons', uidHint: 'o-fire-cannons' } },
    { pattern: 'Fogo de Dragão', target: { kind: 'card', cardKey: 'dragon-fire', uidHint: 'o-dragon-fire' } },
    { pattern: 'Peguem Suas Espadas', target: { kind: 'card', cardKey: 'grab-your-sword', uidHint: 'o-grab-your-sword' } },
    { pattern: 'Hakuna Matata', target: { kind: 'card', cardKey: 'hakuna-matata', uidHint: 'm-hakuna-matata' } },
    { pattern: 'Let It Go', target: { kind: 'card', cardKey: 'let-it-go', uidHint: 'm-let-it-go' } },
    { pattern: 'Livre Estou', target: { kind: 'card', cardKey: 'let-it-go', uidHint: 'm-let-it-go' } },
    { pattern: 'Peter Pan', target: { kind: 'card', cardKey: 'peter-pan-rush', uidHint: 'o-peter-pan-rush' } },
    { pattern: 'Peter', target: { kind: 'card', cardKey: 'peter-pan-rush', uidHint: 'o-peter-pan-rush' } },
    { pattern: 'Hércules', target: { kind: 'card', cardKey: 'hercules', uidHint: 'o-hercules' } },
    { pattern: 'Cri-Kee', target: { kind: 'card', cardKey: 'cri-kee', uidHint: 'm-cri-kee' } },
    { pattern: 'Rapunzel', target: { kind: 'card', cardKey: 'rapunzel-healing', uidHint: 'm-rapunzel-healing' } },
    { pattern: 'Garfinho', target: { kind: 'card', cardKey: 'dinglehopper', uidHint: 'm-dinglehopper' } },
    { pattern: 'Bisonho', target: { kind: 'card', cardKey: 'eeyore', uidHint: 'o-eeyore-2' } },
    { pattern: 'Aurora', target: 'ctx-aurora' },
    { pattern: 'Gaston', target: { kind: 'card', cardKey: 'gaston', uidHint: 'o-gaston' } },
    { pattern: 'Mickey', target: { kind: 'card', cardKey: 'mickey-friend', uidHint: 'm-mickey-friend' } },
    { pattern: 'Hades', target: { kind: 'card', cardKey: 'hades-schemer', uidHint: 'm-hades-schemer' } },
    { pattern: 'Ariel', target: { kind: 'card', cardKey: 'ariel-singer', uidHint: 'm-ariel-singer' } },
    { pattern: 'Pumba', target: { kind: 'card', cardKey: 'pumbaa', uidHint: 'm-pumbaa' } },
    { pattern: 'HeiHei', target: { kind: 'card', cardKey: 'heihei', uidHint: 'm-heihei' } },
    { pattern: 'Lilo', target: { kind: 'card', cardKey: 'lilo-wish', uidHint: 'm-lilo-wish' } },
    { pattern: 'Moana', target: { kind: 'card', cardKey: 'moana', uidHint: 'm-moana' } },
    { pattern: 'Robin Hood', target: { kind: 'card', cardKey: 'robin-hood', uidHint: 'o-robin-hood' } },
    { pattern: 'Simba', target: { kind: 'card', cardKey: 'simba-heir', uidHint: 'o-simba-heir' } },

    // Palavras-chave oficiais (PT + EN + variações de gênero/número)
    { pattern: 'Desafiante', target: { kind: 'keyword', en: 'Challenger' } },
    { pattern: 'Challenger', target: { kind: 'keyword', en: 'Challenger' } },
    { pattern: 'Guarda-costas', target: { kind: 'keyword', en: 'Bodyguard' } },
    { pattern: 'Bodyguard', target: { kind: 'keyword', en: 'Bodyguard' } },
    { pattern: 'Imprudente', target: { kind: 'keyword', en: 'Reckless' } },
    { pattern: 'Reckless', target: { kind: 'keyword', en: 'Reckless' } },
    { pattern: 'Cantar Juntos', target: { kind: 'keyword', en: 'Sing Together' } },
    { pattern: 'Sing Together', target: { kind: 'keyword', en: 'Sing Together' } },
    { pattern: 'Cantora', target: { kind: 'keyword', en: 'Singer' } },
    { pattern: 'Cantor', target: { kind: 'keyword', en: 'Singer' } },
    { pattern: 'Singer', target: { kind: 'keyword', en: 'Singer' } },
    { pattern: 'Resistência', target: { kind: 'keyword', en: 'Resist' } },
    { pattern: 'Resist', target: { kind: 'keyword', en: 'Resist' } },
    { pattern: 'Proteção', target: { kind: 'keyword', en: 'Ward' } },
    { pattern: 'Ward', target: { kind: 'keyword', en: 'Ward' } },
    { pattern: 'Ímpeto', target: { kind: 'keyword', en: 'Rush' } },
    { pattern: 'Rush', target: { kind: 'keyword', en: 'Rush' } },
    { pattern: 'Evasivo', target: { kind: 'keyword', en: 'Evasive' } },
    { pattern: 'Evasive', target: { kind: 'keyword', en: 'Evasive' } },
    { pattern: 'Shift', target: { kind: 'keyword', en: 'Shift' } },
    { pattern: 'Apoio', target: { kind: 'keyword', en: 'Support' } },
    { pattern: 'Support', target: { kind: 'keyword', en: 'Support' } },
    { pattern: 'Alerta', target: { kind: 'keyword', en: 'Alert' } },
    { pattern: 'Impulso', target: { kind: 'keyword', en: 'Boost' } },
    { pattern: 'Desvanecer', target: { kind: 'keyword', en: 'Vanish' } },

    // Mecânicas essenciais do tutorial
    { pattern: 'Habilidade desencadeada', target: { kind: 'mechanic', id: 'desencadeada' } },
    { pattern: 'habilidade desencadeada', target: { kind: 'mechanic', id: 'desencadeada' } },
    { pattern: 'Habilidade ativada', target: { kind: 'mechanic', id: 'ativada' } },
    { pattern: 'habilidade ativada', target: { kind: 'mechanic', id: 'ativada' } },
    { pattern: 'Dano em área', target: { kind: 'mechanic', id: 'aoe' } },
    { pattern: 'dano em área', target: { kind: 'mechanic', id: 'aoe' } },
    { pattern: 'Tinta secando', target: { kind: 'mechanic', id: 'secando' } },
    { pattern: 'anel dourado', target: { kind: 'mechanic', id: 'tinteiro' } },
    { pattern: 'Mulligan', target: { kind: 'mechanic', id: 'mulligan' } },
    { pattern: 'Tinteiro', target: { kind: 'mechanic', id: 'tinteiro' } },
    { pattern: 'tinteiro', target: { kind: 'mechanic', id: 'tinteiro' } },
    { pattern: 'secando', target: { kind: 'mechanic', id: 'secando' } },
    { pattern: 'secagem', target: { kind: 'mechanic', id: 'secando' } },
    { pattern: 'secou', target: { kind: 'mechanic', id: 'secando' } },
    { pattern: 'Preparar', target: { kind: 'mechanic', id: 'preparar' } },
    { pattern: 'Exauridos', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'exauridos', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'Exaurido', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'exaurido', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'exaurindo', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'exaurir', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'exauriu', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'exaure', target: { kind: 'mechanic', id: 'exaurir' } },
    { pattern: 'Missão', target: { kind: 'mechanic', id: 'missao' } },
    { pattern: 'missão', target: { kind: 'mechanic', id: 'missao' } },
    { pattern: 'Lore', target: { kind: 'mechanic', id: 'missao' } },
    { pattern: 'lore', target: { kind: 'mechanic', id: 'missao' } },
    { pattern: 'Desafiar', target: { kind: 'mechanic', id: 'desafiar' } },
    { pattern: 'desafiar', target: { kind: 'mechanic', id: 'desafiar' } },
    { pattern: 'desafiados', target: { kind: 'mechanic', id: 'desafiar' } },
    { pattern: 'desafiado', target: { kind: 'mechanic', id: 'desafiar' } },
    { pattern: 'desafiou', target: { kind: 'mechanic', id: 'desafiar' } },
    { pattern: 'Desafie', target: { kind: 'mechanic', id: 'desafiar' } },
    { pattern: 'Canções', target: { kind: 'mechanic', id: 'cancao' } },
    { pattern: 'canções', target: { kind: 'mechanic', id: 'cancao' } },
    { pattern: 'Canção', target: { kind: 'mechanic', id: 'cancao' } },
    { pattern: 'canção', target: { kind: 'mechanic', id: 'cancao' } },
    { pattern: 'Locais', target: { kind: 'mechanic', id: 'local' } },
    { pattern: 'locais', target: { kind: 'mechanic', id: 'local' } },
    { pattern: 'Local', target: { kind: 'mechanic', id: 'local' } },
    { pattern: 'local', target: { kind: 'mechanic', id: 'local' } },
    { pattern: 'Itens', target: { kind: 'mechanic', id: 'item' } },
    { pattern: 'Item', target: { kind: 'mechanic', id: 'item' } },
    { pattern: 'Ações', target: { kind: 'mechanic', id: 'acao' } },
    { pattern: 'ações', target: { kind: 'mechanic', id: 'acao' } },
    { pattern: 'Ação', target: { kind: 'mechanic', id: 'acao' } },
    { pattern: 'Banido', target: { kind: 'mechanic', id: 'banir' } },
    { pattern: 'banido', target: { kind: 'mechanic', id: 'banir' } },
    { pattern: 'banidos', target: { kind: 'mechanic', id: 'banir' } },
    { pattern: 'baniu', target: { kind: 'mechanic', id: 'banir' } },
    { pattern: 'Banir', target: { kind: 'mechanic', id: 'banir' } },
    { pattern: 'Vontade', target: { kind: 'mechanic', id: 'vontade' } },
    { pattern: 'Força', target: { kind: 'mechanic', id: 'forca' } },
    { pattern: 'força', target: { kind: 'mechanic', id: 'forca' } },

    // Tintas (quando mencionadas por nome no tutorial)
    { pattern: 'Âmbar', target: { kind: 'ink', id: 'Amber' } },
    { pattern: 'Safira', target: { kind: 'ink', id: 'Sapphire' } },
    { pattern: 'Rubi', target: { kind: 'ink', id: 'Ruby' } },
    { pattern: 'Ametista', target: { kind: 'ink', id: 'Amethyst' } },
    { pattern: 'Esmeralda', target: { kind: 'ink', id: 'Emerald' } },
    { pattern: 'Aço', target: { kind: 'ink', id: 'Steel' } },
  ]
  return defs.sort((a, b) => b.pattern.length - a.pattern.length)
}

const TOKEN_DEFS = buildTokenDefs()
const TOKEN_MAP = new Map<string, TokenDef['target']>(TOKEN_DEFS.map((d) => [d.pattern, d.target]))
const TOKEN_RE = new RegExp(
  `(?<![\\p{L}\\p{N}_])(${TOKEN_DEFS.map((d) => d.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}_])`,
  'gu',
)

interface HelpCtxValue {
  state: GS | null
  open: (target: HelpTarget) => void
}

const HelpCtx = createContext<HelpCtxValue>({
  state: null,
  open: () => {},
})

function resolveContextualTarget(raw: TokenDef['target'], state: GS | null): HelpTarget {
  if (raw === 'ctx-aurora') {
    const guardian = state?.cards['m-aurora-guardian']
    if (guardian && (guardian.zone === 'hand' || guardian.zone === 'play' || guardian.zone === 'discard')) {
      return { kind: 'card', cardKey: 'aurora-guardian', uidHint: 'm-aurora-guardian' }
    }
    return { kind: 'card', cardKey: 'aurora-regal', uidHint: 'm-aurora-regal' }
  }
  if (raw === 'ctx-stitch') {
    const rockstar = state?.cards['m-stitch-rockstar']
    if (rockstar && rockstar.zone === 'play') {
      return { kind: 'card', cardKey: 'stitch-rockstar', uidHint: 'm-stitch-rockstar' }
    }
    return { kind: 'card', cardKey: 'stitch-newdog', uidHint: 'm-stitch-newdog' }
  }
  return raw
}

const INK_TOKEN_CLS: Record<InkId, string> = {
  Amber: 'text-[#ffd466] decoration-[#f4b223]/85 hover:text-[#ffe9a8] hover:decoration-[#ffd466]',
  Amethyst: 'text-[#dfa6f7] decoration-[#a755c2]/90 hover:text-[#f2d4ff] hover:decoration-[#dfa6f7]',
  Emerald: 'text-[#6ee79a] decoration-[#28a74e]/90 hover:text-[#b2f5ca] hover:decoration-[#6ee79a]',
  Ruby: 'text-[#ff859d] decoration-[#dc143c]/90 hover:text-[#ffc2ce] hover:decoration-[#ff859d]',
  Sapphire: 'text-[#73d2ff] decoration-[#0a95db]/90 hover:text-[#c2ecff] hover:decoration-[#73d2ff]',
  Steel: 'text-[#cfd9e6] decoration-[#94a3b8]/85 hover:text-[#f1f5f9] hover:decoration-[#e2e8f0]',
}

function tokenStyle(target: HelpTarget): { cls: string; tip: string } {
  if (target.kind === 'card') {
    const c = target.card ?? (target.cardKey ? fc(target.cardKey) : null)
    return {
      cls: 'text-[#8dd5ff] decoration-[#8dd5ff]/75 hover:text-[#ccecff] hover:decoration-[#ccecff]',
      tip: c ? `Ver carta: ${c.namePt ?? c.name}` : 'Ver carta',
    }
  }
  if (target.kind === 'keyword') {
    const kw = KEYWORD_BY_EN[target.en]
    return {
      cls: 'text-[#ffd978] decoration-[#e2bc62]/85 hover:text-[#fff1bf] hover:decoration-[#ffd95a]',
      tip: kw ? `Palavra-chave ${kw.pt}: clique para ver detalhes` : 'Ver palavra-chave',
    }
  }
  if (target.kind === 'ink') {
    const ink = INK_BY_ID[target.id]
    return {
      cls: `${INK_TOKEN_CLS[target.id]} whitespace-nowrap`,
      tip: `Tinta ${ink.pt}: clique para ver características`,
    }
  }
  const m = MECHANICS[target.id]
  return {
    cls: 'text-[#f0cf85] decoration-[#c79d4b]/80 hover:text-[#ffe9a8] hover:decoration-[#ffd95a]',
    tip: m ? `${m.title}: clique para ver detalhes` : 'Ver regra',
  }
}

/**
 * Renderiza textos de ajuda do tutorial destacando palavras-chave, mecânicas
 * e nomes de cartas/personagens com cor e sublinhado clicável para abrir
 * um diálogo detalhado sobre o termo.
 */
export function HelperText({
  text,
  iconSize,
  excludeCardKey,
  excludeKeywordEn,
  excludeMechanicId,
}: {
  text: string
  iconSize?: string
  excludeCardKey?: string
  excludeKeywordEn?: string
  excludeMechanicId?: string
}) {
  const { state, open } = useContext(HelpCtx)

  const nodes = useMemo<ReactNode[]>(() => {
    const out: ReactNode[] = []
    let last = 0
    for (const m of text.matchAll(TOKEN_RE)) {
      const idx = m.index ?? 0
      const matched = m[1]
      const rawTarget = TOKEN_MAP.get(matched)
      if (!rawTarget) continue

      const target = resolveContextualTarget(rawTarget, state)
      const isSelf =
        (target.kind === 'card' && target.cardKey === excludeCardKey) ||
        (target.kind === 'keyword' && target.en === excludeKeywordEn) ||
        (target.kind === 'mechanic' && target.id === excludeMechanicId)

      if (isSelf) continue

      if (idx > last) {
        out.push(<Icons key={`t-${idx}`} text={text.slice(last, idx)} size={iconSize} />)
      }

      const { cls, tip } = tokenStyle(target)
      out.push(
        <button
          key={`h-${idx}`}
          type="button"
          data-help-token={matched}
          data-help-kind={target.kind}
          title={tip}
          onClick={(ev) => {
            ev.stopPropagation()
            open(target)
          }}
          className={`inline cursor-pointer rounded-[2px] font-semibold underline decoration-dotted decoration-[1.5px] underline-offset-[3px] transition-colors hover:decoration-solid focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-mark ${cls}`}
        >
          {target.kind === 'ink' && <InkColorIcon ink={target.id} size={iconSize ?? '1.06em'} className="mr-1" />}
          {matched}
        </button>,
      )
      last = idx + matched.length
    }

    if (last < text.length) {
      out.push(<Icons key="end" text={text.slice(last)} size={iconSize} />)
    }
    return out
  }, [text, state, open, iconSize, excludeCardKey, excludeKeywordEn, excludeMechanicId])

  return <Fragment>{nodes}</Fragment>
}

export function TutorialHelpProvider({ state, children }: { state: GS; children: ReactNode }) {
  const [stack, setStack] = useState<HelpTarget[]>([])

  const open = useCallback((target: HelpTarget) => {
    setStack((prev) => [...prev, target])
  }, [])

  const closeAll = useCallback(() => setStack([]), [])
  const pop = useCallback(() => setStack((prev) => prev.slice(0, -1)), [])

  const current = stack.length > 0 ? stack[stack.length - 1] : null

  // Capture-phase key guard so HelpDetailModal intercepts Escape/arrows without advancing ChallengeShowcase or Tutorial underneath
  useEffect(() => {
    if (!current) return
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        ev.stopImmediatePropagation()
        closeAll()
      } else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.stopImmediatePropagation()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [current, closeAll])

  const value = useMemo<HelpCtxValue>(() => ({ state, open }), [state, open])

  return (
    <HelpCtx.Provider value={value}>
      {children}
      <AnimatePresence>
        {current && (
          <HelpDetailModal
            target={current}
            state={state}
            canGoBack={stack.length > 1}
            onBack={pop}
            onClose={closeAll}
            onNavigate={open}
          />
        )}
      </AnimatePresence>
    </HelpCtx.Provider>
  )
}

const ZONE_LABEL: Record<Inst['zone'], string> = {
  play: 'Na mesa',
  hand: 'Na mão',
  ink: 'No tinteiro',
  discard: 'No descarte',
  deck: 'No deck',
  under: 'Embaixo de Shift',
}

const GROUP_LABEL: Record<Keyword['group'], string> = {
  defesa: 'Defesa',
  ataque: 'Ataque',
  utilidade: 'Utilidade',
  jogada: 'Jogada',
}

const COUNTERPARTS: Record<string, { cardKey: string; label: string }> = {
  'stitch-newdog': { cardKey: 'stitch-rockstar', label: 'Ver versão Shift: Stitch Rock Star' },
  'stitch-rockstar': { cardKey: 'stitch-newdog', label: 'Ver versão base: Stitch (1 tinta)' },
  'aurora-regal': { cardKey: 'aurora-guardian', label: 'Ver outra Aurora: Guardiã dos Sonhos' },
  'aurora-guardian': { cardKey: 'aurora-regal', label: 'Ver outra Aurora: Princesa Real' },
}

function findCardInstance(state: GS, cardKey: string, uidHint?: string): Inst | null {
  if (uidHint && state.cards[uidHint]) return state.cards[uidHint]
  const all = Object.values(state.cards).filter((c) => c.key === cardKey)
  return (
    all.find((c) => c.zone === 'play') ??
    all.find((c) => c.zone === 'hand') ??
    all.find((c) => c.zone === 'discard') ??
    all[0] ??
    null
  )
}

function cardKeywords(c: Card): Keyword[] {
  return KEYWORDS.filter((kw) => c.en.some((line) => line.startsWith(kw.en)))
}

function HelpDetailModal({
  target,
  state,
  canGoBack,
  onBack,
  onClose,
  onNavigate,
}: {
  target: HelpTarget
  state: GS
  canGoBack: boolean
  onBack: () => void
  onClose: () => void
  onNavigate: (next: HelpTarget) => void
}) {
  return (
    <motion.div
      data-help-modal="1"
      data-help-modal-kind={target.kind}
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.14 } }}
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-3 sm:p-5"
    >
      <motion.div
        initial={{ y: 14, scale: 0.96, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 8, scale: 0.98, opacity: 0, transition: { duration: 0.12 } }}
        transition={{ duration: 0.2, ease: [0.2, 0.7, 0.3, 1] }}
        onClick={(ev) => ev.stopPropagation()}
        className="plate relative max-h-[90dvh] w-full max-w-[540px] overflow-y-auto !bg-night p-4 shadow-[0_24px_64px_rgb(0_0_0/.92)] sm:p-5"
      >
        {/* Barra superior com Voltar (se navegou de outro termo) e Fechar */}
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-line/70 pb-2">
          <div className="flex items-center gap-2">
            {canGoBack && (
              <button
                type="button"
                data-help-modal-back="1"
                onClick={onBack}
                className="rounded border border-line bg-night-2 px-2 py-0.5 text-[0.74rem] font-semibold text-fg-2 transition-colors hover:border-gold/70 hover:text-gold-2"
              >
                ← Voltar
              </button>
            )}
            <span className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-fg-3">
              {target.kind === 'card'
                ? 'Detalhes da carta'
                : target.kind === 'keyword'
                  ? 'Palavra-chave de Lorcana'
                  : target.kind === 'ink'
                    ? 'Tinta de Lorcana'
                    : 'Regra do jogo'}
            </span>
          </div>
          <button
            type="button"
            data-help-modal-close="1"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="rounded border border-line px-2 py-0.5 text-sm font-bold text-fg-3 transition-colors hover:border-gold/70 hover:text-fg"
          >
            ×
          </button>
        </div>

        {target.kind === 'card' && (
          <CardDetailBody
            cardKey={target.cardKey}
            card={target.card}
            uidHint={target.uidHint}
            state={state}
            onNavigate={onNavigate}
          />
        )}
        {target.kind === 'keyword' && <KeywordDetailBody en={target.en} onNavigate={onNavigate} />}
        {target.kind === 'mechanic' && <MechanicDetailBody id={target.id} onNavigate={onNavigate} />}
        {target.kind === 'ink' && <InkDetailBody id={target.id} onNavigate={onNavigate} />}
      </motion.div>
    </motion.div>
  )
}

interface ExampleCardItem {
  card: Card
  cardKey?: string
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function useKeywordExamples(en: string, primaryKey: string): ExampleCardItem[] {
  const featuredItems = useMemo<ExampleCardItem[]>(() => {
    const out: ExampleCardItem[] = []
    const seenNames = new Set<string>()
    const seenIds = new Set<string>()
    const re = new RegExp(`^${escapeRegExp(en)}\\b`)

    const primary = FEATURED[primaryKey]
    if (primary) {
      out.push({ card: primary, cardKey: primaryKey })
      seenNames.add(primary.name)
      seenIds.add(primary.id)
    }

    for (const [k, c] of Object.entries(FEATURED)) {
      if (out.length >= 3) break
      if (seenIds.has(c.id) || seenNames.has(c.name)) continue
      if (c.en.some((line) => re.test(line))) {
        out.push({ card: c, cardKey: k })
        seenNames.add(c.name)
        seenIds.add(c.id)
      }
    }
    return out
  }, [en, primaryKey])

  const [extra, setExtra] = useState<ExampleCardItem[]>([])

  useEffect(() => {
    setExtra([])
    if (featuredItems.length >= 3) return
    let cancelled = false
    const needed = 3 - featuredItems.length
    const re = new RegExp(`^${escapeRegExp(en)}\\b`)

    loadAllCards()
      .then(({ cards }) => {
        if (cancelled) return
        const seenIds = new Set(featuredItems.map((x) => x.card.id))
        const seenIdentity = new Set(featuredItems.map((x) => `${x.card.name}|${x.card.version ?? ''}`))
        const seenNames = new Set(featuredItems.map((x) => x.card.name))
        const isRegularArt = (c: Card) =>
          c.rarity !== 'Enchanted' && c.rarity !== 'Epic' && c.rarity !== 'Iconic'

        const matching = cards.filter((c) => isRegularArt(c) && c.en.some((line) => re.test(line)))
        const picked: ExampleCardItem[] = []

        // Prefer distinct characters first so the 3 examples feel varied
        for (const c of matching) {
          if (picked.length >= needed) break
          const ident = `${c.name}|${c.version ?? ''}`
          if (seenIds.has(c.id) || seenIdentity.has(ident) || seenNames.has(c.name)) continue
          picked.push({ card: c })
          seenIds.add(c.id)
          seenIdentity.add(ident)
          seenNames.add(c.name)
        }
        // Fallback to another version of the same character if fewer than 3 distinct characters exist
        if (picked.length < needed) {
          for (const c of matching) {
            if (picked.length >= needed) break
            const ident = `${c.name}|${c.version ?? ''}`
            if (seenIds.has(c.id) || seenIdentity.has(ident)) continue
            picked.push({ card: c })
            seenIds.add(c.id)
            seenIdentity.add(ident)
          }
        }
        setExtra(picked)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [en, featuredItems])

  return useMemo(() => [...featuredItems, ...extra].slice(0, 3), [featuredItems, extra])
}

function ExampleCardStrip({
  items,
  onNavigate,
}: {
  items: ExampleCardItem[]
  onNavigate: (next: HelpTarget) => void
}) {
  const allLandscape = items.length > 0 && items.every((x) => x.card.landscape)
  const placeholders = Math.max(0, 3 - items.length)

  return (
    <div
      data-example-cards="1"
      className="rounded-[8px] border border-line/75 bg-night-2/55 px-2.5 pb-2.5 pt-2"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.11em] text-fg-3">
          Exemplos de cartas
        </span>
        <span className="text-[0.68rem] text-fg-3">Clique para ver completa</span>
      </div>

      <div className="mx-auto grid max-w-[400px] grid-cols-3 gap-2 sm:gap-2.5">
        {items.map((item) => {
          const title = item.card.namePt ?? item.card.name
          return (
            <button
              key={item.cardKey ?? item.card.id}
              type="button"
              data-example-card={item.cardKey ?? item.card.id}
              onClick={() => onNavigate({ kind: 'card', cardKey: item.cardKey, card: item.card })}
              aria-label={`Ver carta completa: ${title}`}
              className="group flex min-w-0 flex-col items-center gap-1 rounded-[6px] border border-line/75 bg-night/75 p-1 text-center transition-all hover:-translate-y-0.5 hover:border-gold/80 hover:bg-night focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <div
                className="grid w-full place-items-center overflow-hidden rounded-[4px] bg-night-3/40"
                style={{ aspectRatio: allLandscape ? '940 / 674' : '674 / 940' }}
              >
                <CardImage
                  card={item.card}
                  onClick={null}
                  translate={false}
                  eager
                  className={item.card.landscape ? 'w-full' : 'h-full'}
                />
              </div>
              <span className="w-full truncate px-0.5 text-[0.68rem] font-semibold leading-tight text-[#8dd5ff] transition-colors group-hover:text-gold-2">
                {title}
              </span>
            </button>
          )
        })}

        {Array.from({ length: placeholders }).map((_, i) => (
          <div
            key={`ph-${i}`}
            aria-hidden="true"
            className="flex min-w-0 flex-col items-center gap-1 rounded-[6px] border border-line/40 bg-night/40 p-1"
          >
            <div
              className="w-full animate-pulse rounded-[4px] bg-night-3/60"
              style={{ aspectRatio: allLandscape ? '940 / 674' : '674 / 940' }}
            />
            <span className="h-3 w-3/4 animate-pulse rounded bg-night-3/60" />
          </div>
        ))}
      </div>
    </div>
  )
}

function CardDetailBody({
  cardKey,
  card,
  uidHint,
  state,
  onNavigate,
}: {
  cardKey?: string
  card?: Card
  uidHint?: string
  state: GS
  onNavigate: (next: HelpTarget) => void
}) {
  const c = card ?? (cardKey ? fc(cardKey) : null)
  const [tr, setTr] = useState(false)

  useEffect(() => {
    setTr(false)
  }, [c?.id])

  if (!c) return null

  const inst = cardKey ? findCardInstance(state, cardKey, uidHint) : null
  const kws = cardKeywords(c)
  const counterpart = cardKey ? COUNTERPARTS[cardKey] : undefined

  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <div className={`mx-auto shrink-0 sm:mx-0 ${c.landscape ? 'w-52 sm:w-56' : 'w-40 sm:w-44'}`}>
        <CardImage card={c} translate={tr} onClick={() => setTr((v) => !v)} eager />
        <button
          type="button"
          onClick={() => setTr((v) => !v)}
          aria-pressed={tr}
          className="btn-line mt-2 w-full justify-center !py-1 text-[0.78rem]"
        >
          {tr ? 'Ver original (EN)' : 'Traduzir na carta'}
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div>
          <h3 className="font-display text-lg font-bold leading-tight text-gold-2">{c.namePt ?? c.name}</h3>
          {(c.versionPt || c.version) && (
            <p className="text-[0.8rem] font-medium text-fg-2">{c.versionPt ?? c.version}</p>
          )}
          {c.namePt && c.namePt !== c.name && (
            <p className="mt-0.5 text-[0.72rem] text-fg-3">Original: {c.name}</p>
          )}
        </div>

        {/* Metadados: Tipo, Tintas, Custo, Tintável */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.74rem]">
          <span className="rounded border border-line bg-night-2 px-2 py-0.5 text-fg-2">{TYPE_PT[c.type]}</span>
          {c.inks.map((inkId) => {
            const ink = INK_BY_ID[inkId]
            return (
              <button
                key={inkId}
                type="button"
                onClick={() => onNavigate({ kind: 'ink', id: inkId })}
                className="inline-flex items-center gap-1.5 rounded border border-line bg-night-2 px-2 py-0.5 font-semibold text-fg-2 transition-colors hover:border-gold/70 hover:text-gold-2"
              >
                <InkColorIcon ink={inkId} size={14} />
                {ink.pt}
              </button>
            )
          })}
          <span className="inline-flex items-center gap-0.5 rounded border border-gilt/60 bg-night-2 px-2 py-0.5 font-bold text-gold-2">
            {c.cost} <GameIcon k="I" size={11} />
          </span>
          <span
            className={`rounded border px-2 py-0.5 font-semibold ${
              c.inkwell
                ? 'border-gold/55 bg-gold/10 text-gold-2'
                : 'border-line bg-night-2 text-fg-3'
            }`}
          >
            {c.inkwell ? 'Anel dourado (tintável)' : 'Sem anel'}
          </span>
        </div>

        {/* Atributos numéricos */}
        {(c.strength !== undefined || c.willpower !== undefined || c.lore !== undefined || c.move !== undefined) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded border border-line/70 bg-night-2/80 px-2.5 py-1.5 text-[0.8rem] font-bold tabular-nums">
            {c.strength !== undefined && (
              <span className="inline-flex items-center gap-1 text-gold-2">
                <GameIcon k="S" size={13} /> {c.strength} Força
              </span>
            )}
            {c.willpower !== undefined && (
              <span className="inline-flex items-center gap-1 text-fg">
                <GameIcon k="W" size={13} /> {c.willpower} Vontade
              </span>
            )}
            {c.lore !== undefined && c.lore > 0 && (
              <span className="inline-flex items-center gap-1 text-[#8dd5ff]">
                <GameIcon k="L" size={13} /> {c.lore} Lore
              </span>
            )}
            {c.move !== undefined && (
              <span className="inline-flex items-center gap-1 text-fg-2">
                Mover: {c.move} <GameIcon k="I" size={12} />
              </span>
            )}
          </div>
        )}

        {/* Estado atual na partida */}
        {inst && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[0.72rem]">
            <span className="rounded border border-gilt/50 bg-night-2 px-2 py-0.5 text-fg-2">
              {inst.owner === 'me' ? 'Sua carta' : 'Carta do oponente'} · {ZONE_LABEL[inst.zone]}
            </span>
            {inst.zone === 'play' && inst.exerted && (
              <span className="rounded border border-gold/50 bg-gold/12 px-2 py-0.5 font-semibold text-gold-2">
                Exaurido
              </span>
            )}
            {inst.zone === 'play' && inst.drying && (
              <span className="rounded border border-line bg-night-2 px-2 py-0.5 text-fg-2">Secando</span>
            )}
            {inst.zone === 'play' && inst.dmg > 0 && (
              <span className="inline-flex items-center gap-1 rounded border border-danger/60 bg-danger/15 py-0.5 pl-1 pr-2 font-semibold text-danger">
                <DamageDice value={inst.dmg} size="sm" animateRoll={false} className="-my-1.5 scale-[0.72]" />
                <span>dano</span>
              </span>
            )}
          </div>
        )}

        {/* Palavras-chave clicáveis da carta */}
        {kws.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {kws.map((kw) => (
              <button
                key={kw.en}
                type="button"
                onClick={() => onNavigate({ kind: 'keyword', en: kw.en })}
                className="rounded border border-gold/70 bg-gold/14 px-2 py-0.5 text-[0.74rem] font-bold text-gold-2 underline decoration-dotted underline-offset-2 transition-colors hover:border-mark hover:bg-gold/22 hover:decoration-solid"
              >
                {kw.pt} ({kw.en})
              </button>
            ))}
          </div>
        )}

        {/* Texto traduzido da carta */}
        {c.pt.length > 0 ? (
          <div className="mt-3 space-y-1.5 rounded border border-line/70 bg-night-2/65 p-2.5 text-[0.82rem] leading-snug text-fg-2">
            {c.pt.map((line, i) => (
              <p key={i}>
                <HelperText text={line} excludeCardKey={cardKey} />
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-[0.8rem] italic text-fg-3">
            {typeLine(c, true)} · sem habilidades adicionais.
          </p>
        )}

        {counterpart && (
          <button
            type="button"
            onClick={() => onNavigate({ kind: 'card', cardKey: counterpart.cardKey })}
            className="mt-3 self-start text-[0.76rem] font-semibold text-[#8dd5ff] underline decoration-dotted underline-offset-2 hover:text-[#ccecff] hover:decoration-solid"
          >
            {counterpart.label} →
          </button>
        )}
      </div>
    </div>
  )
}

function KeywordDetailBody({
  en,
  onNavigate,
}: {
  en: string
  onNavigate: (next: HelpTarget) => void
}) {
  const kw = KEYWORD_BY_EN[en]
  const examples = useKeywordExamples(en, kw?.card ?? '')
  if (!kw) return null

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold leading-tight text-gold-2">{kw.pt}</h3>
          <p className="text-[0.78rem] text-fg-3">Em inglês nas cartas: {kw.en}</p>
        </div>
        <span className="rounded-full border border-gold/60 bg-gold/12 px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold-2">
          {GROUP_LABEL[kw.group]}
        </span>
      </div>

      <ExampleCardStrip items={examples} onNavigate={onNavigate} />

      <div className="rounded-[6px] border border-gilt/60 bg-night-2 px-3 py-2.5">
        <p className="text-[0.66rem] font-bold uppercase tracking-[0.11em] text-gold-2/85">Regra oficial</p>
        <p className="mt-1 text-[0.86rem] leading-snug text-fg">
          <HelperText text={kw.reminder} excludeKeywordEn={kw.en} />
        </p>
      </div>

      <div className="rounded-[6px] border border-line/80 bg-night-2/60 px-3 py-2.5">
        <p className="text-[0.66rem] font-bold uppercase tracking-[0.11em] text-[#8dd5ff]">Na prática</p>
        <p className="mt-1 text-[0.84rem] leading-snug text-fg-2">
          <HelperText text={kw.tip} excludeKeywordEn={kw.en} />
        </p>
      </div>

      <div className="flex justify-end pt-1">
        <Link
          to="/palavras-chave"
          className="text-[0.78rem] font-semibold text-gold-2 underline decoration-dotted underline-offset-2 hover:text-mark hover:decoration-solid"
        >
          Ver guia de palavras-chave →
        </Link>
      </div>
    </div>
  )
}

function MechanicDetailBody({
  id,
  onNavigate,
}: {
  id: string
  onNavigate: (next: HelpTarget) => void
}) {
  const m = MECHANICS[id]
  const examples = useMemo<ExampleCardItem[]>(
    () => (m ? m.exampleCards.map((ck) => ({ cardKey: ck, card: fc(ck) })) : []),
    [m],
  )
  if (!m) return null

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold leading-tight text-gold-2">
            <Icons text={m.title} />
          </h3>
          <p className="text-[0.78rem] text-fg-3">Termo em inglês: {m.en}</p>
        </div>
        <span className="rounded-full border border-gilt/60 bg-night-2 px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold-2">
          {m.category}
        </span>
      </div>

      <ExampleCardStrip items={examples} onNavigate={onNavigate} />

      <p className="text-[0.9rem] font-medium leading-snug text-fg">
        <HelperText text={m.summary} excludeMechanicId={m.id} />
      </p>

      <div className="rounded-[6px] border border-gilt/60 bg-night-2 px-3 py-2.5">
        <p className="text-[0.66rem] font-bold uppercase tracking-[0.11em] text-gold-2/85">Como funciona</p>
        <ul className="mt-1.5 space-y-1.5 text-[0.83rem] leading-snug text-fg-2">
          {m.rules.map((r, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
              <span>
                <HelperText text={r} excludeMechanicId={m.id} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[6px] border border-danger/45 bg-[#331019]/70 px-3 py-2.5">
        <p className="text-[0.66rem] font-bold uppercase tracking-[0.11em] text-[#ffb8ae]">Fique atento</p>
        <p className="mt-1 text-[0.82rem] leading-snug text-fg-2">
          <HelperText text={m.watchOut} excludeMechanicId={m.id} />
        </p>
      </div>
    </div>
  )
}

function InkDetailBody({
  id,
  onNavigate,
}: {
  id: InkId
  onNavigate: (next: HelpTarget) => void
}) {
  const ink = INK_BY_ID[id]
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <InkColorIcon ink={id} size={30} standalone />
        <div>
          <h3 className="font-display text-xl font-bold leading-tight text-gold-2">
            {ink.pt}
          </h3>
          <p className="text-[0.76rem] text-fg-3">
            {ink.id} · cor {ink.nick} · decks combinam até 2 tintas
          </p>
        </div>
      </div>

      <p className="text-[0.9rem] leading-snug text-fg">{ink.vibe}</p>

      <div className="rounded-[6px] border border-gilt/60 bg-night-2 px-3 py-2.5">
        <p className="text-[0.66rem] font-bold uppercase tracking-[0.11em] text-gold-2/85">Pontos fortes</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {ink.traits.map((t) => (
            <span key={t} className="rounded border border-line bg-night px-2 py-0.5 text-[0.78rem] text-fg-2">
              <HelperText text={t} />
            </span>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-fg-3">
          Cartas de destaque
        </p>
        <div className="grid grid-cols-2 gap-2">
          {ink.cards.slice(0, 4).map((ck) => {
            const c = fc(ck)
            return (
              <button
                key={ck}
                type="button"
                onClick={() => onNavigate({ kind: 'card', cardKey: ck })}
                className="flex items-center gap-2 rounded border border-line bg-night-2/80 p-1.5 text-left transition-colors hover:border-gold/75"
              >
                <div className="w-8 shrink-0 overflow-hidden rounded-[3px]">
                  <CardImage card={c} onClick={null} translate={false} eager />
                </div>
                <span className="truncate text-[0.76rem] font-semibold text-[#8dd5ff]">
                  {c.namePt ?? c.name}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
