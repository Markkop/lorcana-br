import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { CardImage } from '../components/CardView'
import { DamageDice } from '../components/DamageDice'
import { GameIcon } from '../components/Icons'
import { Icons } from '../components/RichText'
import { fc } from '../lib/cards'
import type { GS } from './engine'
import { HelperText } from './RichHelperText'
import { STEPS } from './script'

type CategoryId = 'fluxo' | 'combate' | 'tipos'
type WidgetKind = 'inkwell' | 'dice' | 'ward' | 'song' | 'item-action' | 'none'

interface MechanicItem {
  id: string
  category: CategoryId
  title: string
  tag: string
  cardKey: string
  summary: string
  matchExample: string
  edgeCase: string
  stepMatch: { chapter: string; includes?: string }
  widget?: WidgetKind
}

const CATEGORIES: { id: CategoryId; label: string; short: string }[] = [
  { id: 'fluxo', label: 'Fluxo e Recursos', short: 'Fluxo' },
  { id: 'combate', label: 'Combate e Proteção', short: 'Combate' },
  { id: 'tipos', label: 'Tipos e Habilidades', short: 'Tipos' },
]

const MECHANICS: MechanicItem[] = [
  {
    id: 'mulligan-tinteiro',
    category: 'fluxo',
    title: 'Mulligan e Tinteiro',
    tag: 'Preparação · Recursos',
    cardKey: 'mcduck-manor',
    summary:
      'No início, você pode devolver cartas da mão inicial ao fundo do deck e comprar novas (1 vez). Depois, ponha 1 carta com anel dourado no tinteiro por turno.',
    matchExample:
      'Você trocou o Hades (custo 7, sem anel) pelo Stitch Rock Star no Mulligan e usou o tinteiro mesmo depois de jogar a Rapunzel no Turno 6.',
    edgeCase:
      'A tinta nova entra pronta e já pode ser gasta no mesmo turno. Cartas sem anel dourado (como Lilo e Fogo de Dragão) nunca viram tinta.',
    stepMatch: { chapter: 'Preparação', includes: 'Mulligan' },
    widget: 'inkwell',
  },
  {
    id: 'secagem-missao',
    category: 'fluxo',
    title: 'Tinta Secando e Missão',
    tag: 'Objetivo · 20 {L}',
    cardKey: 'stitch-newdog',
    summary:
      'Personagens recém-jogados ficam secando até o seu próximo turno. Quando secos, podem exaurir para sair em Missão e somar o valor de {L} no marcador.',
    matchExample:
      'No Turno 1 o Stitch precisou secar; do Turno 2 ao 8 suas missões levaram o placar até exatamente 20 de lore.',
    edgeCase:
      'Quem alcança 20 de lore vence imediatamente, sem precisar esperar o fim do turno.',
    stepMatch: { chapter: 'Turno 1', includes: 'Tinta secando' },
  },
  {
    id: 'fases-turno',
    category: 'fluxo',
    title: 'As 5 Fases do Turno',
    tag: 'Ritmo da partida',
    cardKey: 'mickey-friend',
    summary:
      'Todo turno segue Preparar (desvira tudo e seca personagens), Começo (efeitos de início e Locais), Comprar (+1 carta), Principal (suas ações) e Fim.',
    matchExample:
      'Você pulou a compra no Turno 1 por começar jogando; a partir do Turno 2, cada turno abriu com tinta renovada e carta nova.',
    edgeCase:
      'Na fase Principal você pode intercalar ações em qualquer ordem: jogar, fazer missão, desafiar e pôr carta no tinteiro.',
    stepMatch: { chapter: 'Turno 1', includes: '5 fases' },
  },
  {
    id: 'locais',
    category: 'fluxo',
    title: 'Locais e Lore Automático',
    tag: 'Tipo de carta · Local',
    cardKey: 'pride-lands',
    summary:
      'Locais ficam na mesa, pontuam {L} automaticamente na fase de Começo e recebem personagens pagando o custo de movimento {I}.',
    matchExample:
      'Terras do Reino deu +3 {L} passivos nos Turnos 6, 7 e 8 e concedeu +2 {W} ao Stitch Rock Star, garantindo que ele sobrevivesse a Bisonho e Peguem Suas Espadas.',
    edgeCase:
      'Locais podem ser desafiados a qualquer momento (mesmo sem exaurir), mas nunca causam dano de volta ao desafiante.',
    stepMatch: { chapter: 'Turno 5', includes: 'Terras do Reino' },
  },
  {
    id: 'desafio-dados',
    category: 'combate',
    title: 'Desafios e Dados de Dano',
    tag: 'Combate simultâneo',
    cardKey: 'aurora-regal',
    summary:
      'Um personagem pronto e seco pode exaurir para desafiar um personagem oponente exaurido. Os dois causam dano igual à sua Força {S} ao mesmo tempo.',
    matchExample:
      'Aurora desafiou Capitão Gancho no Turno 3 (ficando com 1 de dano) e no turno seguinte Gaston somou dano até atingir a Vontade {W} dela.',
    edgeCase:
      'O dano permanece sobre a carta entre turnos, marcado com dados físicos de 6 lados, até ser curado ou igualar a Vontade {W}.',
    stepMatch: { chapter: 'Turno 3', includes: 'Desafie o Gancho' },
    widget: 'dice',
  },
  {
    id: 'palavras-combate',
    category: 'combate',
    title: 'Desafiante, Ímpeto e Imprudente',
    tag: 'Palavras-chave de ataque',
    cardKey: 'peter-pan-rush',
    summary:
      'Desafiante +X soma {S} apenas quando ataca. Ímpeto ignora secagem para desafiar no turno em que entra. Imprudente impede Missão e obriga a desafiar.',
    matchExample:
      'Gancho não ganhou +2 {S} ao defender da Aurora; Gaston (Imprudente) precisou atacar; Peter Pan (Ímpeto) desafiou assim que entrou.',
    edgeCase:
      'Ímpeto libera apenas Desafio no turno de entrada, nunca Missão ou Cantar.',
    stepMatch: { chapter: 'Turno 4', includes: 'Peter Pan' },
  },
  {
    id: 'resistencia-guardacostas',
    category: 'combate',
    title: 'Resistência e Guarda-costas',
    tag: 'Defesa na mesa',
    cardKey: 'eeyore',
    summary:
      'Resistência +X reduz em X todo dano que o personagem recebe. Guarda-costas pode entrar exaurido e força desafios inimigos a escolherem ele primeiro.',
    matchExample:
      'No Turno 7, Bisonho (Resistência +1) reduziu os 3 {S} do Stitch Rock Star para apenas 2 de dano; antes, Hércules travou os ataques no Turno 3.',
    edgeCase:
      'Resistência reduz dano de combates e de ações de dano, mas não impede efeitos que dizem "Bana" (como Fogo de Dragão).',
    stepMatch: { chapter: 'Turno 7', includes: 'Desafie o Bisonho' },
  },
  {
    id: 'protecao-area',
    category: 'combate',
    title: 'Proteção (Ward) vs Área',
    tag: 'Regra essencial',
    cardKey: 'aurora-guardian',
    summary:
      'Proteção impede o oponente de escolher o personagem com ações ou habilidades, mas ele ainda pode ser desafiado em combate.',
    matchExample:
      'Aurora deu Proteção aos seus outros personagens no Turno 7, mas Peguem Suas Espadas acertou toda a mesa porque diz "cada" e não "escolhido".',
    edgeCase:
      'Sempre leia se a carta diz "escolhido" (chosen): sem essa palavra, Proteção não bloqueia o efeito.',
    stepMatch: { chapter: 'Turno 7', includes: 'Peguem Suas Espadas' },
    widget: 'ward',
  },
  {
    id: 'cancoes',
    category: 'tipos',
    title: 'Canções e Cantores',
    tag: 'Custo 0 {I} com Cantor',
    cardKey: 'ariel-singer',
    summary:
      'Canções são Ações que podem ser jogadas pagando tinta normalmente ou de graça exaurindo um personagem seco de custo igual ou maior.',
    matchExample:
      'Ariel custa 3, mas com Cantora 5 cantou Livre Estou (custo 5) de graça. Já o oponente pagou 5 {I} em Peguem Suas Espadas porque não tinha cantor pronto.',
    edgeCase:
      'Personagens secando não podem cantar, nem mesmo com Ímpeto.',
    stepMatch: { chapter: 'Turno 4', includes: 'Cante Let It Go' },
    widget: 'song',
  },
  {
    id: 'shift',
    category: 'tipos',
    title: 'Shift (Evolução)',
    tag: 'Desconto + herança',
    cardKey: 'stitch-rockstar',
    summary:
      'Pague o custo de Shift para jogar a carta sobre outro personagem seu de mesmo nome, economizando tinta.',
    matchExample:
      'No Turno 4, Stitch Rock Star entrou por 4 {I} (em vez de 6) sobre o Stitch de custo 1 e já pôde fazer missão (+3 {L}) no mesmo turno.',
    edgeCase:
      'A nova carta herda o estado da base: se estava seca, continua seca; se estava exaurida, com dano ou em um local, mantém tudo.',
    stepMatch: { chapter: 'Turno 4', includes: 'Shift:' },
  },
  {
    id: 'desencadeadas-cura',
    category: 'tipos',
    title: 'Habilidades Desencadeadas',
    tag: 'Quando / Sempre que',
    cardKey: 'rapunzel-healing',
    summary:
      'Disparam automaticamente quando uma condição acontece (como "Quando você jogar este personagem"), sem custo extra de tinta.',
    matchExample:
      'Ao entrar no Turno 6, Rapunzel removeu os 3 de dano acumulados no Stitch Rock Star e comprou 3 cartas novas na hora.',
    edgeCase:
      'Curar remove dados de dano existentes, mas nunca aumenta a Vontade {W} acima do máximo da carta.',
    stepMatch: { chapter: 'Turno 6', includes: 'Habilidade desencadeada' },
  },
  {
    id: 'itens-acoes',
    category: 'tipos',
    title: 'Itens vs Ações',
    tag: 'Permanente vs Instantâneo',
    cardKey: 'dinglehopper',
    summary:
      'Itens permanecem na mesa, não sofrem secagem e têm habilidades ativadas (como {E}). Ações resolvem seu efeito imediatamente e vão para o descarte.',
    matchExample:
      'Garfinho ficou na mesa e curou a Rapunzel sem gastar tinta no Turno 7; Fogo nos Canhões e Fogo de Dragão foram direto ao descarte após resolver.',
    edgeCase:
      'Itens não têm Força nem Vontade, portanto não podem sair em missão nem ser desafiados.',
    stepMatch: { chapter: 'Turno 7', includes: 'Garfinho' },
    widget: 'item-action',
  },
]

function findStepIndex(match: MechanicItem['stepMatch']): number {
  const exact = STEPS.findIndex(
    (st) => st.chapter === match.chapter && (!match.includes || st.say.includes(match.includes)),
  )
  if (exact >= 0) return exact
  const byChapter = STEPS.findIndex((st) => st.chapter === match.chapter)
  return byChapter >= 0 ? byChapter : 0
}

export function VictoryHub({
  s,
  restart,
  jumpTo,
}: {
  s: GS
  restart: () => void
  jumpTo: (stepIdx: number) => void
}) {
  const [cat, setCat] = useState<CategoryId>('combate')
  const [selectedId, setSelectedId] = useState<string>('desafio-dados')
  const [tr, setTr] = useState(false)

  const catItems = useMemo(() => MECHANICS.filter((m) => m.category === cat), [cat])
  const current = useMemo(
    () => MECHANICS.find((m) => m.id === selectedId) ?? catItems[0],
    [selectedId, catItems],
  )
  const sigCard = useMemo(() => fc(current.cardKey), [current.cardKey])

  const selectCategory = (nextCat: CategoryId) => {
    setCat(nextCat)
    const first = MECHANICS.find((m) => m.category === nextCat)
    if (first) setSelectedId(first.id)
  }

  return (
    <motion.div
      data-victory-hub="1"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        initial={{ y: 16, scale: 0.97, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.26, ease: [0.2, 0.7, 0.3, 1] }}
        className="plate flex max-h-[95dvh] w-full max-w-[960px] flex-col overflow-hidden !bg-night"
      >
        {/* Cabeçalho de vitória com placar real da partida */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 bg-night-2/65 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <div className="relative grid h-11 w-11 shrink-0 place-items-center sm:h-12 sm:w-12">
              <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-[0_4px_10px_rgb(0_0_0/.75)]" aria-hidden>
                <path
                  d="M24 3 43 14v20L24 45 5 34V14z"
                  fill="#2b2416"
                  stroke="#e2bc62"
                  strokeWidth="2.2"
                />
                <path
                  d="M24 9 37 16.5v15L24 39 11 31.5v-15z"
                  fill="none"
                  stroke="#ffd95a"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                />
              </svg>
              <span className="relative z-10 font-display text-[1rem] font-extrabold tabular-nums text-gold-2 sm:text-[1.1rem]">
                {s.lore.me}
              </span>
            </div>

            <div>
              <h2 className="font-display text-[1.25rem] font-bold leading-tight text-gold-2 sm:text-[1.55rem]">
                Vitória: {s.lore.me} a {s.lore.opp}
              </h2>
              <p className="mt-0.5 text-[0.78rem] text-fg-2 sm:text-[0.84rem]">
                Você venceu no Turno {s.turn.me}. Explore e teste todas as mecânicas da partida abaixo.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[0.72rem] font-semibold tabular-nums sm:text-[0.76rem]">
            <span className="rounded border border-gilt/60 bg-night px-2 py-0.5 text-gold-2">
              {s.turn.me} turnos reais
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-gilt/60 bg-night px-2 py-0.5 text-fg">
              {s.lore.me} <GameIcon k="L" size={11} className="text-gold" />
            </span>
            <span className="rounded border border-line bg-night px-2 py-0.5 text-fg-2">
              {MECHANICS.length} mecânicas
            </span>
          </div>
        </div>

        {/* Abas de categoria */}
        <div className="flex items-center gap-1.5 border-b border-line/70 bg-night px-4 py-2 sm:gap-2 sm:px-6">
          {CATEGORIES.map((c) => {
            const active = c.id === cat
            const count = MECHANICS.filter((m) => m.category === c.id).length
            return (
              <button
                key={c.id}
                type="button"
                data-victory-tab={c.id}
                onClick={() => selectCategory(c.id)}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[0.76rem] font-semibold transition-colors sm:px-3.5 sm:text-[0.84rem] ${
                  active
                    ? 'border-gold bg-gold/16 text-gold-2'
                    : 'border-line bg-night-2/60 text-fg-3 hover:border-fg-3 hover:text-fg'
                }`}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 rotate-45 ${active ? 'bg-mark' : 'bg-line'}`}
                />
                <span className="sm:hidden">{c.short}</span>
                <span className="hidden sm:inline">{c.label}</span>
                <span className="text-[0.68rem] opacity-70">({count})</span>
              </button>
            )
          })}
        </div>

        {/* Corpo interativo: lista à esquerda + inspetor vivo à direita */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[248px_1fr]">
          {/* Lista de mecânicas da aba atual */}
          <div className="scrollbar-thin flex gap-1.5 overflow-x-auto border-b border-line/60 bg-night-2/35 p-2.5 md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-b-0 md:border-r md:p-3">
            {catItems.map((item) => {
              const active = item.id === current.id
              return (
                <button
                  key={item.id}
                  type="button"
                  data-victory-item={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`flex shrink-0 flex-col items-start rounded-[6px] border px-3 py-2 text-left transition-colors md:w-full ${
                    active
                      ? 'border-gold bg-night text-gold-2 shadow-[0_0_0_1px_rgb(226_188_98/.22)]'
                      : 'border-transparent bg-night-2/50 text-fg-2 hover:border-line hover:bg-night/70 hover:text-fg'
                  }`}
                >
                  <span className="text-[0.82rem] font-bold leading-snug">{item.title}</span>
                  <span className="mt-0.5 text-[0.7rem] text-fg-3">
                    <Icons text={item.tag} />
                  </span>
                </button>
              )
            })}
          </div>

          {/* Inspetor detalhado com carta traduzível + exemplo real + laboratório interativo */}
          <div className="flex flex-col gap-3.5 p-4 sm:p-5 md:overflow-y-auto">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {/* Carta assinatura da mecânica */}
              <div className="mx-auto flex w-[138px] shrink-0 flex-col items-center gap-1.5 sm:mx-0 sm:w-[164px]">
                <div className="w-full rounded-[5%/3.5%] shadow-[0_14px_28px_rgb(0_0_0/.82)] ring-1 ring-gilt/60">
                  <CardImage card={sigCard} translate={tr} onClick={() => setTr((v) => !v)} eager />
                </div>
                <button
                  type="button"
                  onClick={() => setTr((v) => !v)}
                  className="btn-line w-full !py-1 text-[0.72rem]"
                >
                  {tr ? 'Original (EN)' : 'Traduzir carta'}
                </button>
              </div>

              {/* Explicação, exemplo real desta partida e detalhe de regra */}
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[0.7rem] font-bold uppercase tracking-[0.1em] text-gold">
                      <Icons text={current.tag} />
                    </p>
                    <h3 className="font-display text-[1.15rem] font-bold leading-tight text-fg sm:text-[1.3rem]">
                      {current.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    data-victory-jump={current.id}
                    onClick={() => jumpTo(findStepIndex(current.stepMatch))}
                    className="btn-line !px-2.5 !py-1 text-[0.74rem] text-gold-2"
                  >
                    Rever na mesa ({current.stepMatch.chapter})
                  </button>
                </div>

                <p className="text-[0.86rem] leading-relaxed text-fg sm:text-[0.9rem]">
                  <HelperText text={current.summary} />
                </p>

                <div className="rounded-[6px] border border-line bg-night-2/85 px-3 py-2 text-[0.8rem] leading-snug text-fg-2 sm:text-[0.84rem]">
                  <span className="font-bold text-gold-2">Nesta partida: </span>
                  <HelperText text={current.matchExample} />
                </div>

                <div className="rounded-[6px] border border-gilt/65 bg-gold/[0.07] px-3 py-2 text-[0.8rem] leading-snug text-fg sm:text-[0.84rem]">
                  <span className="font-bold text-mark">Detalhe importante: </span>
                  <HelperText text={current.edgeCase} />
                </div>
              </div>
            </div>

            {/* Laboratório interativo específico da mecânica selecionada */}
            {current.widget && current.widget !== 'none' && (
              <MechanicLab kind={current.widget} />
            )}
          </div>
        </div>

        {/* Rodapé de próximos passos */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 bg-night-2/70 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <Link to="/produtos" className="btn !px-4 !py-1.5 text-[0.84rem]">
              Escolher um deck
            </Link>
            <Link to="/regras" className="link text-[0.84rem]">
              Regras completas
            </Link>
            <Link to="/palavras-chave" className="link text-[0.84rem]">
              Palavras-chave
            </Link>
          </div>

          <button
            type="button"
            onClick={restart}
            className="btn-line !px-3.5 !py-1.5 text-[0.82rem] text-fg-2 hover:text-gold-2"
          >
            Jogar de novo
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Laboratórios interativos dentro do inspetor pós-partida              */
/* ------------------------------------------------------------------ */
function MechanicLab({ kind }: { kind: WidgetKind }) {
  if (kind === 'dice') return <DiceSimulatorLab />
  if (kind === 'ward') return <WardTesterLab />
  if (kind === 'song') return <SongCostLab />
  if (kind === 'inkwell') return <InkwellCheckLab />
  if (kind === 'item-action') return <ItemVsActionLab />
  return null
}

/** Simulador físico de dados 3D de dano contra 5 {W} (Bisonho/Rapunzel) */
function DiceSimulatorLab() {
  const [dmg, setDmg] = useState(3)
  const [resistOn, setResistOn] = useState(false)
  const willpowerMax = 5
  const effective = resistOn ? Math.max(0, dmg - 1) : dmg
  const banished = effective >= willpowerMax

  return (
    <div className="rounded-[8px] border border-gilt/60 bg-night-2/90 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold">
            Simulador de dano 3D
          </p>
          <p className="text-[0.78rem] text-fg-2">
            Ajuste o golpe e teste <strong className="text-fg">Resistência +1</strong> contra 5 <GameIcon k="W" size={11} />.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResistOn((v) => !v)}
          aria-pressed={resistOn}
          className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold transition-colors ${
            resistOn
              ? 'border-mark bg-gold/18 text-gold-2'
              : 'border-line bg-night text-fg-3 hover:text-fg'
          }`}
        >
          Resistência +1: {resistOn ? 'Ativa' : 'Desligada'}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDmg((v) => Math.max(1, v - 1))}
            className="btn-line !px-2.5 !py-1 text-sm font-bold"
            aria-label="Diminuir dano"
          >
            -1
          </button>
          <span className="min-w-[82px] text-center text-[0.84rem] font-bold tabular-nums text-fg">
            Golpe: {dmg} <GameIcon k="S" size={12} />
          </span>
          <button
            type="button"
            onClick={() => setDmg((v) => Math.min(10, v + 1))}
            className="btn-line !px-2.5 !py-1 text-sm font-bold"
            aria-label="Aumentar dano"
          >
            +1
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex min-h-[40px] min-w-[44px] items-center justify-center">
            {effective > 0 ? (
              <DamageDice value={effective} size="md" animateRoll />
            ) : (
              <span className="rounded border border-line bg-night px-2 py-1 text-[0.74rem] text-fg-3">
                0 dano
              </span>
            )}
          </div>
          <div className="text-[0.8rem] tabular-nums">
            <p className="font-bold text-fg">
              Dano final: <span className={banished ? 'text-danger' : 'text-gold-2'}>{effective}</span> / {willpowerMax}{' '}
              <GameIcon k="W" size={11} />
            </p>
            <p className={`text-[0.74rem] font-semibold ${banished ? 'text-danger' : 'text-fg-2'}`}>
              {banished
                ? 'Banido! Vai para o descarte.'
                : `Sobrevive (falta ${willpowerMax - effective} de dano).`}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Comparador interativo: Proteção (Ward) contra alvo único vs dano em área */
function WardTesterLab() {
  const [spell, setSpell] = useState<'single' | 'aoe' | 'challenge'>('single')

  const cases = {
    single: {
      title: 'Fogo de Dragão ("Bana um personagem escolhido")',
      blocked: true,
      result: 'Bloqueado pela Proteção!',
      why: 'O texto usa a palavra "escolhido". Enquanto Aurora estiver na mesa, o oponente não pode mirar nos seus outros personagens.',
    },
    aoe: {
      title: 'Peguem Suas Espadas ("Cause 2 de dano a cada personagem oponente")',
      blocked: false,
      result: 'Atravessa a Proteção!',
      why: 'Como afeta "cada" personagem sem escolher um alvo específico, o dano entra normalmente em todos.',
    },
    challenge: {
      title: 'Desafio em combate (personagem exaurido)',
      blocked: false,
      result: 'Permitido normalmente!',
      why: 'Proteção nunca protege contra desafios em combate; se o personagem estiver exaurido, pode ser atacado.',
    },
  }[spell]

  return (
    <div className="rounded-[8px] border border-gilt/60 bg-night-2/90 p-3 sm:p-4">
      <p className="text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold">
        Teste ao vivo: o que Proteção (Ward) bloqueia?
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(
          [
            ['single', 'Fogo de Dragão (alvo)'],
            ['aoe', 'Peguem Suas Espadas (área)'],
            ['challenge', 'Desafiar em combate'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSpell(k)}
            className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold transition-colors ${
              spell === k
                ? 'border-gold bg-gold/18 text-gold-2'
                : 'border-line bg-night text-fg-3 hover:text-fg'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-2.5 rounded border border-line bg-night/90 px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[0.78rem] font-semibold text-fg">
            <HelperText text={cases.title} />
          </span>
          <span
            className={`rounded border px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-[0.06em] ${
              cases.blocked
                ? 'border-mark bg-gold/15 text-gold-2'
                : 'border-danger/70 bg-danger/15 text-danger'
            }`}
          >
            {cases.result}
          </span>
        </div>
        <p className="mt-1 text-[0.78rem] text-fg-2">
          <HelperText text={cases.why} />
        </p>
      </div>
    </div>
  )
}

/** Comparador interativo: Pagar Canção com tinta vs Cantar com personagem */
function SongCostLab() {
  const [mode, setMode] = useState<'sing' | 'pay'>('sing')
  return (
    <div className="rounded-[8px] border border-gilt/60 bg-night-2/90 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold">
          Duas formas de jogar uma Canção de custo 5
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode('sing')}
            className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold ${
              mode === 'sing' ? 'border-gold bg-gold/18 text-gold-2' : 'border-line bg-night text-fg-3'
            }`}
          >
            Cantar (0 <GameIcon k="I" size={11} />)
          </button>
          <button
            type="button"
            onClick={() => setMode('pay')}
            className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold ${
              mode === 'pay' ? 'border-gold bg-gold/18 text-gold-2' : 'border-line bg-night text-fg-3'
            }`}
          >
            Pagar tinta (5 <GameIcon k="I" size={11} />)
          </button>
        </div>
      </div>
      <p className="mt-2 text-[0.8rem] text-fg-2">
        {mode === 'sing' ? (
          <HelperText text="Exaure a Ariel (Cantora 5) e economiza toda a tinta do turno para jogar outro personagem ou usar Shift." />
        ) : (
          <HelperText text="Vira 5 cartas do tinteiro e mantém seus personagens livres para sair em Missão ou Desafiar (como o oponente fez no Turno 7)." />
        )}
      </p>
    </div>
  )
}

/** Verificador rápido: qual carta pode ir para o tinteiro? */
function InkwellCheckLab() {
  const [pick, setPick] = useState<'mcduck-manor' | 'lilo-wish' | 'hades-schemer'>('mcduck-manor')
  const chosen = fc(pick)
  return (
    <div className="rounded-[8px] border border-gilt/60 bg-night-2/90 p-3 sm:p-4">
      <p className="text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold">
        Pode virar tinta? Compare o anel dourado no custo
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(
          [
            ['mcduck-manor', 'Mansão McPato'],
            ['lilo-wish', 'Lilo'],
            ['hades-schemer', 'Hades'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setPick(k)}
            className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold ${
              pick === k ? 'border-gold bg-gold/18 text-gold-2' : 'border-line bg-night text-fg-3'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[0.8rem] text-fg-2">
        <strong className={chosen.inkwell ? 'text-gold-2' : 'text-danger'}>
          {chosen.inkwell ? 'Sim, tintável: ' : 'Não tintável: '}
        </strong>
        <HelperText
          text={
            chosen.inkwell
              ? 'tem o anel dourado ao redor do custo e entra pronta no tinteiro.'
              : 'não tem anel dourado no custo; só pode ser jogada na mesa ou trocada no Mulligan.'
          }
        />
      </p>
    </div>
  )
}

/** Comparador rápido: Item permanente vs Ação instantânea */
function ItemVsActionLab() {
  const [tab, setTab] = useState<'item' | 'action'>('item')
  return (
    <div className="rounded-[8px] border border-gilt/60 bg-night-2/90 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.09em] text-gold">
          Diferença na mesa
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('item')}
            className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold ${
              tab === 'item' ? 'border-gold bg-gold/18 text-gold-2' : 'border-line bg-night text-fg-3'
            }`}
          >
            Item (Garfinho)
          </button>
          <button
            type="button"
            onClick={() => setTab('action')}
            className={`rounded border px-2.5 py-1 text-[0.74rem] font-semibold ${
              tab === 'action' ? 'border-gold bg-gold/18 text-gold-2' : 'border-line bg-night text-fg-3'
            }`}
          >
            Ação (Fogo de Dragão)
          </button>
        </div>
      </div>
      <p className="mt-2 text-[0.8rem] text-fg-2">
        {tab === 'item' ? (
          <HelperText text="Fica na mesa, não seca e desvira na fase Preparar: você pode exaurir {E} todo turno para repetir o efeito." />
        ) : (
          <HelperText text="Resolve uma única vez e vai imediatamente para o descarte. Efeitos de banir direto ignoram Vontade {W} e Resistência." />
        )}
      </p>
    </div>
  )
}
