---
name: Lorcana BR
version: 2
tokens:
  color:
    paper: "#f4f2ec"      # fundo de todas as páginas
    paper-2: "#ebe7dd"    # superfícies rebaixadas: tapete do jogo, campos, linhas de tabela
    ink: "#1d1b22"        # texto principal e a ação principal
    ink-2: "#4a4752"      # texto secundário
    ink-3: "#5c5863"      # metadados (contraste 6:1 sobre paper, legível mesmo a 13px)
    rule: "#d6d1c4"       # fios divisórios e bordas
    mark: "#ffe15a"       # marca-texto: só para "olhe aqui"
    danger: "#b3261e"     # erro e jogada proibida
    amber: "#f4b223"      # as seis tintas: só para identificar a tinta
    amethyst: "#9a4fa8"
    emerald: "#2a9d4a"
    ruby: "#d3082f"
    sapphire: "#0a8fd0"
    steel: "#9aa6b6"
  font:
    family: "Literata"   # uma família só, serifada, feita para leitura em tela
    body: 17px
    scale: [13, 15, 17, 21, 28, 40, 56]
  radius: 4px
  space: 4px base (4, 8, 12, 16, 24, 32, 48, 72)
---

# DESIGN.md · Lorcana BR

Fansite em português para aprender Disney Lorcana. Quem chega aqui quer
três coisas: entender as regras, ler cartas em inglês e saber o que comprar.

## Ideia

**Tinta no papel.** O site é um manual de regras impresso que alguém usou:
papel, tinta preta, fios divisórios e marca-texto amarelo nas partes que
importam. A cor de verdade vem das cartas (a arte oficial) e das seis tintas
do jogo, que aparecem só quando identificam uma tinta.

Por que papel e não o azul-noite com dourado da marca: o texto das cartas já é
impresso em pergaminho, e o site é material de consulta. Fundo claro e texto
escuro leem melhor por muito tempo. Não existe tema escuro nesta versão.

## Regras

### Cor
- A ação principal da tela é o único bloco preenchido de `ink`. Uma por tela.
- `mark` (marca-texto) só aparece para guiar o olhar: o passo da partida
  guiada, o termo buscado, a nota que não pode ser esquecida. Nunca decoração.
- As seis tintas aparecem como quadradinhos de cor ao lado do nome da tinta,
  ou como dado (barra de proporção de tintas de um deck). Nunca em fundo de
  seção, gradiente ou brilho.
- Cor sempre vem de token. Sem hex solto no código, exceto os dados das tintas.

### Tipografia
- Literata em tudo: títulos, texto, botões, números. Hierarquia por tamanho e
  peso, não por outra família.
- Títulos em peso 700, retos (sem itálico). Itálico só para texto de
  ambientação das cartas e lembretes de regra, como nas cartas reais.
- Corpo de texto 17px, entrelinha 1.55, linhas de até ~70 caracteres.
- Caixa alta só em rótulos curtos de tabela, nunca em parágrafo.

### Layout
- Alinhado à esquerda. Nada centralizado por padrão.
- Assimetria de livro: coluna de texto e uma coluna de margem para notas
  ("Na margem") em telas largas. No celular, a nota entra no fluxo.
- Numeração só onde há sequência real: as seções do manual de regras e os
  passos da preparação.
- Listas e tabelas antes de cards. Card (caixa com borda) só para um objeto
  que a pessoa pode pegar: uma carta, um produto. Nunca card dentro de card.

### Forma
- Raio de 4px em botões, campos e caixas. Sem pílulas.
- Bordas de 1px em `rule`. Sombra só nas imagens de carta (são objetos).
- Ícones: só os símbolos do jogo ({S} força, {W} vontade, {L} lore, {I} tinta,
  {E} exaurir), na cor do texto. Sem ícone decorativo, sem ícone em quadradinho.

### Movimento
- Movimento explica uma mudança de lugar ou estado: a carta indo para o
  tinteiro, a tradução cobrindo a carta. Nada se mexe sozinho em repouso.
- Transições de 150 a 300ms, ease-out, sem quique. Sem pulsar, sem brilho.
- `prefers-reduced-motion` desliga tudo que não é essencial.

### Texto
- O título diz o que a página é. Sem sobretítulo, slogan ou frase de efeito.
- Botão diz a ação: "Jogar a partida guiada", "Abrir a caixa", "Copiar a lista".
- Sem emoji. Sem travessão (—) no texto do site; use ponto ou vírgula. O
  travessão só aparece onde a própria carta usa (custos de habilidade).
- Fale com a pessoa ("você"), frases curtas, termo em inglês entre parênteses
  na primeira vez quando ajuda a ler a carta.

### Estados
Toda tela que carrega dados mostra carregando, vazio e erro. Toda ação que
falha diz o porquê ("Está secando: entrou neste turno").

## Não fazer
- Sobretítulo acima do título, selo/pílula acima do título principal.
- Números grandes de efeito ("20 · 60 · 2") como enfeite de capa.
- Grade de cards iguais com ícone, título e texto.
- Gradiente, texto em gradiente, brilho, halo, vidro (blur), estrelas de fundo.
- Emoji como ícone. Ícone dentro de quadrado colorido.
- Card dentro de card, borda colorida de um lado só.
- Placeholder repetindo o rótulo.
