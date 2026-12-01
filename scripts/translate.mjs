// Tradução automática (en -> pt-BR) das linhas de texto das cartas, com cache em data/translations.json.
// Os ícones {S} {W} {L} {I} {E} são protegidos antes da tradução.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const root = new URL('../data/', import.meta.url);
const raw = JSON.parse(readFileSync(new URL('raw-cards.json', root)));
const cachePath = new URL('translations.json', root);
const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath)) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const items = new Set();
for (const c of raw.cards) {
  for (const l of (c.text || '').split('\n')) if (l.trim()) items.add(l.trim());
  if (c.flavor_text) for (const l of c.flavor_text.split('\n')) if (l.trim()) items.add(l.trim());
  items.add(c.name);
  if (c.version) items.add(c.version);
}
const todo = [...items].filter((t) => !(t in cache));
console.log('total', items.size, 'todo', todo.length);

const protect = (t) => t.replace(/\{([A-Z])\}/g, '⟦$1⟧');
const unprotect = (t) => t.replace(/⟦\s*([A-Z])\s*⟧/g, '{$1}');

async function tr(text) {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ q: text }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      return j[0].map((s) => s[0]).join('');
    } catch (e) {
      console.warn('retry', attempt, e.message);
      await sleep(30000 * (attempt + 1));
    }
  }
  throw new Error('failed');
}

let batch = [];
let len = 0;
let done = 0;
async function flush() {
  if (!batch.length) return;
  const out = (await tr(batch.map(protect).join('\n'))).split('\n');
  if (out.length === batch.length) {
    batch.forEach((b, i) => (cache[b] = unprotect(out[i].trim())));
  } else {
    for (const b of batch) { cache[b] = unprotect((await tr(protect(b))).trim()); await sleep(150); }
  }
  done += batch.length;
  batch = []; len = 0;
  writeFileSync(cachePath, JSON.stringify(cache, null, 0));
  console.log('done', done, '/', todo.length);
  await sleep(400);
}
for (const t of todo) {
  if (len + t.length > 3500) await flush();
  batch.push(t); len += t.length + 1;
}
await flush();
console.log('ok');
