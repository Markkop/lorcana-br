import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Icons } from '../components/RichText'
import { KEYWORDS } from '../data/keywords'

type G = { en: string; pt: string; d: string; cat: string; alias?: string }

const BASE: G[] = [
  { en: 'Lore', pt: 'Lore', d: 'Os pontos de vitória. 20 vence. Símbolo {L}.', cat: 'Jogo', alias: 'pontos sabedoria conhecimento' },
  { en: 'Ink', pt: 'Tinta', d: 'O recurso para pagar cartas. Símbolo {I}.', cat: 'Jogo' },
  { en: 'Inkwell', pt: 'Tinteiro', d: 'Onde ficam suas tintas, viradas para baixo.', cat: 'Jogo' },
  { en: 'Inkable', pt: 'Tintável', d: 'Carta com o anel dourado no custo: pode ir para o tinteiro.', cat: 'Jogo' },
  { en: 'Illumineer', pt: 'Iluminador', d: 'Você, o jogador.', cat: 'Jogo' },
  { en: 'Glimmer', pt: 'Glimmer', d: 'Os personagens trazidos à vida pela tinta.', cat: 'Jogo' },
  { en: 'Strength', pt: 'Força', d: 'Dano causado em desafios. Símbolo {S}.', cat: 'Atributos' },
  { en: 'Willpower', pt: 'Força de vontade', d: 'Quanto dano o personagem aguenta. Símbolo {W}.', cat: 'Atributos' },
  { en: 'Cost', pt: 'Custo', d: 'Tinta necessária para jogar a carta.', cat: 'Atributos' },
  { en: 'Move cost', pt: 'Custo de movimento', d: 'Tinta para mover um personagem para um local.', cat: 'Atributos' },
  { en: 'Exert', pt: 'Exaurir', d: 'Virar a carta de lado. Símbolo {E}.', cat: 'Ações', alias: 'exausto exaustar cansar tap virar de lado' },
  { en: 'Exerted', pt: 'Exaurido', d: 'De lado. Já agiu e pode ser desafiado.', cat: 'Estados', alias: 'exausto cansado tapped virado de lado' },
  { en: 'Ready', pt: 'Preparar / Pronto', d: 'Desvirar a carta; ou a carta em pé.', cat: 'Estados' },
  { en: 'Dry / Drying', pt: 'Seco / Secando', d: 'Personagem que entrou neste turno está “secando” e não pode agir.', cat: 'Estados' },
  { en: 'Damaged', pt: 'Com dano', d: 'Personagem ou local com contadores de dano.', cat: 'Estados' },
  { en: 'Quest', pt: 'Sair em missão', d: 'Exaurir um personagem para ganhar o lore dele.', cat: 'Ações', alias: 'questar missao atacar' },
  { en: 'Challenge', pt: 'Desafiar', d: 'Atacar um personagem exaurido ou um local.', cat: 'Ações' },
  { en: 'Sing', pt: 'Cantar', d: 'Exaurir um personagem para jogar uma canção de graça.', cat: 'Ações' },
  { en: 'Move', pt: 'Mover', d: 'Levar um personagem para um local.', cat: 'Ações' },
  { en: 'Banish', pt: 'Banir', d: 'Tirar de jogo e mandar para o descarte.', cat: 'Ações' },
  { en: 'Draw', pt: 'Comprar', d: 'Pegar a carta do topo do deck.', cat: 'Ações' },
  { en: 'Discard', pt: 'Descartar / Descarte', d: 'Mandar para a pilha de descarte; a própria pilha.', cat: 'Zonas' },
  { en: 'Deck', pt: 'Deck / Baralho', d: 'Sua pilha de compra.', cat: 'Zonas' },
  { en: 'Hand', pt: 'Mão', d: 'Suas cartas ocultas.', cat: 'Zonas' },
  { en: 'In play', pt: 'Em jogo', d: 'Na mesa: personagens, itens e locais.', cat: 'Zonas' },
  { en: 'Deal damage', pt: 'Causar dano', d: 'Colocar contadores de dano.', cat: 'Ações' },
  { en: 'Remove damage', pt: 'Remover dano', d: 'Tirar contadores de dano (curar).', cat: 'Ações' },
  { en: 'Return to hand', pt: 'Devolver à mão', d: 'A carta volta para a mão do dono.', cat: 'Ações' },
  { en: 'Reveal', pt: 'Revelar', d: 'Mostrar a carta a todos.', cat: 'Ações' },
  { en: 'Look at', pt: 'Olhar', d: 'Ver a carta em segredo.', cat: 'Ações' },
  { en: 'Chosen', pt: 'Escolhido', d: 'Você escolhe o alvo (Proteção impede).', cat: 'Texto' },
  { en: 'Opposing', pt: 'Oponente / do oponente', d: 'Cartas controladas pelo adversário.', cat: 'Texto' },
  { en: 'Gain', pt: 'Ganhar', d: 'Receber lore ou uma habilidade.', cat: 'Texto' },
  { en: 'Gets +X', pt: 'Recebe +X', d: 'Bônus temporário ou contínuo em um atributo.', cat: 'Texto' },
  { en: 'This turn', pt: 'Neste turno', d: 'O efeito acaba no fim do turno.', cat: 'Texto' },
  { en: 'When you play', pt: 'Quando você jogar', d: 'Dispara ao entrar em jogo.', cat: 'Texto' },
  { en: 'Whenever', pt: 'Sempre que', d: 'Dispara toda vez que a condição acontece.', cat: 'Texto' },
  { en: 'While', pt: 'Enquanto', d: 'Vale durante a condição.', cat: 'Texto' },
  { en: 'Up to', pt: 'Até', d: 'Você escolhe quanto, de 0 até o número.', cat: 'Texto' },
  { en: 'May', pt: 'Pode', d: 'Opcional.', cat: 'Texto' },
  { en: 'Character', pt: 'Personagem', d: 'Tipo de carta principal.', cat: 'Tipos' },
  { en: 'Action', pt: 'Ação', d: 'Efeito único, depois descarte.', cat: 'Tipos' },
  { en: 'Song', pt: 'Canção', d: 'Ação que pode ser cantada.', cat: 'Tipos' },
  { en: 'Item', pt: 'Item', d: 'Fica em jogo.', cat: 'Tipos' },
  { en: 'Location', pt: 'Local', d: 'Fica em jogo, dá lore e recebe personagens.', cat: 'Tipos' },
  { en: 'Storyborn / Dreamborn / Floodborn', pt: 'Nascido da História / do Sonho / da Enchente', d: 'Classificações de origem do personagem.', cat: 'Tipos' },
  { en: 'Ink drop', pt: 'Gota de tinta', d: 'Marcador que pode ser removido para pagar 1 {I}.', cat: 'Jogo' },
  { en: 'Mulligan', pt: 'Mulligan', d: 'Trocar cartas da mão inicial.', cat: 'Jogo' },
  { en: 'Ramp', pt: 'Rampar', d: 'Gíria: ganhar tinta extra mais rápido.', cat: 'Gíria' },
  { en: 'Vanilla', pt: 'Baunilha', d: 'Gíria: personagem sem habilidades.', cat: 'Gíria' },
  { en: 'Board', pt: 'Mesa / Board', d: 'Gíria: tudo que está em jogo.', cat: 'Gíria' },
]

const ALL: G[] = [...BASE, ...KEYWORDS.map((k) => ({ en: k.en, pt: k.pt, d: k.short, cat: 'Palavra-chave' }))].sort((a, b) => a.en.localeCompare(b.en))
const CATS = ['Todas', ...new Set(ALL.map((g) => g.cat))]
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Glossary() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todas')
  const [quiz, setQuiz] = useState(false)
  const [shown, setShown] = useState<Set<string>>(new Set())
  useEffect(() => {
    document.title = 'Glossário · Lorcana BR · Fansite não oficial'
  }, [])
  const list = useMemo(() => ALL.filter((g) => (cat === 'Todas' || g.cat === cat) && norm(g.en + ' ' + g.pt + ' ' + g.d + ' ' + (g.alias ?? '')).includes(norm(q))), [q, cat])
  const letters = useMemo(() => {
    const m = new Map<string, G[]>()
    for (const g of list) {
      const L = g.en[0].toUpperCase()
      m.set(L, [...(m.get(L) ?? []), g])
    }
    return [...m.entries()]
  }, [list])

  return (
    <div>
      <PageHeader title="Glossário" sub="Os termos em inglês que aparecem nas cartas e nas mesas, com a tradução e o que significam." />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-56 sm:max-w-sm">
            <label htmlFor="g-q" className="label">
              Buscar termo
            </label>
            <input id="g-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="exert, missão, banish…" className="field mt-1" />
          </div>
          <div>
            <label htmlFor="g-cat" className="label">
              Categoria
            </label>
            <select id="g-cat" value={cat} onChange={(e) => setCat(e.target.value)} className="field mt-1 w-auto">
              {CATS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => {
              setQuiz(!quiz)
              setShown(new Set())
            }}
            aria-pressed={quiz}
            className={quiz ? 'btn' : 'btn-line'}
          >
            {quiz ? 'Mostrar traduções' : 'Esconder traduções para treinar'}
          </button>
        </div>
        {quiz && <p className="mt-3 text-fg-2">Tente lembrar a tradução e toque no termo para conferir.</p>}

        {list.length === 0 && <p className="mt-10 text-fg-2">Nenhum termo com essa busca.</p>}

        <div className="mt-8">
          {letters.map(([L, items]) => (
            <section key={L} className="grid border-t border-gilt pt-2 sm:grid-cols-[4rem_minmax(0,1fr)]">
              <h2 className="text-3xl font-bold leading-none text-fg-3">{L}</h2>
              <dl>
                {items.map((g) => {
                  const hide = quiz && !shown.has(g.en)
                  return (
                    <div
                      key={g.en}
                      onClick={() => quiz && setShown((s) => new Set(s).add(g.en))}
                      className={`grid gap-x-6 gap-y-0.5 border-b border-line py-3 last:border-0 md:grid-cols-[10rem_10rem_minmax(0,1fr)] lg:grid-cols-[14rem_14rem_minmax(0,1fr)] ${quiz ? 'cursor-pointer' : ''}`}
                    >
                      <dt className="font-semibold">{g.en}</dt>
                      <dd className={hide || g.pt === g.en ? 'text-fg-3' : ''}>
                        {hide ? 'toque para ver' : g.pt === g.en ? 'mesmo termo' : g.pt}
                      </dd>
                      <dd className="text-[0.95rem] text-fg-2">
                        {!hide && <Icons text={g.d} />}
                        <span className="ml-2 inline-block text-fg-3">{g.cat}</span>
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
