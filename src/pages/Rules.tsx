import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { PageHeader } from '../components/Layout'
import { fc } from '../lib/cards'
import { HoloCard } from '../components/CardView'
import { GameIcon } from '../components/Icons'
import { Icons } from '../components/RichText'
import { CardBack } from '../lesson/kit'

const TOC = [
  ['visao', 'Visão geral'],
  ['deck', 'Montagem do deck'],
  ['preparacao', 'Preparação'],
  ['mesa', 'A mesa'],
  ['turno', 'O turno'],
  ['acoes', 'Ações do turno'],
  ['estados', 'Estados e dano'],
  ['desafios', 'Desafios'],
  ['tipos', 'Tipos de carta'],
  ['habilidades', 'Habilidades'],
  ['classificacoes', 'Classificações'],
  ['raridades', 'Raridades'],
  ['ouro', 'Regras de ouro'],
  ['formatos', 'Formatos'],
] as const

export default function Rules() {
  const [active, setActive] = useState<string>('visao')
  useEffect(() => {
    document.title = 'Regras · Lorcana BR'
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-30% 0px -60% 0px' },
    )
    TOC.forEach(([id]) => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  return (
    <div>
      <PageHeader kicker="Referência" title="Regras completas" sub="Tudo o que você precisa para jogar, em blocos curtos e visuais." />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 lg:grid-cols-[220px_1fr]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <nav className="scrollbar-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
            {TOC.map(([id, t], i) => (
              <a
                key={id}
                href={`#${id}`}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold transition lg:rounded-lg ${
                  active === id ? 'bg-gold-300/15 text-gold-100 ring-1 ring-gold-300/40' : 'text-white/55 hover:text-white'
                }`}
              >
                <span className="mr-1.5 text-gold-300/60">{String(i + 1).padStart(2, '0')}</span>
                {t}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-16">
          <Sec id="visao" n={1} title="Visão geral">
            <div className="grid gap-4 sm:grid-cols-3">
              <Big icon={<GameIcon k="L" size="2.2em" />} t="Vença com 20 de lore" d="Seja o primeiro a alcançar 20." />
              <Big icon={<span className="text-4xl">📭</span>} t="Deck vazio = derrota" d="Se precisar comprar e não houver cartas, você perde." />
              <Big icon={<span className="text-4xl">🤝</span>} t="2+ jogadores" d="Turnos alternados, sempre um jogador por vez." />
            </div>
          </Sec>

          <Sec id="deck" n={2} title="Montagem do deck">
            <div className="grid gap-4 sm:grid-cols-3">
              <Big icon={<span className="font-display text-4xl font-bold text-gold-100">60+</span>} t="Mínimo de 60 cartas" d="Sem máximo, mas 60 é o padrão." />
              <Big icon={<span className="font-display text-4xl font-bold text-gold-100">×4</span>} t="Até 4 cópias" d="Contadas pelo nome completo (nome + versão)." />
              <Big icon={<InkDots />} t="Até 2 tintas" d="Cartas de duas cores só entram se as duas forem do seu deck." />
            </div>
            <Note>
              Algumas cartas dizem “você pode ter qualquer número de cópias” ou mudam esses limites — <b>o texto da carta sempre vence a regra.</b>
            </Note>
          </Sec>

          <Sec id="preparacao" n={3} title="Preparação">
            <Steps
              items={[
                ['🔀', 'Embaralhe', 'Cada jogador embaralha o próprio deck.'],
                ['🎲', 'Sorteie', 'Quem vencer escolhe quem começa.'],
                ['✋', 'Compre 7', 'Todos compram 7 cartas.'],
                ['♻️', 'Mulligan', 'Coloque quantas quiser no fundo do deck, compre a mesma quantidade e embaralhe. Uma vez só.'],
                ['⏭', 'Primeiro turno', 'Quem começa não compra carta no primeiro turno.'],
              ]}
            />
          </Sec>

          <Sec id="mesa" n={4} title="A mesa">
            <PlayMat />
          </Sec>

          <Sec id="turno" n={5} title="O turno">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_1.6fr_1fr]">
              {[
                ['Início', 'Preparar', 'Desvire todas as suas cartas exauridas.'],
                ['Início', 'Começo', 'Resolva efeitos “no início do seu turno”. Ganhe o lore {L} dos seus locais.'],
                ['Início', 'Comprar', 'Compre 1 carta.'],
                ['Principal', 'Fase principal', 'Faça as ações quantas vezes quiser e puder, em qualquer ordem.'],
                ['Fim', 'Fim do turno', 'Resolva efeitos “no fim do turno” e passe a vez.'],
              ].map(([g, t, d], i) => (
                <motion.div
                  key={t}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className={`panel relative p-4 ${g === 'Principal' ? 'border-gold-300/60 bg-[linear-gradient(160deg,rgba(216,172,71,.2),rgba(14,21,48,.9))]' : ''}`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gold-300/70">{g}</span>
                  <h4 className="font-display text-lg font-bold">{t}</h4>
                  <p className="mt-1 text-sm text-white/70">
                    <Icons text={d} />
                  </p>
                </motion.div>
              ))}
            </div>
          </Sec>

          <Sec id="acoes" n={6} title="Ações da fase principal">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['◈', 'Colocar tinta', '1 vez por turno: revele uma carta tintável da mão e coloque-a no tinteiro, virada para baixo e pronta.'],
                ['🃏', 'Jogar uma carta', 'Exaura tintas iguais ao custo. Personagens, itens e locais ficam em jogo; ações vão para o descarte.'],
                ['{L}', 'Sair em missão', 'Exaura um personagem seco e ganhe o lore dele.'],
                ['{S}', 'Desafiar', 'Exaura um personagem seco e escolha um personagem exaurido ou um local do oponente.'],
                ['🎤', 'Cantar', 'Exaura um personagem seco de custo ≥ ao da canção para jogá-la de graça.'],
                ['🏰', 'Mover para um local', 'Pague o custo de movimento do local. Pode ser feito com personagem recém-jogado.'],
                ['{E}', 'Usar habilidades', 'Pague o custo da habilidade (ex.: {E}, tinta). Habilidades com {E} em personagens exigem que estejam secos.'],
              ].map(([e, t, d]) => (
                <div key={t} className="flex gap-4 rounded-2xl border border-white/10 bg-night-900/50 p-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-300/10 text-2xl">
                    <Icons text={e} size="1em" />
                  </span>
                  <div>
                    <h4 className="font-bold text-gold-100">{t}</h4>
                    <p className="text-sm text-white/70">
                      <Icons text={d} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Sec>

          <Sec id="estados" n={7} title="Estados e dano">
            <div className="grid gap-6 sm:grid-cols-3">
              <State card="mickey-friend" t="Pronto" d="Em pé. Pode agir." />
              <State card="mickey-friend" exerted t="Exaurido" d="De lado. Já agiu — e pode ser desafiado." />
              <State card="mickey-friend" drying t="Secando" d="Entrou neste turno. Não sai em missão, não desafia, não canta." />
            </div>
            <Note>
              O <b>dano</b> é marcado com contadores e <b>permanece</b> entre turnos. Quando o dano total for igual ou maior que a vontade {'{W}'}, o personagem é{' '}
              <b>banido</b> (vai para o descarte).
            </Note>
          </Sec>

          <Sec id="desafios" n={8} title="Desafios">
            <div className="grid items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
              <ChallengeCard k="pumbaa" note="atacante · fica exaurido" />
              <div className="text-center">
                <div className="font-display text-5xl text-gold-200">⚔</div>
                <p className="mt-2 text-sm text-white/70">dano simultâneo</p>
              </div>
              <ChallengeCard k="iago" exerted note="alvo · precisa estar exaurido" />
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Rule t="Pumba causa 3" d="Iago (vontade 4) fica com 3 de dano e sobrevive." />
              <Rule t="Iago causa 1" d="Pumba (vontade 5) fica com 1 de dano." />
              <Rule t="Guarda-costas" d="Se o oponente tiver um Guarda-costas exaurido, você precisa desafiá-lo primeiro." />
              <Rule t="Evasivo" d="Só pode ser desafiado por quem também tem Evasivo (ou Alerta)." />
              <Rule t="Locais" d="Podem ser desafiados mesmo prontos e não causam dano de volta." />
              <Rule t="Desafiante / Resistência" d="Desafiante soma força ao atacar; Resistência reduz todo dano recebido." />
            </div>
          </Sec>

          <Sec id="tipos" n={9} title="Tipos de carta">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {[
                ['simba-heir', 'Personagem', 'Missão, desafios, canto. Tem força, vontade e lore.'],
                ['dragon-fire', 'Ação', 'Efeito imediato, depois vai para o descarte.'],
                ['let-it-go', 'Canção', 'Ação que pode ser cantada de graça.'],
                ['magic-mirror', 'Item', 'Fica em jogo. Não pode ser desafiado.'],
                ['mcduck-manor', 'Local', 'Fica em jogo, dá lore e recebe personagens.'],
              ].map(([k, t, d]) => (
                <div key={k} className="flex flex-col gap-2">
                  <div className="grid aspect-[674/940] place-items-center">
                    <HoloCard card={fc(k)} className={fc(k).landscape ? 'w-full' : 'h-full'} />
                  </div>
                  <h4 className="font-display text-lg font-bold text-gold-100">{t}</h4>
                  <p className="text-sm text-white/65">{d}</p>
                </div>
              ))}
            </div>
          </Sec>

          <Sec id="habilidades" n={10} title="Habilidades">
            <div className="grid gap-4 md:grid-cols-2">
              <AbilityType k="hercules" t="Palavra-chave" d="Uma palavra resume a regra. Ex.: Guarda-costas." link />
              <AbilityType k="maleficent-dragon" t="Desencadeada" d="Começa com “Quando…” ou “Sempre que…”. Acontece sozinha quando a condição ocorre." />
              <AbilityType k="dinglehopper" t="Ativada" d="Tem um custo antes do travessão: “{E} — efeito”. Você escolhe quando usar." />
              <AbilityType k="mother-gothel" t="Estática" d="Vale enquanto a carta estiver em jogo. Ex.: “Enquanto este personagem estiver exaurido…”." />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-sapphire/40 bg-sapphire/10 p-4">
              <span className="text-3xl">💧</span>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-sky-100">Gotas de tinta (ink drops) · Hyperia City</h4>
                <p className="text-sm text-white/75">
                  <Icons text="Alguns efeitos dizem “ganhe 1 gota de tinta”. É um marcador: você pode removê-lo para pagar 1 {I}. Algumas cartas ficam mais fortes se você tiver (ou tiver usado) uma gota." />
                </p>
              </div>
            </div>
            <Note>
              <b>“Pode”</b> = opcional. <b>“Escolhido”</b> = você escolhe um alvo (Proteção impede). Efeitos que dizem <b>“todos”/“cada”</b> não escolhem.
            </Note>
          </Sec>

          <Sec id="classificacoes" n={11} title="Classificações">
            <div className="grid gap-4 sm:grid-cols-3">
              <Big icon={<span className="text-4xl">📖</span>} t="Storyborn" d="Nascido da História: o personagem como no filme." />
              <Big icon={<span className="text-4xl">💭</span>} t="Dreamborn" d="Nascido do Sonho: uma versão reimaginada." />
              <Big icon={<span className="text-4xl">🌊</span>} t="Floodborn" d="Nascido da Enchente: versões com Shift." />
            </div>
            <p className="mt-4 text-white/70">
              Depois vêm tipos como <span className="chip">Herói</span> <span className="chip">Vilão</span> <span className="chip">Aliado</span>{' '}
              <span className="chip">Princesa</span> <span className="chip">Feiticeiro</span> — que outras cartas podem citar.
            </p>
          </Sec>

          <Sec id="raridades" n={12} title="Raridades">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Comum', '#e9e6f5', '●'],
                ['Incomum', '#b8c4d6', '◆'],
                ['Rara', '#cd8a4a', '▲'],
                ['Super Rara', '#e8c468', '★'],
                ['Lendária', '#f3d98b', '♛'],
                ['Épica', '#ff8ad8', '✦'],
                ['Encantada', 'linear-gradient(90deg,#f4b223,#9a4fa8,#0a8fd0,#2a9d4a)', '⬢'],
                ['Icônica', 'linear-gradient(90deg,#fff3c9,#d8ac47)', '✹'],
              ].map(([n, c, s]) => (
                <div key={n} className="flex items-center gap-3 rounded-xl border border-white/10 bg-night-900/50 p-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full text-lg text-night-950" style={{ background: c }}>
                    {s}
                  </span>
                  <span className="font-bold">{n}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-white/55">Encantadas, Épicas e Icônicas são versões especiais com arte ampliada e brilho — iguais na regra.</p>
          </Sec>

          <Sec id="ouro" n={13} title="Regras de ouro">
            <div className="grid gap-3 sm:grid-cols-2">
              <Rule t="A carta vence a regra" d="Se o texto contradiz o manual, siga a carta." />
              <Rule t="“Não pode” vence “pode”" d="Uma proibição sempre ganha de uma permissão." />
              <Rule t="Faça o máximo possível" d="Se não der para fazer tudo, faça o que der." />
              <Rule t="Ordem dos efeitos" d="Efeitos disparados juntos: o jogador da vez resolve os dele primeiro, na ordem que quiser." />
              <Rule t="Banido = descarte" d="Personagens, itens e locais banidos vão para a pilha de descarte do dono." />
              <Rule t="Informação pública" d="Descarte e cartas em jogo são públicos; o tinteiro fica virado para baixo." />
            </div>
          </Sec>

          <Sec id="formatos" n={14} title="Formatos">
            <div className="grid gap-4 sm:grid-cols-3">
              <Big icon={<span className="text-4xl">🔄</span>} t="Core (rotativo)" d="Só as coleções mais recentes. É o formato dos torneios oficiais." />
              <Big icon={<span className="text-4xl">♾️</span>} t="Infinity" d="Todas as coleções já lançadas, com lista própria de banidas." />
              <Big icon={<span className="text-4xl">📦</span>} t="Limitado" d="Selado ou draft: monte um deck de 40+ cartas com boosters abertos na hora." />
            </div>
            <Note>
              Rotação e banimentos mudam com o tempo. Para torneios, confira sempre as regras oficiais da Ravensburger.
            </Note>
          </Sec>

          <div className="panel flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h3 className="font-display text-2xl font-bold text-gold-100">Prefere aprender jogando?</h3>
              <p className="text-white/65">A aula guiada mostra tudo isso de forma interativa.</p>
            </div>
            <Link to="/aprender" className="btn-gold">
              Abrir a aula
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function Sec({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-5 flex items-baseline gap-3">
        <span className="font-display text-sm font-bold text-gold-300/60">{String(n).padStart(2, '0')}</span>
        <h2 className="font-display text-3xl font-bold sm:text-4xl">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function Big({ icon, t, d }: { icon: ReactNode; t: string; d: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="panel flex flex-col items-start gap-3 p-5">
      <div className="flex h-12 items-center">{icon}</div>
      <h4 className="font-display text-lg font-bold text-gold-100">{t}</h4>
      <p className="-mt-2 text-sm text-white/65">{d}</p>
    </motion.div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 flex gap-3 rounded-2xl border border-gold-300/30 bg-gold-300/5 p-4 text-sm text-white/80">
      <span className="text-gold-300">✦</span>
      <p>{typeof children === 'string' ? <Icons text={children} /> : children}</p>
    </div>
  )
}

function Rule({ t, d }: { t: string; d: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-night-900/50 p-4">
      <h4 className="font-bold text-gold-100">{t}</h4>
      <p className="text-sm text-white/70">
        <Icons text={d} />
      </p>
    </div>
  )
}

function Steps({ items }: { items: string[][] }) {
  return (
    <ol className="relative grid gap-3 md:grid-cols-5">
      {items.map(([e, t, d], i) => (
        <motion.li
          key={t}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.07 }}
          className="panel relative p-4"
        >
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-300 text-sm font-extrabold text-night-950">{i + 1}</span>
            <span className="text-2xl">{e}</span>
          </div>
          <h4 className="mt-2 font-display font-bold">{t}</h4>
          <p className="text-sm text-white/65">{d}</p>
        </motion.li>
      ))}
    </ol>
  )
}

function InkDots() {
  return (
    <div className="flex -space-x-2">
      {['#f4b223', '#9a4fa8'].map((c) => (
        <span key={c} className="h-10 w-10 rounded-full border-2 border-night-900" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${c} 45%, #000a)` }} />
      ))}
    </div>
  )
}

function PlayMat() {
  const zone = 'rounded-2xl border border-dashed p-3 text-center'
  return (
    <div className="panel grid grid-cols-1 gap-3 p-3 sm:grid-cols-[1fr_120px] sm:p-6">
      <div className={`${zone} border-sapphire/40 bg-sapphire/5`}>
        <p className="text-xs font-bold uppercase tracking-widest text-sky-200/80">Área de jogo</p>
        <div className="mx-auto mt-3 flex max-w-md flex-wrap justify-center gap-2 sm:gap-3">
          {['mickey-friend', 'aurora-regal', 'dinglehopper'].map((k) => (
            <div key={k} className="w-[3.4rem] min-[420px]:w-16 sm:w-20">
              <HoloCard card={fc(k)} />
            </div>
          ))}
          <div className="w-20 self-center min-[420px]:w-28 sm:w-32">
            <HoloCard card={fc('mcduck-manor')} />
          </div>
        </div>
        <p className="mt-2 text-xs text-white/55">personagens, itens e locais</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
        <div className={`${zone} border-white/20`}>
          <p className="text-xs font-bold uppercase tracking-widest text-white/60">Deck</p>
          <div className="mx-auto mt-2 w-12">
            <CardBack small />
          </div>
        </div>
        <div className={`${zone} border-white/20`}>
          <p className="text-xs font-bold uppercase tracking-widest text-white/60">Descarte</p>
          <p className="mt-2 text-xs text-white/50">virado para cima</p>
        </div>
      </div>
      <div className={`${zone} border-gold-300/40 bg-gold-300/5`}>
        <p className="text-xs font-bold uppercase tracking-widest text-gold-200/80">Tinteiro</p>
        <div className="mt-2 flex justify-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-10">
              <CardBack small exerted={i > 1} />
            </div>
          ))}
        </div>
        <p className="mt-1 text-xs text-white/55">virado para baixo</p>
      </div>
      <div className={`${zone} border-white/20`}>
        <p className="text-xs font-bold uppercase tracking-widest text-white/60">Lore</p>
        <p className="font-display text-3xl font-bold text-gold-100">
          12 <GameIcon k="L" size="0.7em" />
        </p>
      </div>
    </div>
  )
}

function State({ card, t, d, exerted, drying }: { card: string; t: string; d: string; exerted?: boolean; drying?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className={`grid h-48 w-full place-items-center ${drying ? 'drying' : ''}`}>
        <div className="w-28">
          <HoloCard card={fc(card)} exerted={exerted} />
        </div>
      </div>
      <h4 className="font-display text-xl font-bold text-gold-100">{t}</h4>
      <p className="-mt-2 text-sm text-white/65">{d}</p>
    </div>
  )
}

function ChallengeCard({ k, exerted, note }: { k: string; exerted?: boolean; note: string }) {
  const c = fc(k)
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="grid h-56 w-full place-items-center">
        <div className="w-36">
          <HoloCard card={c} exerted={exerted} />
        </div>
      </div>
      <div className="flex gap-3 font-display text-xl font-bold">
        <span>
          {c.strength} <GameIcon k="S" />
        </span>
        <span>
          {c.willpower} <GameIcon k="W" />
        </span>
      </div>
      <p className="text-xs uppercase tracking-wider text-white/50">{note}</p>
    </div>
  )
}

function AbilityType({ k, t, d, link }: { k: string; t: string; d: string; link?: boolean }) {
  const c = fc(k)
  return (
    <div className="flex gap-4 rounded-2xl border border-white/10 bg-night-900/50 p-4">
      <div className="w-24 shrink-0">
        <HoloCard card={c} />
      </div>
      <div>
        <h4 className="font-display text-lg font-bold text-gold-100">{t}</h4>
        <p className="text-sm text-white/70">
          <Icons text={d} />
        </p>
        <p className="mt-2 rounded-lg bg-night-950/60 p-2 text-xs italic text-white/60">
          <Icons text={c.pt[0] ?? ''} />
        </p>
        {link && (
          <Link to="/palavras-chave" className="mt-2 inline-block text-xs font-bold text-gold-300 underline">
            ver todas →
          </Link>
        )}
      </div>
    </div>
  )
}
