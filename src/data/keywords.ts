export interface Keyword {
  en: string
  pt: string
  short: string
  reminder: string
  tip: string
  card: string
  emoji: string
  group: 'defesa' | 'ataque' | 'utilidade' | 'jogada'
}

export const KEYWORDS: Keyword[] = [
  {
    en: 'Bodyguard',
    pt: 'Guarda-costas',
    short: 'Protege os aliados: o oponente tem que desafiá-lo primeiro.',
    reminder:
      'Este personagem pode entrar em jogo exaurido. Um personagem oponente que desafiar um dos seus personagens deve escolher um com Guarda-costas, se possível.',
    tip: 'Entrar exaurido deixa ele pronto pra ser desafiado no turno do oponente — é o “escudo” do seu time.',
    card: 'goofy-musketeer',
    emoji: '🛡️',
    group: 'defesa',
  },
  {
    en: 'Evasive',
    pt: 'Evasivo',
    short: 'Só personagens com Evasivo podem desafiá-lo.',
    reminder: 'Só personagens com Evasivo podem desafiar este personagem.',
    tip: 'Ótimo para sair em missão com segurança. Um Evasivo pode desafiar qualquer um normalmente.',
    card: 'mickey-tailor',
    emoji: '🪶',
    group: 'defesa',
  },
  {
    en: 'Ward',
    pt: 'Proteção',
    short: 'Oponentes não podem escolhê-lo com efeitos.',
    reminder: 'Oponentes não podem escolher este personagem, exceto para desafiar.',
    tip: 'Protege de efeitos “escolhido” (como Fogo de Dragão), mas não de efeitos que afetam “todos”.',
    card: 'aladdin-ali',
    emoji: '✨',
    group: 'defesa',
  },
  {
    en: 'Resist',
    pt: 'Resistência',
    short: 'Reduz todo dano recebido.',
    reminder: 'O dano causado a este personagem é reduzido em N.',
    tip: 'Vale contra desafios e contra efeitos de dano. Resistência +1 contra 3 de dano = 2 de dano.',
    card: 'eeyore',
    emoji: '🪨',
    group: 'defesa',
  },
  {
    en: 'Rush',
    pt: 'Ímpeto',
    short: 'Pode desafiar no turno em que entra.',
    reminder: 'Este personagem pode desafiar no turno em que é jogado.',
    tip: 'Ignora a “tinta secando” só para desafiar. Ainda não pode sair em missão nesse turno.',
    card: 'peter-pan-rush',
    emoji: '⚡',
    group: 'ataque',
  },
  {
    en: 'Challenger',
    pt: 'Desafiante',
    short: 'Ganha força extra ao desafiar.',
    reminder: 'Ao desafiar, este personagem recebe +N {S}.',
    tip: 'O bônus só vale quando ele desafia — não quando é desafiado.',
    card: 'captain-hook',
    emoji: '⚔️',
    group: 'ataque',
  },
  {
    en: 'Reckless',
    pt: 'Imprudente',
    short: 'Não pode sair em missão e deve desafiar se puder.',
    reminder: 'Este personagem não pode sair em missão e deve desafiar a cada turno, se possível.',
    tip: 'Se não houver alvo válido, ele simplesmente fica parado. Pode usar habilidades normalmente.',
    card: 'gaston',
    emoji: '😤',
    group: 'ataque',
  },
  {
    en: 'Alert',
    pt: 'Alerta',
    short: 'Pode desafiar personagens com Evasivo.',
    reminder: 'Este personagem pode desafiar como se tivesse Evasivo.',
    tip: 'A resposta para decks cheios de Evasivo.',
    card: 'cri-kee',
    emoji: '👀',
    group: 'ataque',
  },
  {
    en: 'Support',
    pt: 'Apoio',
    short: 'Ao sair em missão, empresta sua força a outro.',
    reminder: 'Sempre que este personagem sair em missão, você pode somar a {S} dele à {S} de outro personagem escolhido neste turno.',
    tip: 'Combine com personagens que ganham algo por ter muita força.',
    card: 'heihei',
    emoji: '🤝',
    group: 'utilidade',
  },
  {
    en: 'Singer',
    pt: 'Cantor',
    short: 'Conta como custo maior para cantar canções.',
    reminder: 'Este personagem conta como custo N para cantar canções.',
    tip: 'Uma Ariel de custo 3 com Cantor 5 canta “Livre Estou” (custo 5) de graça.',
    card: 'ariel-singer',
    emoji: '🎤',
    group: 'utilidade',
  },
  {
    en: 'Sing Together',
    pt: 'Cantar Juntos',
    short: 'Vários personagens somam custos para cantar.',
    reminder:
      'Qualquer número de personagens seus (ou dos colegas de equipe) com custo total N ou mais pode exaurir para cantar esta canção de graça.',
    tip: 'Aparece em canções grandes. Junte o coral!',
    card: 'circle-of-life',
    emoji: '🎶',
    group: 'utilidade',
  },
  {
    en: 'Shift',
    pt: 'Shift (Evolução)',
    short: 'Jogue por cima de uma versão do mesmo personagem, pagando menos.',
    reminder: 'Você pode pagar N {I} para jogar esta carta sobre um dos seus personagens com o mesmo nome.',
    tip: 'Herda o estado da carta de baixo: se ela já estava “seca”, a nova pode agir no mesmo turno!',
    card: 'stitch-rockstar',
    emoji: '🦋',
    group: 'jogada',
  },
  {
    en: 'Boost',
    pt: 'Impulso',
    short: 'Pague tinta para colocar uma carta sob ele.',
    reminder:
      'Uma vez durante o seu turno, você pode pagar N {I} para colocar a carta do topo do seu deck virada para baixo sob este personagem.',
    tip: 'Cartas embaixo ativam bônus como “enquanto houver uma carta sob este personagem…”.',
    card: 'kanga',
    emoji: '📚',
    group: 'jogada',
  },
  {
    en: 'Vanish',
    pt: 'Desvanecer',
    short: 'Se o oponente o escolher com uma ação, ele é banido.',
    reminder: 'Quando um oponente escolher este personagem para uma ação, bana-o.',
    tip: 'Ilusões fantasmas: fortes por custo baixo, mas frágeis contra ações.',
    card: 'rajah',
    emoji: '👻',
    group: 'jogada',
  },
]

export const KEYWORD_PT: Record<string, string> = Object.fromEntries(KEYWORDS.map((k) => [k.en, k.pt]))
