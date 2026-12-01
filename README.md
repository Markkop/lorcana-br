# Lorcana BR

Fansite brasileiro (não oficial) de **Disney Lorcana**: uma partida guiada para aprender jogando, o manual de regras, as seis tintas, palavras-chave, produtos, glossário e as cartas com **tradução impressa sobre a carta**.

https://lorcanabr.com

## Design

As decisões visuais e de texto estão em [`DESIGN.md`](DESIGN.md) (o Iluminário à noite: azul-tinta, ouro e pergaminho; Cinzel nos títulos, Literata no texto). Instruções para agentes em [`AGENTS.md`](AGENTS.md).

## Stack

- Vite + React + TypeScript, Tailwind CSS v4, Motion
- 100% client-side (site estático na Vercel)

## Dados

```bash
node scripts/fetch-cards.mjs   # baixa as cartas da API pública do Lorcast → data/raw-cards.json
node scripts/translate.mjs     # tradução automática (cache em data/translations.json)
node scripts/build-data.mjs    # gera public/data/cards.json, src/data/featured.json e imagens curadas
node scripts/build-products.mjs # resolve as listas de data/product-lists.json → src/data/product-decks.json
```

- `data/featured-pt.json`: traduções revisadas à mão das cartas usadas nas páginas de regras e na partida guiada.
- `data/br-names.json`: nomes oficiais brasileiros de personagens.
- O glossário de correção (exaurir, lore, missão, palavras-chave…) fica em `scripts/build-data.mjs`.

## Desenvolvimento

```bash
npm install
npm run dev
```

---

Disney Lorcana é marca da Disney e da Ravensburger. Imagens das cartas © Disney, via [Lorcast](https://lorcast.com). Este projeto não tem afiliação oficial.
