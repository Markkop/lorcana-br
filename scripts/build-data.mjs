// Gera os dados usados pelo site:
//  - src/data/featured.json  (cartas curadas, tradução revisada à mão, imagens locais)
//  - public/data/cards.json  (todas as cartas, tradução automática + glossário)
//  - public/cards/*.avif     (imagens das cartas curadas)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'

const r = (p) => JSON.parse(readFileSync(new URL('../data/' + p, import.meta.url)))
const raw = r('raw-cards.json')
const tr = existsSync(new URL('../data/translations.json', import.meta.url)) ? r('translations.json') : {}
const featuredIds = r('featured-ids.json')
const featuredPt = r('featured-pt.json')
const brNames = r('br-names.json')
const nameFixes = r('name-fixes.json')
// Nome/versão traduzido por máquina, com as correções conhecidas
const fixName = (en, pt) => {
  if (!pt) return undefined
  if (en in nameFixes.exact) return nameFixes.exact[en] || undefined
  for (const [from, to] of nameFixes.replace) pt = pt.split(from).join(to)
  return pt
}
const fixText = (t) => {
  for (const [from, to] of nameFixes.replace) t = t.split(from).join(to)
  return t
}

// ---------- Linhas de palavra-chave com texto canônico ----------
const KW = [
  [/^Evasive \(.*\)$/, () => 'Evasivo (Só personagens com Evasivo podem desafiar este personagem.)'],
  [/^Bodyguard \(.*\)$/, () => 'Guarda-costas (Este personagem pode entrar em jogo exaurido. Um personagem oponente que desafiar um dos seus personagens deve escolher um com Guarda-costas, se possível.)'],
  [/^Ward \(.*\)$/, () => 'Proteção (Oponentes não podem escolher este personagem, exceto para desafiar.)'],
  [/^Rush \(.*\)$/, () => 'Ímpeto (Este personagem pode desafiar no turno em que é jogado.)'],
  [/^Reckless \(.*\)$/, () => 'Imprudente (Este personagem não pode sair em missão e deve desafiar a cada turno, se possível.)'],
  [/^Support \(.*\)$/, () => 'Apoio (Sempre que este personagem sair em missão, você pode somar a {S} dele à {S} de outro personagem escolhido neste turno.)'],
  [/^Vanish \(.*\)$/, () => 'Desvanecer (Quando um oponente escolher este personagem para uma ação, bana-o.)'],
  [/^Alert \(.*\)$/, () => 'Alerta (Este personagem pode desafiar como se tivesse Evasivo.)'],
  [/^Challenger \+(\d+) \(.*\)$/, (m) => `Desafiante +${m[1]} (Ao desafiar, este personagem recebe +${m[1]} {S}.)`],
  [/^Resist \+(\d+) \(.*\)$/, (m) => `Resistência +${m[1]} (O dano causado a este personagem é reduzido em ${m[1]}.)`],
  [/^Singer (\d+) \(.*\)$/, (m) => `Cantor ${m[1]} (Este personagem conta como custo ${m[1]} para cantar canções.)`],
  [/^Boost (\d+) \{I\} \(.*under this (character|location|item)\.\)$/, (m) =>
    `Impulso ${m[1]} {I} (Uma vez durante o seu turno, você pode pagar ${m[1]} {I} para colocar a carta do topo do seu deck virada para baixo sob ${m[2] === 'character' ? 'este personagem' : m[2] === 'location' ? 'este local' : 'este item'}.)`],
  [/^Shift (\d+)(?: \{I\})? \(You may pay \d+ \{I\} to play this on top of one of your characters named (.+?)\.\)$/, (m) =>
    `Shift ${m[1]} {I} (Você pode pagar ${m[1]} {I} para jogar esta carta sobre um dos seus personagens chamado ${m[2].replace(/ or /g, ' ou ')}.)`],
  [/^\(A character with cost (\d+) or more can \{E\} to sing this song for free\.\)$/, (m) =>
    `(Um personagem de custo ${m[1]} ou mais pode {E} para cantar esta canção de graça.)`],
  [/^Sing Together (\d+) \([^)]*\)$/, (m) =>
    `Cantar Juntos ${m[1]} (Qualquer número de personagens seus ou dos seus colegas de equipe com custo total ${m[1]} ou mais pode {E} para cantar esta canção de graça.)`],
]

// ---------- Correções de glossário na tradução automática ----------
const FIX = [
  [/\bconhecimentos?\b/g, 'lore'],
  [/\bConhecimento\b/g, 'Lore'],
  [/\bExerce\b/g, 'Exaura'],
  [/\bExerça\b/g, 'Exaura'],
  [/\bExercer\b/g, 'Exaurir'],
  [/\bexercite\b/g, 'exaura'],
  [/\bexercitá-/g, 'exauri-'],
  [/\bexercê-/g, 'exauri-'],
  [/\bexercitad(o|a|os|as)\b/g, 'exaurid$1'],
  [/\bexercid(o|a|os|as)\b/g, 'exaurid$1'],
  [/\besgotad(o|a|os|as)\b/g, 'exaurid$1'],
  [/\bexaust(o|a|os|as)\b/g, 'exaurid$1'],
  [/\bexercer\b/g, 'exaurir'],
  [/\bexerça\b/g, 'exaura'],
  [/\bexercem\b/g, 'exaurem'],
  [/\bexerce\b/g, 'exaure'],
  [/\bbaralhos\b/g, 'decks'],
  [/\bbaralho\b/g, 'deck'],
  [/\bBaralho\b/g, 'Deck'],
  [/\blocalizações\b/g, 'locais'],
  [/\bLocalizações\b/g, 'Locais'],
  [/\blocalização\b/g, 'local'],
  [/\bLocalização\b/g, 'Local'],
  [/\b(joga|jogar|jogue) com (esse|este|essa|esta) /g, '$1 $2 '],
  [/\binterpreta (esse|este|essa|esta) /g, 'joga $1 '],
  [/\binterpretar\b/g, 'jogar'],
  [/\binterpreta\b/g, 'joga'],
  [/\brealizar uma missão\b/g, 'sair em missão'],
  [/\brealiza uma missão\b/g, 'sai em missão'],
  [/\brealizarem uma missão\b/g, 'saírem em missão'],
  [/\bfizer uma missão\b/g, 'sair em missão'],
  [/\bfizerem uma missão\b/g, 'saírem em missão'],
  [/\bfaz uma missão\b/g, 'sai em missão'],
  [/\bfazer uma missão\b/g, 'sair em missão'],
  [/\bRush\b/g, 'Ímpeto'],
  [/\bPressa\b/g, 'Ímpeto'],
  [/\bAla\b/g, 'Proteção'],
  [/\besgotar\b/g, 'exaurir'],
  [/\bSuporte\b/g, 'Apoio'],
  [/\bDesafiador\b/g, 'Desafiante'],
  [/\bGuarda-Costas\b/g, 'Guarda-costas'],
  [/\bBoost\b/g, 'Impulso'],
  [/\bVanish\b/g, 'Desvanecer'],
  [/\b(personagens?|cartas?|itens|item|locais|local|ações|ação|canções|canção) (Amber)\b/g, '$1 Âmbar'],
  [/\b(personagens?|cartas?|itens|item|locais|local|ações|ação|canções|canção) (Amethyst)\b/g, '$1 Ametista'],
  [/\b(personagens?|cartas?|itens|item|locais|local|ações|ação|canções|canção) (Emerald)\b/g, '$1 Esmeralda'],
  [/\b(personagens?|cartas?|itens|item|locais|local|ações|ação|canções|canção) (Ruby)\b/g, '$1 Rubi'],
  [/\b(personagens?|cartas?|itens|item|locais|local|ações|ação|canções|canção) (Sapphire)\b/g, '$1 Safira'],
  [/\b(personagens?|cartas?|itens|item|locais|local|ações|ação|canções|canção) (Steel)\b/g, '$1 Aço'],
]

const KW_NAME = { Shift: 'Shift', Evasive: 'Evasivo', Bodyguard: 'Guarda-costas', Ward: 'Proteção', Rush: 'Ímpeto', Reckless: 'Imprudente', Support: 'Apoio', Vanish: 'Desvanecer', Alert: 'Alerta', Challenger: 'Desafiante', Resist: 'Resistência', Singer: 'Cantor', Boost: 'Impulso', 'Sing Together': 'Cantar Juntos' }
const STARTERS = /\s(?=(Quando|Sempre|Enquanto|Durante|Uma vez|Se|Seus|Suas|Seu|Sua|Este|Esta|Esse|Essa|Cada|Você|Os|As|O|A|Personagens|Compre|Cause|Coloque|Remova|Olhe|Bana|Jogue|Ganhe|No|Ao|Exaura|Escolha|Mova|Prepare|Revele|Devolva|Descarte|Todos|Todas|Oponentes|Pague|Para|Até|Neste|Uma|Um|Outros|Outras|Nenhum|Itens|Locais)\b|\{|\d)/

function ptLine(en) {
  const line = en.trim()
  for (const [re, fn] of KW) {
    const m = line.match(re)
    if (m) return fn(m)
  }
  // palavra-chave sozinha, sem lembrete (ex.: "Shift 3 {I}")
  const bare = line.match(/^(Shift|Evasive|Bodyguard|Ward|Rush|Reckless|Support|Vanish|Alert|Challenger|Resist|Singer|Boost|Sing Together)((?: [+]?\d+)?(?: \{I\})?)$/)
  if (bare) return KW_NAME[bare[1]] + bare[2]
  let pt = tr[line]
  if (!pt) return line
  for (const [re, rep] of FIX) pt = pt.replace(re, rep)
  // nome da habilidade em MAIÚSCULAS
  if (/^[A-Z0-9'’!?,.& -]{3,}\s/.test(line) && /^[A-Z]{2}/.test(line)) {
    const m = pt.slice(1).search(STARTERS)
    if (m > 0) pt = pt.slice(0, m + 1).toUpperCase() + pt.slice(m + 1)
  }
  return pt
}
const ptText = (text) => (text ? text.split('\n').filter((l) => l.trim()).map(ptLine) : [])
const ptFlavor = (f) => (f ? f.split('\n').map((l) => (l.trim() ? tr[l.trim()] ?? l : l)).join('\n') : undefined)

const typeOf = (c) => (c.type.includes('Song') ? 'Song' : c.type[0])
const inksOf = (c) => c.inks ?? (c.ink ? [c.ink] : [])
const ver = (c) => (c.image_uris?.digital?.normal ?? '').split('?')[1] ?? ''

// ---------- Todas as cartas ----------
const SET_ORDER = Object.fromEntries(raw.sets.map((s, i) => [s.code, i]))
const cards = raw.cards
  .filter((c) => c.image_uris?.digital)
  .sort((a, b) => SET_ORDER[a.set.code] - SET_ORDER[b.set.code] || parseInt(a.collector_number) - parseInt(b.collector_number))
  .map((c) => {
    const o = {
      i: c.id,
      n: c.name,
      k: inksOf(c),
      c: c.cost,
      w: c.inkwell ? 1 : 0,
      t: typeOf(c),
      r: c.rarity,
      st: c.set.code,
      no: c.collector_number,
      e: (c.text || '').split('\n').filter((l) => l.trim()).join('\n'),
      p: fixText(ptText(c.text).join('\n')),
      q: ver(c),
    }
    if (c.version) o.v = c.version
    // Nomes de personagens: só nomes oficiais conhecidos (tradução automática de nomes próprios é ruim)
    // Personagens: só nomes oficiais conhecidos. Canções: título fica em inglês (o título
    // oficial brasileiro não dá para adivinhar por tradução automática).
    const auto = typeOf(c) === 'Character' || typeOf(c) === 'Song' ? undefined : fixName(c.name, tr[c.name])
    const np = brNames[c.name] ?? auto
    if (np && np !== c.name) o.np = np
    const vp = c.version && fixName(c.version, tr[c.version])
    if (vp && vp !== c.version) o.vp = vp
    if (c.classifications?.length) o.cl = c.classifications
    if (c.illustrators?.length) o.a = c.illustrators
    if (c.strength != null) o.s = c.strength
    if (c.willpower != null) o.h = c.willpower
    if (c.lore != null) o.l = c.lore
    if (c.move_cost != null) o.m = c.move_cost
    if (c.flavor_text) { o.fe = c.flavor_text; o.fp = ptFlavor(c.flavor_text) }
    return o
  })

// Sobrescreve com traduções revisadas das cartas curadas (mesmo texto = mesma tradução)
const reviewedByText = {}
for (const [key, id] of Object.entries(featuredIds)) {
  const c = raw.cards.find((x) => x.id === id)
  const p = featuredPt[key]
  reviewedByText[`${c.name}|${c.version ?? ''}`] = p
}
for (const o of cards) {
  const p = reviewedByText[`${o.n}|${o.v ?? ''}`]
  if (!p) continue
  if (p.lines.length === o.e.split('\n').filter(Boolean).length) {
    o.p = p.lines.join('\n')
    o.rv = 1
  }
  if (p.name && p.name !== o.n) o.np = p.name
  if (p.version) o.vp = p.version
  if (p.flavor && o.fe) o.fp = p.flavor
}

mkdirSync(new URL('../public/data/', import.meta.url), { recursive: true })
writeFileSync(
  new URL('../public/data/cards.json', import.meta.url),
  JSON.stringify({ sets: raw.sets.map((s) => ({ code: s.code, name: s.name, released: s.released_at })), cards }),
)
console.log('cards.json:', cards.length)

// ---------- Cartas curadas ----------
mkdirSync(new URL('../public/cards/', import.meta.url), { recursive: true })
const featured = {}
for (const [key, id] of Object.entries(featuredIds)) {
  const c = raw.cards.find((x) => x.id === id)
  const p = featuredPt[key]
  const file = `/cards/${key}.avif`
  const dest = new URL('../public' + file, import.meta.url)
  if (!existsSync(dest)) {
    const res = await fetch(c.image_uris.digital.large)
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
  }
  featured[key] = {
    key,
    id,
    name: c.name,
    version: c.version ?? undefined,
    namePt: p.name,
    versionPt: p.version,
    inks: inksOf(c),
    cost: c.cost,
    inkwell: c.inkwell,
    type: typeOf(c),
    classifications: c.classifications ?? [],
    illustrators: c.illustrators?.length ? c.illustrators : undefined,
    strength: c.strength ?? undefined,
    willpower: c.willpower ?? undefined,
    lore: c.lore ?? undefined,
    move: c.move_cost ?? undefined,
    rarity: c.rarity,
    set: c.set.code,
    setName: c.set.name,
    num: c.collector_number,
    en: (c.text || '').split('\n').filter((l) => l.trim()),
    pt: p.lines,
    flavorEn: c.flavor_text ?? undefined,
    flavorPt: p.flavor,
    img: file,
    imgSmall: file,
    landscape: typeOf(c) === 'Location',
    reviewed: true,
  }
  if (featured[key].en.length !== p.lines.length) console.warn('linhas diferentes:', key)
}
writeFileSync(new URL('../src/data/featured.json', import.meta.url), JSON.stringify(featured, null, 1))
console.log('featured:', Object.keys(featured).length)
