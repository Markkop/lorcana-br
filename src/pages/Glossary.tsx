import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PageHeader } from '../components/Layout'
import { Icons } from '../components/RichText'
import { KEYWORDS } from '../data/keywords'

type G = { en: string; pt: string; d: string; cat: string }

const BASE: G[] = [
  { en: 'Lore', pt: 'Lore', d: 'Os pontos de vitória. 20 vence. Símbolo {L}.', cat: 'Jogo' },
  { en: 'Ink', pt: 'Tinta', d: 'O recurso para pagar cartas. Símbolo {I}.', cat: 'Jogo' },
  { en: 'Inkwell', pt: 'Tinteiro', d: 'Onde ficam suas tintas, viradas para baixo.', cat: 'Jogo' },
  { en: 'Inkable', pt: 'Tintável', d: 'Carta com o anel dourado no custo: pode ir para o tinteiro.', cat: 'Jogo' },
  { en: 'Illumineer', pt: 'Iluminador', d: 'Você, o jogador.', cat: 'Jogo' },
  { en: 'Glimmer', pt: 'Glimmer', d: 'Os personagens trazidos à vida pela tinta.', cat: 'Jogo' },
  { en: 'Strength', pt: 'Força', d: 'Dano causado em desafios. Símbolo {S}.', cat: 'Atributos' },
  { en: 'Willpower', pt: 'Força de vontade', d: 'Quanto dano o personagem aguenta. Símbolo {W}.', cat: 'Atributos' },
  { en: 'Cost', pt: 'Custo', d: 'Tinta necessária para jogar a carta.', cat: 'Atributos' },
  { en: 'Move cost', pt: 'Custo de movimento', d: 'Tinta para mover um personagem para um local.', cat: 'Atributos' },
  { en: 'Exert', pt: 'Exaurir', d: 'Virar a carta de lado. Símbolo {E}.', cat: 'Ações' },
  { en: 'Exerted', pt: 'Exaurido', d: 'De lado. Já agiu e pode ser desafiado.', cat: 'Estados' },
  { en: 'Ready', pt: 'Preparar / Pronto', d: 'Desvirar a carta; ou a carta em pé.', cat: 'Estados' },
  { en: 'Dry / Drying', pt: 'Seco / Secando', d: 'Personagem que entrou neste turno está “secando” e não pode agir.', cat: 'Estados' },
  { en: 'Damaged', pt: 'Com dano', d: 'Personagem ou local com contadores de dano.', cat: 'Estados' },
  { en: 'Quest', pt: 'Sair em missão', d: 'Exaurir um personagem para ganhar o lore dele.', cat: 'Ações' },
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
const CATS = ['Todos', ...new Set(ALL.map((g) => g.cat))]

export default function Glossary() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todos')
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    document.title = 'Glossário · Lorcana BR'
  }, [])
  const list = useMemo(
    () => ALL.filter((g) => (cat === 'Todos' || g.cat === cat) && (g.en + g.pt + g.d).toLowerCase().includes(q.toLowerCase())),
    [q, cat],
  )

  return (
    <div>
      <PageHeader kicker="Inglês → Português" title="Glossário" sub="Os termos que aparecem nas cartas e nas mesas, traduzidos." />
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar termo…"
            className="w-full rounded-full border border-white/15 bg-night-900/70 px-4 py-2.5 outline-none focus:border-gold-300/60 sm:w-72"
          />
          <button onClick={() => setFlash(!flash)} className={`rounded-full border px-4 py-2.5 text-sm font-bold transition ${flash ? 'border-gold-300 bg-gold-300 text-night-950' : 'border-gold-300/40 text-gold-100'}`}>
            🧠 Modo flashcard
          </button>
        </div>
        <div className="scrollbar-thin mt-3 flex gap-2 overflow-x-auto pb-1">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${cat === c ? 'border-gold-300 bg-gold-300/20 text-gold-100' : 'border-white/10 text-white/60'}`}
            >
              {c}
            </button>
          ))}
        </div>
        {flash && <p className="mt-4 text-sm text-white/60">Tente lembrar a tradução e toque para conferir.</p>}
        <motion.div layout className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {list.map((g) => (
              <Term key={g.en} g={g} flash={flash} />
            ))}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && <p className="mt-10 text-center text-white/50">Nada encontrado.</p>}
      </div>
    </div>
  )
}

function Term({ g, flash }: { g: G; flash: boolean }) {
  const [open, setOpen] = useState(false)
  const hidden = flash && !open
  return (
    <motion.button
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setOpen(!open)}
      className="panel flex flex-col items-start p-4 text-left transition hover:border-gold-300/50"
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span className="font-display text-lg font-bold text-white">{g.en}</span>
        <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/40">{g.cat}</span>
      </div>
      <AnimatePresence mode="wait">
        {hidden ? (
          <motion.span key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-1 text-gold-300/60">
            ••• toque para revelar
          </motion.span>
        ) : (
          <motion.div key="s" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            <span className="mt-0.5 block text-lg font-bold text-gold-200">{g.pt}</span>
            <span className="text-sm text-white/65">
              <Icons text={g.d} />
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
