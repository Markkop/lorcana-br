# AGENTS.md · Lorcana BR

Leia `DESIGN.md` antes de mexer em qualquer tela. Ele decide cor, tipo,
layout, movimento e texto. Se uma decisão não estiver lá, pergunte; não
preencha com o padrão do modelo.

## O projeto
- Vite + React + TypeScript + Tailwind v4 (tokens em `src/index.css`, espelhando `DESIGN.md`).
- Todo conteúdo visível em português do Brasil.
- Dados de cartas: `scripts/fetch-cards.mjs` → `scripts/translate.mjs` → `scripts/build-data.mjs`.
- Produtos: `data/product-lists.json` → `node scripts/build-products.mjs`.
- Partida guiada: `src/tutorial/` (engine determinístico + roteiro em `script.ts`).

## Até onde ir sozinho
- **Faz sozinho:** correção de texto, typo, ajuste de espaçamento dentro da escala, bug visual.
- **Pergunta antes:** nova página, novo componente, mudança de regra do jogo no roteiro,
  qualquer cor, fonte ou padrão fora do `DESIGN.md`.
- **Nunca:** publicar, apagar domínio/DNS, mudar a conta da Vercel ou do Porkbun sem pedido explícito.

## Revisão (para cada elemento novo)
1. Por que ele está aqui?
2. Qual o objetivo dele?
3. Quem decidiu esse texto?
4. O que acontece carregando, com erro e vazio?
5. A decisão nova foi escrita no `DESIGN.md`?
