# Lorcana BR

Fansite brasileiro (não oficial) de **Disney Lorcana**: aula guiada interativa, regras ilustradas, as 6 tintas, palavras-chave, glossário e um explorador com **tradução pt-BR sobre a carta** para mais de 3.500 cartas.

🔗 https://lorcana.markkop.dev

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

- `data/featured-pt.json`: traduções revisadas à mão das cartas usadas nas aulas.
- `data/br-names.json`: nomes oficiais brasileiros de personagens.
- O glossário de correção (exaurir, lore, missão, palavras-chave…) fica em `scripts/build-data.mjs`.

## Desenvolvimento

```bash
npm install
npm run dev
```

---

Disney Lorcana é marca da Disney e da Ravensburger. Imagens das cartas © Disney, via [Lorcast](https://lorcast.com). Este projeto não tem afiliação oficial.
