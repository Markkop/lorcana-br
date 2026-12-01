import { Fragment, type ReactNode } from 'react'
import { GameIcon } from './Icons'
import { KEYWORDS } from '../data/keywords'

const KW_NAMES = KEYWORDS.flatMap((k) => [k.en, k.pt.replace(/ \(.*\)$/, '')]).sort((a, b) => b.length - a.length)
const KW_TIP: Record<string, string> = {}
for (const k of KEYWORDS) {
  KW_TIP[k.en] = `${k.pt} — ${k.short}`
  KW_TIP[k.pt.replace(/ \(.*\)$/, '')] = `${k.en} — ${k.short}`
}
const kwRegex = new RegExp(`\\b(${KW_NAMES.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'g')

/** Renderiza ícones {S} {W} {L} {I} {E} */
export function Icons({ text, size }: { text: string; size?: string }) {
  const parts = text.split(/(\{[A-Z]+\})/g)
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\{([A-Z]+)\}$/)
        return m ? <GameIcon key={i} k={m[1]} size={size ?? '1.05em'} /> : <Fragment key={i}>{p}</Fragment>
      })}
    </>
  )
}

function withKeywords(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(kwRegex)) {
    const idx = m.index ?? 0
    if (idx > last) out.push(<Icons key={keyPrefix + 't' + idx} text={text.slice(last, idx)} />)
    out.push(
      <span key={keyPrefix + 'k' + idx} className="kw" title={KW_TIP[m[1]]}>
        {m[1]}
      </span>,
    )
    last = idx + m[1].length
  }
  if (last < text.length) out.push(<Icons key={keyPrefix + 'end'} text={text.slice(last)} />)
  return out
}

/** Separa o nome da habilidade (em MAIÚSCULAS) do resto da linha */
export function splitAbility(line: string): [string, string] {
  const tokens = line.split(' ')
  let i = 0
  while (i < tokens.length) {
    const t = tokens[i]
    if (!t || t.startsWith('{') || t.startsWith('(') || t === '—' || t === '-' || t === '–') break
    if (/[a-zà-ÿ]/.test(t)) break
    if (!/[A-ZÀ-Ý]/.test(t) && !/^[0-9!?,.'’&-]+$/.test(t)) break
    i++
  }
  // Precisa de ao menos uma palavra com 2+ letras maiúsculas
  const head = tokens.slice(0, i).join(' ')
  if (i === 0 || !/[A-ZÀ-Ý]{2,}|^[A-ZÀ-Ý]$/.test(head)) return ['', line]
  return [head, tokens.slice(i).join(' ')]
}

/** Uma linha de texto de regras com nome de habilidade, palavras-chave, lembretes e ícones */
export function RulesLine({ line, plain = false }: { line: string; plain?: boolean }) {
  const [ability, rest] = splitAbility(line)
  const segs = rest.split(/(\([^)]*\))/g)
  return (
    <span>
      {ability && <span className="ability-name mr-1">{ability}</span>}
      {segs.map((s, i) =>
        s.startsWith('(') ? (
          <span key={i} className="italic opacity-75">
            <Icons text={s} />
          </span>
        ) : plain ? (
          <Icons key={i} text={s} />
        ) : (
          <Fragment key={i}>{withKeywords(s, String(i))}</Fragment>
        ),
      )}
    </span>
  )
}
