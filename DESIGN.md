---
name: Lorcana BR
version: 3
tokens:
  color:
    night: "#0c1126"      # fundo de todas as páginas
    night-2: "#131a37"    # superfícies elevadas: campos, placas
    night-3: "#1c2550"    # miolo do hexágono de custo, fundo de carta carregando
    wood: "#17100b"       # mesa de madeira da biblioteca (partida guiada)
    wood-2: "#241911"     # centro iluminado da mesa
    mat: "#121a38"        # tapete de neoprene da partida guiada
    mat-2: "#0b1024"      # borda escura do tapete
    fg: "#efe9da"         # texto principal (marfim)
    fg-2: "#c4bed2"       # texto secundário
    fg-3: "#9b96b2"       # metadados (contraste 6:1 sobre night)
    line: "#29315a"       # fios divisórios comuns
    gold: "#e2bc62"       # a ação principal, estado ativo, ornamento
    gold-2: "#f3dc9f"     # títulos
    gold-3: "#a57b2d"     # borda da tradução sobre a carta
    gilt: "#6f5a2e"       # filete dourado: moldura de placa, fio de seção, cabeçalho
    parchment: "#f3e9d2"  # só onde há texto de carta traduzido
    sepia: "#2b2214"      # texto sobre pergaminho
    sepia-2: "#5d4c33"
    mark: "#ffd95a"       # marca-texto: só para "olhe aqui"
    danger: "#ff7b6b"     # erro e jogada proibida
    amber: "#f4b223"      # as seis tintas: só para identificar a tinta
    amethyst: "#9a4fa8"
    emerald: "#2a9d4a"
    ruby: "#d3082f"
    sapphire: "#0a8fd0"
    steel: "#9aa6b6"
  font:
    display: "Cinzel"    # h1, h2, marca e números de seção. Nunca em parágrafo.
    text: "Literata"     # todo o resto
    body: 17px
    scale: [13, 15, 17, 21, 28, 40, 56]
  radius: 6px
  space: 4px base (4, 8, 12, 16, 24, 32, 48, 72)
---

# DESIGN.md · Lorcana BR

Fansite em português para aprender Disney Lorcana. Quem chega aqui quer
três coisas: entender as regras, ler cartas em inglês e saber o que comprar.

## Ideia

**O Iluminário à noite.** No jogo, os Iluminadores trabalham no Grande
Iluminário com tinta mágica. O site é essa biblioteca depois que escurece:
azul-tinta profundo, filetes e títulos em ouro como a gravação de uma capa de
livro, e pergaminho só onde há texto de carta. A cor viva vem das cartas e das
seis tintas.

O ornamento do site é um só e vem do jogo: o **hexágono** do custo de tinta.
Ele aparece na marca, no número das seções das regras, no custo das cartas e
na ponta do filete que fica abaixo de cada título. Nada de estrela, brilho
genérico ou ícone decorativo.

A versão 2 (papel claro e tinta preta) ficou limpa demais e perdeu o clima do
jogo. A versão 3 recupera o azul e o ouro da primeira, sem os vícios dela
(texto em gradiente, vidro, estrelas piscando, pílulas, emoji).

## Regras

### Cor
- A ação principal da tela é o único botão de ouro preenchido (`.btn`). Uma por tela.
- Ouro também marca o estado ativo (aba, filtro ligado, link do menu) e os
  filetes. Nunca em fundo de seção inteira.
- `mark` (marca-texto) só guia o olhar: o passo da partida guiada, o termo
  buscado, a nota que não pode ser esquecida.
- Pergaminho (`parchment` + `sepia`) só na tradução impressa sobre a carta.
- As seis tintas aparecem como losango ao lado do nome da tinta, ou como dado
  (barra de proporção de um deck). Nunca em fundo, gradiente ou brilho.
- Cor sempre vem de token. Sem hex solto no código, exceto os dados das tintas
  e o verso marrom da carta.

### Tipografia
- Cinzel (inscrição romana, como a marca do jogo) em h1, h2, na marca e nos
  números de seção. Peso 700, cor `gold-2`, sólida.
- Literata em todo o resto: texto, botões, tabelas, h3. Números longos em
  Literata (os algarismos da Cinzel confundem 1 com I).
- Corpo 17px, entrelinha 1.55, linhas de até ~70 caracteres.
- Itálico para ambientação das cartas, lembretes de regra e o nome do jogo conforme o guia da Ravensburger.
- Caixa alta só em rótulos curtos (`.label`), nunca em parágrafo.

### Layout
- Alinhado à esquerda. Nada centralizado por padrão.
- O cabeçalho compartilhado identifica o site como fansite não oficial junto à marca. O rodapé reúne os créditos exigidos pela Ravensburger, a fonte das cartas e o contato sobre direitos autorais.
- A partida guiada usa o cabeçalho e o rodapé do site. A navegação por capítulos fica acima da mesa, que ocupa a área disponível e permite rolar a página até o rodapé.
- Todo título de página tem o filete com hexágono logo abaixo (`Flourish`).
- Coluna de texto e notas "Na margem" em telas largas. No celular, a nota entra no fluxo.
- Numeração só onde há sequência real: seções das regras, passos da preparação.
- Listas e tabelas antes de cards. Caixa com moldura (`.plate`) só para um
  objeto que a pessoa pode pegar ou um trecho que resume a página: uma carta,
  a caixa de um produto, a ficha da carta, "o jogo em um parágrafo". Nunca
  placa dentro de placa.

### Forma e profundidade
- Raio de 6px em botões, campos e placas. Sem pílulas.
- `.plate`: fundo `night-2`, filete `gilt` e um segundo filete interno bem
  fraco, como a moldura das cartas. É a única caixa com sombra além das cartas.
- Cartas são objetos: sombra própria, inclinam e refletem a luz sob o mouse
  (só mouse, só cartas clicáveis, desligado com movimento reduzido). Foil só
  nas cartas que são foil de verdade.
- Fundo da página: luz de lampião parada no alto e um grão de papel bem leve.
  Nada se mexe no fundo.
- Mesa da partida guiada (`/aprender`): tapete de neoprene azul-marinho com
  costura dourada e emblema hexagonal gravado, inclinado em perspectiva 3D
  sobre mesa de madeira escura (`wood`). Pilha de 60 cartas com espessura
  física, trilhas de Lore (0–20) com pino deslizante, dados físicos 3D
  rubi e ouro para dano (divididos em múltiplos d6 acima de 6, como em
  partidas reais de mesa), moeda de passar turno, mão do oponente sobreposta
  à borda superior do tapete e sua mão em leque curvo à frente. Ações feitas
  por arrastar e soltar direto na mesa (carta 3D inclinada da mão para
  tinteiro, campo, deck ou base de Shift/Canção; arco dourado de personagens
  na mesa para Lore, desafio ou local; anel hexagonal de tinta ao soltar),
  com toque curto reservado para inspecionar e traduzir a carta. Ações do
  oponente e sequências automáticas exibem voos 3D completos em tela (compra
  do deck para a mão, revelação e giro 3D ao colocar no tinteiro, entrada em
  arco sobre o tapete, arco de mira com gema de Lore em Missões e envio ao
  descarte ao banir). Em Desafios, abre-se uma vista expandida lado a lado
  em 4 etapas didáticas (Encontro com destaque de efeitos ativos e inativos,
  troca simultânea de Força `{S}`, dados 3D de dano rolando sobre cada carta
  com barra de Vontade `{W}` e carimbo de Resultado), avançando manualmente
  no ritmo do jogador (Voltar / Avançar etapa / Pular) com tradução rápida. A partida prossegue sem aceleração até 20 de Lore (Turnos 1 a 8),
  cobrindo Mulligan, Resistência, habilidades desencadeadas, cura, Itens
  ativados (`{E}`), Ações diretas, banimento, Proteção (Ward) e dano em
  área. Ao vencer, abre-se o explorador interativo pós-partida (`VictoryHub`)
  com abas por categoria, tradução de cartas, simulador de dados 3D,
  comparadores interativos de regras e salto direto para rever cada
  momento na mesa. Orientação em balão contextual ancorado junto à carta ou
  área destacada, sem faixa fixa no topo nem barra lateral verbosa; palavras-chave,
  mecânicas e nomes de cartas/personagens em todos os textos de ajuda aparecem
  coloridos e sublinhados para abrir um diálogo detalhado com tradução, estado
  na mesa e navegação cruzada entre termos.

### Movimento
- Movimento explica mudança de lugar ou estado: a carta indo para o tinteiro,
  a tradução cobrindo a carta, o sublinhado do menu indo para a página nova,
  o leque de cartas abrindo na capa uma vez.
- Transições de 150 a 450ms, ease-out, sem quique. Sem pulsar, sem brilho
  piscando, sem animação em loop.
- `prefers-reduced-motion` desliga tudo que não é essencial.

### Texto
- O título diz o que a página é. Sem sobretítulo, slogan ou frase de efeito.
- Botão diz a ação: "Jogar a partida guiada", "Abrir a caixa", "Copiar a lista".
- Sem emoji. Sem travessão (—) no texto do site; use ponto ou vírgula.
- Fale com a pessoa ("você"), frases curtas, termo em inglês entre parênteses
  na primeira vez quando ajuda a ler a carta.
- A tradução sobre a carta preserva a faixa de créditos da imagem. O nome de quem ilustrou também aparece na ficha da carta e na inspeção da partida quando consta nos dados.

### Estados
Toda tela que carrega dados mostra carregando, vazio e erro. Toda ação que
falha diz o porquê ("Está secando: entrou neste turno").

## Não fazer
- Texto em gradiente, vidro (blur), estrelas de fundo, brilho pulsando, confete.
- Sobretítulo acima do título, selo/pílula acima do título principal.
- Números grandes de efeito ("20 · 60 · 2") como enfeite de capa.
- Grade de cards iguais com ícone, título e texto.
- Emoji como ícone. Ícone dentro de quadrado colorido.
- Placa dentro de placa, borda colorida de um lado só (exceto citação).
- Ouro em parágrafo inteiro ou em mais de um botão preenchido por tela.
- Placeholder repetindo o rótulo.
