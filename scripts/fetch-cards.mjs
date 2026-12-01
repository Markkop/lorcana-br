// Baixa todas as cartas da API pública do Lorcast para data/raw-cards.json
import { writeFileSync } from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sets = (await (await fetch('https://api.lorcast.com/v0/sets')).json()).results;
const all = [];
for (const s of sets) {
  const res = await fetch(`https://api.lorcast.com/v0/sets/${s.code}/cards`);
  if (!res.ok) { console.warn('skip', s.code, res.status); continue; }
  const cards = await res.json();
  for (const c of cards) all.push(c);
  console.log(s.code, s.name, cards.length);
  await sleep(120);
}
writeFileSync(new URL('../data/raw-cards.json', import.meta.url), JSON.stringify({ sets, cards: all }));
console.log('total', all.length);
