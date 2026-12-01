import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import { fc } from '../lib/cards'
import { CardImage, useCardModal } from '../components/CardView'
import { DamageDice } from '../components/DamageDice'
import { GameIcon } from '../components/Icons'
import { Icons, RulesLine } from '../components/RichText'
import { CardBack } from '../components/CardBack'

const TOC = [
  ['visao', 'Como se vence'],
  ['deck', 'Montagem do deck'],
  ['preparacao', 'Preparação'],
  ['mesa', 'A mesa'],
  ['turno', 'O turno'],
  ['acoes', 'Ações da fase principal'],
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
    document.title = 'Regras · Lorcana BR · Fansite não oficial'
    const obs = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-25% 0px -65% 0px' })
    TOC.forEach(([id]) => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  return (
    <div>
      <PageHeader
        title="Regras"
        sub={<>Guia de fãs para jogar <i>Disney Lorcana</i>. As seções seguem a ordem de uma partida. Consulte as <a className="link" href="https://disneylorcana.com/en/resources/">regras oficiais da Ravensburger</a>.</>}
      />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="Seções" className="lg:sticky lg:top-20 lg:self-start">
          <ol className="grid grid-cols-1 gap-x-6 text-[0.95rem] min-[480px]:grid-cols-2 lg:grid-cols-1">
            {TOC.map(([id, t], i) => (
              <li key={id}>
                <a href={`#${id}`} className={`flex gap-2 py-1 transition-colors ${active === id ? 'font-semibold text-gold-2' : 'text-fg-3 hover:text-fg'}`}>
                  <span className={`w-5 shrink-0 text-right tabular-nums ${active === id ? 'text-gold' : ''}`}>{i + 1}</span>
                  {t}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          <Sec id="visao" n={1} title="Como se vence">
            <P>
              Você vence quando junta <span className="mark">20 de lore</span> <GameIcon k="L" />. Você perde se precisar comprar uma carta e o seu deck estiver vazio.
            </P>
            <P>Os jogadores alternam turnos inteiros. Dá para jogar em duas pessoas ou mais.</P>
          </Sec>

          <Sec id="deck" n={2} title="Montagem do deck" note="Algumas cartas mudam esses limites, por exemplo deixando ter qualquer número de cópias.">
            <Dl
              items={[
                ['60 cartas ou mais', 'Não há máximo, mas quase todo deck tem exatamente 60.'],
                ['Até 4 cópias', 'Conta pelo nome completo: nome e versão.'],
                ['Até 2 tintas', 'Uma carta de duas cores só entra se as duas forem tintas do seu deck.'],
              ]}
            />
          </Sec>

          <Sec id="preparacao" n={3} title="Preparação">
            <ol className="max-w-[40rem] list-decimal space-y-2 pl-6 marker:font-semibold">
              <li>Cada jogador embaralha o próprio deck.</li>
              <li>Sorteiem quem escolhe começar.</li>
              <li>Todos compram 7 cartas.</li>
              <li>
                <b>Mulligan</b>, uma vez só: coloque quantas cartas quiser no fundo do deck, compre a mesma quantidade e embaralhe.
              </li>
              <li>Quem começa não compra carta no primeiro turno.</li>
            </ol>
          </Sec>

          <Sec id="mesa" n={4} title="A mesa">
            <PlayMat />
          </Sec>

          <Sec id="turno" n={5} title="O turno" note="Personagens que entraram no turno anterior secam na fase Preparar. Por isso eles já podem agir no começo do seu turno.">
            <table className="w-full max-w-[40rem] border-collapse text-left">
              <tbody>
                {[
                  ['Preparar', 'Desvire todas as suas cartas exauridas, inclusive as do tinteiro.'],
                  ['Começo', 'Resolva efeitos de "no início do seu turno". Ganhe o lore {L} dos seus locais.'],
                  ['Comprar', 'Compre 1 carta.'],
                  ['Principal', 'Faça as ações da seção 6 na ordem que quiser, quantas vezes puder.'],
                  ['Fim', 'Resolva efeitos de "no fim do turno" e passe a vez.'],
                ].map(([t, d], i) => (
                  <tr key={t} className="border-b border-line align-baseline">
                    <th scope="row" className="w-32 py-3 pr-4 font-semibold">
                      <span className="mr-2 text-fg-3 tabular-nums">{i + 1}</span>
                      {t}
                    </th>
                    <td className="py-3">
                      <Icons text={d} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Sec>

          <Sec id="acoes" n={6} title="Ações da fase principal" note="Você pode misturar a ordem: jogar uma carta, sair em missão, desafiar e jogar outra carta no mesmo turno.">
            <Dl
              items={[
                ['Colocar tinta {I}', 'Uma vez por turno, mostre uma carta tintável da mão (com o anel no custo) e coloque no tinteiro, virada para baixo.'],
                ['Jogar uma carta', 'Exaura cartas do tinteiro em número igual ao custo. Personagens, itens e locais ficam na mesa; ações vão para o descarte.'],
                ['Sair em missão {L}', 'Exaura um personagem seco e ganhe o lore dele.'],
                ['Desafiar {S}', 'Exaura um personagem seco e escolha um personagem exaurido ou um local do oponente.'],
                ['Cantar', 'Exaura um personagem seco de custo igual ou maior que o da canção para jogá-la sem pagar tinta.'],
                ['Mover', 'Pague o custo de movimento de um local seu para colocar um personagem nele. Personagem recém-jogado pode mover.'],
                ['Usar habilidades {E}', 'Pague o custo escrito (por exemplo {E} ou tinta). Personagem precisa estar seco para usar uma habilidade com {E}.'],
              ]}
            />
          </Sec>

          <Sec
            id="estados"
            n={7}
            title="Estados e dano"
            note="Dano é marcado com contadores e fica na carta de um turno para o outro. Quando o dano chega à vontade {W}, o personagem é banido e vai para o descarte."
          >
            <div className="grid max-w-[40rem] grid-cols-3 gap-4 sm:gap-8">
              <State k="mickey-friend" t="Pronto" d="Em pé. Pode agir." />
              <State k="mickey-friend" exerted t="Exaurido" d="De lado. Já agiu e pode ser desafiado." />
              <State k="mickey-friend" drying t="Secando" d="Entrou neste turno. Não sai em missão, não desafia, não canta." />
            </div>
          </Sec>

          <Sec id="desafios" n={8} title="Desafios" note="Locais podem ser desafiados mesmo prontos e não causam dano de volta.">
            <Challenge />
            <Dl
              items={[
                ['Guarda-costas', 'Se o oponente tem um Guarda-costas exaurido, você precisa desafiá-lo primeiro.'],
                ['Evasivo', 'Só é desafiado por quem também tem Evasivo (ou Alerta).'],
                ['Desafiante', 'Soma força quando ataca. Não vale quando é desafiado.'],
                ['Resistência', 'Reduz todo dano que o personagem recebe.'],
              ]}
            />
          </Sec>

          <Sec id="tipos" n={9} title="Tipos de carta">
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 xl:grid-cols-5">
              {[
                ['simba-heir', 'Personagem', 'Sai em missão, desafia e canta. Tem força, vontade e lore.'],
                ['dragon-fire', 'Ação', 'Efeito imediato, depois vai para o descarte.'],
                ['let-it-go', 'Canção', 'Uma ação que também pode ser cantada.'],
                ['magic-mirror', 'Item', 'Fica na mesa. Não pode ser desafiado.'],
                ['mcduck-manor', 'Local', 'Fica na mesa, dá lore e recebe personagens.'],
              ].map(([k, t, d]) => (
                <figure key={k}>
                  <div className="grid aspect-[674/940] place-items-center">
                    <CardImage card={fc(k)} className={fc(k).landscape ? 'w-full' : 'h-full'} />
                  </div>
                  <figcaption className="mt-3">
                    <b>{t}</b>
                    <span className="block text-[0.95rem] text-fg-2">{d}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Sec>

          <Sec
            id="habilidades"
            n={10}
            title="Habilidades"
            note={'"Pode" quer dizer opcional. "Escolhido" quer dizer que você escolhe um alvo, e Proteção impede isso. Efeitos com "todos" ou "cada" não escolhem.'}
          >
            <AbilityList />
            <h3 className="mt-8 text-xl font-bold">Gotas de tinta</h3>
            <P>
              <Icons text="Desde Hyperia City, alguns efeitos dizem “ganhe 1 gota de tinta” (ink drop). A gota é um marcador: você pode removê-la para pagar 1 {I}. Algumas cartas ficam mais fortes se você tiver, ou tiver usado, uma gota." />
            </P>
          </Sec>

          <Sec id="classificacoes" n={11} title="Classificações" note="A linha de classificação fica logo abaixo do nome. Outras cartas citam essas palavras, por exemplo: seus Heróis ganham +1 de força.">
            <Dl
              items={[
                ['Storyborn', 'Nascido da História: o personagem como aparece no filme.'],
                ['Dreamborn', 'Nascido do Sonho: uma versão reimaginada.'],
                ['Floodborn', 'Nascido da Enchente: versões que costumam ter Shift.'],
                ['Herói, Vilão, Princesa…', 'Tipos que outras cartas podem citar.'],
              ]}
            />
          </Sec>

          <Sec id="raridades" n={12} title="Raridades" note="As versões especiais têm arte estendida e acabamento foil, mas funcionam na regra exatamente como a carta normal.">
            <p className="max-w-[40rem]">Em ordem de raridade: Comum, Incomum, Rara, Super Rara e Lendária — além das versões especiais Épica, Encantada e Icônica.</p>
          </Sec>

          <Sec id="ouro" n={13} title="Regras de ouro">
            <Dl
              items={[
                ['A carta vence a regra', 'Se o texto contradiz o manual, siga a carta.'],
                ['"Não pode" vence "pode"', 'Uma proibição sempre ganha de uma permissão.'],
                ['Faça o que der', 'Se não dá para fazer tudo que o efeito pede, faça o máximo possível.'],
                ['Ordem dos efeitos', 'Efeitos que disparam juntos: quem está no turno resolve os seus primeiro, na ordem que quiser.'],
                ['Banido vai para o descarte', 'Personagens, itens e locais banidos vão para o descarte do dono.'],
                ['O que é público', 'Descarte e mesa são públicos. O tinteiro fica virado para baixo.'],
              ]}
            />
          </Sec>

          <Sec id="formatos" n={14} title="Formatos" note="Rotação e cartas banidas mudam com o tempo. Para torneio, confira as regras oficiais da Ravensburger.">
            <Dl
              items={[
                ['Core', 'Só as coleções mais recentes. É o formato dos torneios oficiais.'],
                ['Infinity', 'Todas as coleções, com uma lista própria de cartas banidas.'],
                ['Limitado', 'Selado ou draft: monte um deck de 40 cartas ou mais com boosters abertos na hora.'],
              ]}
            />
          </Sec>

          <p className="mt-16 border-t border-line pt-6 text-lg">
            Ficou abstrato?{' '}
            <Link to="/aprender" className="link font-semibold">
              Jogue a partida guiada
            </Link>{' '}
            e veja cada regra acontecer na mesa.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
function Sec({ id, n, title, note, children }: { id: string; n: number; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line pb-14 pt-6 first:border-t-0 first:pt-0">
      <h2 className="flex items-center gap-3.5 text-[1.6rem] sm:text-[1.9rem]">
        <span className="relative grid h-11 w-10 shrink-0 place-items-center text-[1.05rem] text-gold-2" aria-hidden>
          <svg viewBox="0 0 40 44" className="absolute inset-0 h-full w-full">
            <path d="M20 1.5 38 11.75v20.5L20 42.5 2 32.25v-20.5z" fill="var(--color-night-3)" stroke="var(--color-gold)" strokeWidth="1.5" />
          </svg>
          <span className="relative tabular-nums">{n}</span>
        </span>
        <span className="sr-only">{n}. </span>
        {title}
      </h2>
      <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-10">
        <div className="min-w-0">{children}</div>
        {note && (
          <aside className="rounded-md border border-gilt/80 bg-gold/[0.05] px-4 py-3 text-[0.95rem] leading-relaxed text-fg-2 xl:mt-1 xl:self-start">
            <p className="label mb-1 !text-gold">Na margem</p>
            <Icons text={note} />
          </aside>
        )}
      </div>
    </section>
  )
}

function P({ children }: { children: ReactNode }) {
  return <p className="mb-3 max-w-[40rem]">{children}</p>
}

function Dl({ items }: { items: [string, string][] }) {
  return (
    <dl className="max-w-[40rem]">
      {items.map(([t, d]) => (
        <div key={t} className="grid gap-1 border-b border-line py-3 first:pt-0 sm:grid-cols-[12rem_1fr] sm:gap-6">
          <dt className="font-semibold">
            <Icons text={t} />
          </dt>
          <dd className="text-fg-2">
            <Icons text={d} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function PlayMat() {
  const lbl = 'label block'
  return (
    <figure className="max-w-[40rem]">
      <div className="grid grid-cols-[1fr_auto] gap-px overflow-hidden rounded border border-gilt bg-gilt">
        <div className="bg-night-2 p-3 sm:p-4">
          <span className={lbl}>Área de jogo</span>
          <div className="mt-3 flex flex-wrap items-end gap-2 sm:gap-3">
            {['mickey-friend', 'aurora-regal', 'dinglehopper'].map((k) => (
              <div key={k} className="w-12 sm:w-16">
                <CardImage card={fc(k)} />
              </div>
            ))}
            <div className="w-[4.6rem] sm:w-24">
              <CardImage card={fc('mcduck-manor')} />
            </div>
          </div>
        </div>
        <div className="grid grid-rows-2 gap-px">
          <div className="bg-night-2 p-3">
            <span className={lbl}>Deck</span>
            <div className="mt-2 w-9 sm:w-11">
              <CardBack />
            </div>
          </div>
          <div className="bg-night-2 p-3">
            <span className={lbl}>Descarte</span>
            <span className="mt-1 block text-sm text-fg-3">para cima</span>
          </div>
        </div>
        <div className="bg-night-2 p-3 sm:p-4">
          <span className={lbl}>Tinteiro</span>
          <div className="mt-2 flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="w-7 sm:w-9">
                <CardBack exerted={i > 1} />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-night-2 p-3">
          <span className={lbl}>Lore</span>
          <span className="mt-1 block text-2xl font-bold">
            12 <GameIcon k="L" />
          </span>
        </div>
      </div>
      <figcaption className="mt-2 text-[0.95rem] text-fg-2">
        Duas das quatro tintas estão exauridas: elas já pagaram algo neste turno e voltam a ficar prontas no próximo.
      </figcaption>
    </figure>
  )
}

function State({ k, t, d, exerted, drying }: { k: string; t: string; d: string; exerted?: boolean; drying?: boolean }) {
  return (
    <figure>
      <div className={`grid aspect-square place-items-center ${drying ? 'drying' : ''}`}>
        <div className="w-[72%]">
          <CardImage card={fc(k)} exerted={exerted} />
        </div>
      </div>
      <figcaption className="mt-2">
        <b>{t}</b>
        <span className="block text-[0.92rem] leading-snug text-fg-2">{d}</span>
      </figcaption>
    </figure>
  )
}

function Challenge() {
  const a = fc('pumbaa')
  const b = fc('iago')
  return (
    <figure className="mb-6 max-w-[40rem]">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
        <div>
          <div className="relative w-24 sm:w-32">
            <CardImage card={a} />
            <div className="pointer-events-none absolute -right-2.5 -top-2.5 z-20">
              <DamageDice value={1} size="sm" animateRoll={false} />
            </div>
          </div>
          <p className="mt-2 text-sm">
            <b>Pumba</b> ataca
            <br />
            {a.strength} <GameIcon k="S" /> · {a.willpower} <GameIcon k="W" />
          </p>
        </div>
        <p className="text-center text-sm text-fg-3">
          dano ao
          <br />
          mesmo tempo
        </p>
        <div>
          <div className="relative grid h-[8.4rem] w-24 place-items-center sm:h-[11.2rem] sm:w-32">
            <div className="w-full">
              <CardImage card={b} exerted />
            </div>
            <div className="pointer-events-none absolute -right-2 top-3 z-20">
              <DamageDice value={3} size="sm" animateRoll={false} />
            </div>
          </div>
          <p className="mt-2 text-sm">
            <b>Iago</b>, exaurido
            <br />
            {b.strength} <GameIcon k="S" /> · {b.willpower} <GameIcon k="W" />
          </p>
        </div>
      </div>
      <figcaption className="mt-4 text-fg-2">
        Pumba causa 3 de dano e Iago (vontade 4) sobrevive com 3. Iago causa 1 de volta e Pumba fica com 1. O atacante também fica exaurido.
      </figcaption>
    </figure>
  )
}

function AbilityList() {
  const modal = useCardModal()
  const rows: [string, string, string][] = [
    ['hercules', 'Palavra-chave', 'Uma palavra resume a regra, como Guarda-costas.'],
    ['maleficent-dragon', 'Desencadeada', 'Começa com "Quando" ou "Sempre que". Acontece sozinha quando a condição ocorre.'],
    ['dinglehopper', 'Ativada', 'Tem um custo antes do travessão, como "{E} — efeito". Você escolhe quando usar.'],
    ['mother-gothel', 'Estática', 'Vale enquanto a carta está na mesa.'],
  ]
  return (
    <dl className="max-w-[40rem]">
      {rows.map(([k, t, d]) => {
        const c = fc(k)
        return (
          <div key={k} className="grid gap-1 border-b border-line py-3 first:pt-0 sm:grid-cols-[12rem_1fr] sm:gap-6">
            <dt className="font-semibold">{t}</dt>
            <dd className="text-fg-2">
              <Icons text={d} />
              <button onClick={() => modal.open(c)} className="mt-1.5 block text-left text-[0.92rem] text-fg">
                <span className="link">
                  Exemplo: {c.namePt ?? c.name}, {c.versionPt ?? c.version}
                </span>
                <span className="mt-0.5 block italic text-fg-3">
                  <RulesLine line={c.pt[k === 'hercules' ? 0 : c.pt.length - 1] ?? ''} plain />
                </span>
              </button>
              {k === 'hercules' && (
                <Link to="/palavras-chave" className="link mt-1 inline-block text-[0.92rem] text-fg">
                  Todas as palavras-chave
                </Link>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
