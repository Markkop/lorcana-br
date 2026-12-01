// Resolve as listas de data/product-lists.json para ids de carta (Lorcast) -> src/data/product-decks.json
import { readFileSync, writeFileSync } from 'node:fs'
const L = JSON.parse(readFileSync('data/product-lists.json', 'utf8'))
const { cards } = JSON.parse(readFileSync('data/raw-cards.json', 'utf8'))
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']+/g, ' ').trim()
const full = (c) => norm(c.name + (c.version ? ' ' + c.version : ''))
const SPECIAL = new Set(['Enchanted', 'Epic', 'Iconic', 'Promo'])
const setNum = (code) => (/^\d+$/.test(code) ? +code : -1)

const out = {}
for (const [key, d] of Object.entries(L)) {
  let sum = 0
  out[key] = d.list.map((line) => {
    const [, q, name] = line.match(/^(\d+) (.+)$/)
    sum += +q
    const hits = cards.filter((c) => full(c) === norm(name) && !SPECIAL.has(c.rarity))
    if (!hits.length) throw new Error(`${key}: não encontrado ${name}`)
    const inSet = hits.filter((c) => c.set.code === d.set)
    const pick = (inSet.length ? inSet : hits.filter((c) => setNum(c.set.code) > 0 && setNum(c.set.code) <= +d.set).sort((a, b) => setNum(b.set.code) - setNum(a.set.code)))[0] ?? hits[0]
    return { id: pick.id, q: +q, ...(d.foils.some((f) => norm(f) === norm(name)) ? { foil: 1 } : {}) }
  })
  if (sum !== 60) throw new Error(`${key}: soma ${sum}`)
}
const promo = cards.find((c) => c.set.code === 'PD1' && c.name === 'Rapunzel' && c.version === 'Ethereal Protector')
out['rapunzel-promo'] = [{ id: promo.id, q: 1, foil: 1 }]
// Capas (cartas que aparecem na "caixa" de cada produto)
const COVERS = {
  'archazia-ametista-aco': [['Iago', 'Giant Spectral Parrot', '7'], ['Jafar', 'Newly Crowned', '7']],
  'archazia-rubi-safira': [['Beast', 'Frustrated Designer', '7'], ['Belle', 'Mechanic Extraordinaire', '7']],
  'jafar-ambar-ametista': [['Bruno Madrigal', 'Singing Seer', '8'], ['Tiana', 'Natural Talent', '8']],
  'jafar-rubi-aco': [['Stitch', 'Alien Troublemaker', '8'], ['Mulan', 'Charging Ahead', '8']],
  'wilds-2p': [['Buzz Lightyear', 'On the Way', '12'], ['Mrs. Incredible', 'Super Stretchy', '12']],
  'rapunzel-kit': [['Rapunzel', 'High Climber', '8'], ['Rapunzel', 'Ethereal Protector', 'PD1']],
  'hyperia-2p': [['Madam Mim', 'Resourceful Trickster', '14'], ['Baymax', 'Amped Up', '14']],
}
out.covers = Object.fromEntries(
  Object.entries(COVERS).map(([k, list]) => [
    k,
    list.map(([n, v, st]) => {
      const c = cards.find((x) => x.name === n && x.version === v && x.set.code === st && !['Enchanted', 'Epic', 'Iconic'].includes(x.rarity))
      if (!c) throw new Error('capa ' + n + ' ' + v)
      return c.id
    }),
  ]),
)
writeFileSync('src/data/product-decks.json', JSON.stringify(out))
console.log('ok', Object.keys(out))
