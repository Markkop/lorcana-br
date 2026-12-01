import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { CardImage } from '../components/CardView'
import { DamageDice, DamageDie } from '../components/DamageDice'
import { GameIcon } from '../components/Icons'
import type { Card } from '../lib/cards'
import { card, challenger, has, resist, willpower, type GS, type Owner } from './engine'
import { HelperText } from './RichHelperText'

export interface ChallengePayload {
  before: GS
  after: GS
  aUid: string
  bUid: string
}

interface EffectBadge {
  id: string
  label: string
  detail: string
  active: boolean
  tone: 'gold' | 'crimson' | 'muted'
}

interface SideSummary {
  uid: string
  card: Card
  name: string
  owner: Owner
  role: string
  baseStrength: number
  bonusStrength: number
  totalStrength: number
  resistVal: number
  baseWillpower: number
  willpowerBonus: number
  totalWillpower: number
  prevDmg: number
  incomingDmg: number
  finalDmg: number
  banished: boolean
  effects: EffectBadge[]
}

const BEAT_LABELS = ['1. Encontro', '2. Força', '3. Dados', '4. Resultado'] as const
const BEAT_EYEBROWS = [
  'Etapa 1 de 4 · Encontro e efeitos',
  'Etapa 2 de 4 · Troca de Força',
  'Etapa 3 de 4 · Dados de dano 3D',
  'Etapa 4 de 4 · Resultado na mesa',
] as const
const BEAT_NEXT_LABELS = [
  'Ver troca de Força',
  'Aplicar dados de dano',
  'Ver resultado',
  'Concluir desafio',
] as const

function analyzeChallenge(p: ChallengePayload): { attacker: SideSummary; defender: SideSummary } {
  const { before, after, aUid, bUid } = p
  const aBefore = before.cards[aUid]
  const bBefore = before.cards[bUid]
  const aAfter = after.cards[aUid]
  const bAfter = after.cards[bUid]
  const ca = card(before, aUid)
  const cb = card(before, bUid)

  const aCh = challenger(ca)
  const bCh = challenger(cb)
  const aRes = resist(ca)
  const bRes = resist(cb)
  const aWp = willpower(before, aBefore)
  const bWp = willpower(before, bBefore)
  const aWpBonus = aWp - (ca.willpower ?? 0)
  const bWpBonus = bWp - (cb.willpower ?? 0)

  const aEffects: EffectBadge[] = []
  if (aCh > 0) {
    aEffects.push({
      id: 'a-challenger',
      label: `Desafiante +${aCh}`,
      detail: `Soma +${aCh} {S} ao atacar.`,
      active: true,
      tone: 'gold',
    })
  }
  if (has(ca, 'Reckless')) {
    aEffects.push({
      id: 'a-reckless',
      label: 'Imprudente',
      detail: 'Não faz missão; precisa desafiar quando pode.',
      active: true,
      tone: 'crimson',
    })
  }
  if (has(ca, 'Rush')) {
    aEffects.push({
      id: 'a-rush',
      label: 'Ímpeto',
      detail: aBefore.drying ? 'Ignora secagem e desafia no turno em que entra.' : 'Pode desafiar sem secar.',
      active: true,
      tone: 'gold',
    })
  }
  if (aRes > 0) {
    aEffects.push({
      id: 'a-resist',
      label: `Resistência +${aRes}`,
      detail: `Reduz em ${aRes} o dano sofrido.`,
      active: true,
      tone: 'gold',
    })
  }
  if (aWpBonus > 0) {
    aEffects.push({
      id: 'a-loc',
      label: `Local +${aWpBonus} {W}`,
      detail: 'Vontade aumentada pelo local.',
      active: true,
      tone: 'gold',
    })
  }
  if (aBefore.dmg > 0) {
    aEffects.push({
      id: 'a-prev',
      label: `Já tinha ${aBefore.dmg} de dano`,
      detail: 'O dano fica na carta entre turnos.',
      active: true,
      tone: 'crimson',
    })
  }

  const bEffects: EffectBadge[] = []
  if (bCh > 0) {
    bEffects.push({
      id: 'b-challenger-off',
      label: `Desafiante +${bCh} · inativo`,
      detail: 'Só vale ao atacar, não ao defender.',
      active: false,
      tone: 'muted',
    })
  }
  if (bRes > 0) {
    bEffects.push({
      id: 'b-resist',
      label: `Resistência +${bRes}`,
      detail: `Reduz em ${bRes} o dano sofrido.`,
      active: true,
      tone: 'gold',
    })
  }
  if (bWpBonus > 0) {
    bEffects.push({
      id: 'b-loc',
      label: `Local +${bWpBonus} {W}`,
      detail: 'Vontade aumentada pelo local.',
      active: true,
      tone: 'gold',
    })
  }
  if (bBefore.dmg > 0) {
    bEffects.push({
      id: 'b-prev',
      label: `Já tinha ${bBefore.dmg} de dano`,
      detail: 'Dano acumulado de turnos anteriores soma ao novo.',
      active: true,
      tone: 'crimson',
    })
  }

  const attacker: SideSummary = {
    uid: aUid,
    card: ca,
    name: ca.namePt ?? ca.name,
    owner: aBefore.owner,
    role: aBefore.owner === 'me' ? 'Desafiante · Você' : 'Desafiante · Oponente',
    baseStrength: ca.strength ?? 0,
    bonusStrength: aCh,
    totalStrength: (ca.strength ?? 0) + aCh,
    resistVal: aRes,
    baseWillpower: ca.willpower ?? 0,
    willpowerBonus: aWpBonus,
    totalWillpower: aWp,
    prevDmg: aBefore.dmg,
    incomingDmg: aAfter.dmg - aBefore.dmg,
    finalDmg: aAfter.dmg,
    banished: aAfter.dmg >= aWp,
    effects: aEffects,
  }

  const defender: SideSummary = {
    uid: bUid,
    card: cb,
    name: cb.namePt ?? cb.name,
    owner: bBefore.owner,
    role:
      cb.type === 'Location'
        ? bBefore.owner === 'me'
          ? 'Local · Você'
          : 'Local · Oponente'
        : bBefore.owner === 'me'
          ? 'Alvo exaurido · Você'
          : 'Alvo exaurido · Oponente',
    baseStrength: cb.type === 'Character' ? (cb.strength ?? 0) : 0,
    bonusStrength: 0,
    totalStrength: cb.type === 'Character' ? (cb.strength ?? 0) : 0,
    resistVal: bRes,
    baseWillpower: cb.willpower ?? 0,
    willpowerBonus: bWpBonus,
    totalWillpower: bWp,
    prevDmg: bBefore.dmg,
    incomingDmg: bAfter.dmg - bBefore.dmg,
    finalDmg: bAfter.dmg,
    banished: bAfter.dmg >= bWp,
    effects: bEffects,
  }

  return { attacker, defender }
}

function beatCaption(beat: number, attacker: SideSummary, defender: SideSummary): string {
  if (beat === 0) {
    const activeNames = [...attacker.effects, ...defender.effects].filter((e) => e.active).map((e) => e.label)
    const inactive = defender.effects.find((e) => !e.active)
    if (inactive) {
      return `${attacker.name} exaure para desafiar ${defender.name}. Note: ${inactive.label.replace(' · inativo', '')} não ativa na defesa.`
    }
    if (activeNames.length > 0) {
      return `${attacker.name} desafia ${defender.name}. Efeitos em jogo: ${activeNames.join(' · ')}.`
    }
    return `${attacker.name} exaure para desafiar ${defender.name} (que já está exaurido).`
  }

  if (beat === 1) {
    if (defender.card.type === 'Location') {
      return `${attacker.name} aplica ${attacker.totalStrength} {S} no local. Locais não causam dano de volta.`
    }
    if (defender.resistVal > 0) {
      return `Resistência +${defender.resistVal} reduz o golpe de ${attacker.name} (${attacker.totalStrength}-${defender.resistVal}=${defender.incomingDmg} {S}). ${defender.name} revida com ${attacker.incomingDmg} {S}.`
    }
    return `Os dois trocam dano ao mesmo tempo: ${attacker.name} causa ${defender.incomingDmg} {S} e ${defender.name} revida com ${attacker.incomingDmg} {S}.`
  }

  if (beat === 2) {
    if (defender.prevDmg > 0) {
      return `Dados de dano vão para as cartas: ${defender.name} soma ${defender.prevDmg} + ${defender.incomingDmg} = ${defender.finalDmg} contra ${defender.totalWillpower} {W}.`
    }
    return `Dados 3D marcam o dano acumulado em cada carta (compara-se sempre com a Vontade {W}).`
  }

  // Beat 3: Resultado
  if (attacker.banished && defender.banished) {
    return `Ambos atingem a Vontade {W} e são banidos para o descarte.`
  }
  if (defender.banished && !attacker.banished) {
    const rem = attacker.totalWillpower - attacker.finalDmg
    return `${defender.name} é banido (${defender.finalDmg}/${defender.totalWillpower} {W}). ${attacker.name} sobrevive com ${attacker.finalDmg} de dano (falta ${rem} {W}).`
  }
  if (attacker.banished && !defender.banished) {
    const rem = defender.totalWillpower - defender.finalDmg
    return `${attacker.name} é banido (${attacker.finalDmg}/${attacker.totalWillpower} {W}). ${defender.name} sobrevive com ${defender.finalDmg} de dano (falta ${rem} {W}).`
  }
  return `Os dois sobrevivem e mantêm os dados de dano sobre as cartas para os próximos turnos.`
}

/**
 * Vista expandida lado a lado de cada Desafio:
 * avança passo a passo no ritmo do jogador (sem temporizador automático),
 * mostrando efeitos ativos/inativos, troca simultânea de Força {S},
 * dados físicos 3D de dano rolando sobre as cartas e resultado didático.
 */
export function ChallengeShowcase({
  payload,
  onDone,
}: {
  payload: ChallengePayload
  onDone: () => void
}) {
  const { attacker, defender } = useMemo(() => analyzeChallenge(payload), [payload])
  const [beat, setBeat] = useState(0)
  const [tr, setTr] = useState(false)

  const advance = () => {
    if (beat < 3) setBeat((b) => b + 1)
    else onDone()
  }

  const goBack = () => {
    setBeat((b) => Math.max(0, b - 1))
  }

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        onDone()
      } else if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight') {
        ev.preventDefault()
        if (beat < 3) setBeat(beat + 1)
        else onDone()
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault()
        setBeat((b) => Math.max(0, b - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [beat, onDone])

  const caption = beatCaption(beat, attacker, defender)

  return (
    <motion.div
      data-challenge-showcase="1"
      data-challenge-beat={beat}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.16 } }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-2 sm:p-4"
    >
      <motion.div
        initial={{ y: 18, scale: 0.96, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 10, scale: 0.98, opacity: 0, transition: { duration: 0.14 } }}
        transition={{ duration: 0.24, ease: [0.2, 0.7, 0.3, 1] }}
        className="plate relative flex max-h-[95dvh] w-full max-w-[820px] flex-col overflow-y-auto !bg-night px-3 py-3 sm:px-6 sm:py-4"
      >
        {/* Cabeçalho com título do desafio e tradução rápida */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-2.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center">
              <svg viewBox="0 0 32 32" className="h-7 w-7 text-danger" aria-hidden>
                <path d="M16 2 29 9.5v13L16 30 3 22.5v-13z" fill="#3a0d17" stroke="currentColor" strokeWidth="1.8" />
                <path d="M11 11l10 10M21 11 11 21" stroke="#f3dc9f" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <h2 className="font-display text-[1.05rem] font-bold leading-tight text-gold-2 sm:text-[1.22rem]">
                Desafio na mesa
              </h2>
              <p className="text-[0.72rem] text-fg-3 sm:text-[0.78rem]">
                {attacker.owner === 'me'
                  ? 'Seu turno · avance cada etapa no seu ritmo'
                  : 'Turno do oponente · avance cada etapa no seu ritmo'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTr((v) => !v)}
            aria-pressed={tr}
            className="btn-line !px-2.5 !py-1 text-[0.74rem] sm:text-[0.8rem]"
          >
            {tr ? 'Original (EN)' : 'Traduzir cartas'}
          </button>
        </div>

        {/* Trilha de 4 etapas didáticas (clicável para rever qualquer momento) */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1 sm:gap-2">
          {BEAT_LABELS.map((label, i) => {
            const active = beat === i
            const done = beat > i
            return (
              <button
                key={label}
                type="button"
                data-challenge-step={i}
                onClick={() => setBeat(i)}
                className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.68rem] font-semibold transition-colors sm:px-3 sm:py-1 sm:text-[0.76rem] ${
                  active
                    ? 'border-gold bg-gold/18 text-gold-2'
                    : done
                      ? 'border-gilt/50 bg-night-2 text-fg-2 hover:border-gold/60'
                      : 'border-line bg-night-2/60 text-fg-3 hover:border-fg-3'
                }`}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 rotate-45 ${
                    active ? 'bg-mark' : done ? 'bg-gold/70' : 'bg-line'
                  }`}
                />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Arena expandida lado a lado: Desafiante vs Alvo */}
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:mt-4 sm:gap-5">
          <CombatantColumn
            side={attacker}
            isAttacker
            beat={beat}
            tr={tr}
            toggleTr={() => setTr((v) => !v)}
          />

          <ExchangeCenter attacker={attacker} defender={defender} beat={beat} />

          <CombatantColumn
            side={defender}
            isAttacker={false}
            beat={beat}
            tr={tr}
            toggleTr={() => setTr((v) => !v)}
          />
        </div>

        {/* Explicação didática do momento atual */}
        <div className="mt-3 rounded-[6px] border border-gilt/60 bg-night-2 px-3 py-2 text-center sm:mt-4 sm:px-4 sm:py-2.5">
          <p className="text-[0.66rem] font-bold uppercase tracking-[0.11em] text-gold-2/85 sm:text-[0.7rem]">
            {BEAT_EYEBROWS[beat]}
          </p>
          <p className="mt-1 text-[0.8rem] leading-snug text-fg sm:text-[0.9rem]">
            <HelperText text={caption} />
          </p>
        </div>

        {/* Rodapé de controle manual: Voltar / Pular à esquerda e Avançar etapa à direita */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2">
            {beat > 0 && (
              <button
                type="button"
                data-challenge-prev="1"
                onClick={goBack}
                className="btn-line !px-3 !py-1.5 text-[0.78rem] text-fg-2 sm:text-[0.82rem]"
              >
                ← Voltar
              </button>
            )}
            {beat < 3 && (
              <button
                type="button"
                data-challenge-skip="1"
                onClick={onDone}
                className="rounded px-2.5 py-1.5 text-[0.74rem] font-semibold text-fg-3 transition-colors hover:text-fg sm:text-[0.78rem]"
              >
                Pular para a mesa
              </button>
            )}
          </div>

          <button
            type="button"
            data-challenge-next="1"
            data-challenge-continue={beat >= 3 ? '1' : undefined}
            onClick={advance}
            className="btn flex items-center gap-1.5 !px-4 !py-1.5 text-[0.82rem] sm:!px-5 sm:text-[0.88rem]"
          >
            <span>{BEAT_NEXT_LABELS[beat]}</span>
            {beat < 3 && <span aria-hidden>→</span>}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Coluna individual de um combatente: papel, carta ampliada com dado 3D, barra de Vontade e efeitos */
function CombatantColumn({
  side,
  isAttacker,
  beat,
  tr,
  toggleTr,
}: {
  side: SideSummary
  isAttacker: boolean
  beat: number
  tr: boolean
  toggleTr: () => void
}) {
  const showDiceVal = beat >= 2 ? side.finalDmg : side.prevDmg
  const hasActiveEffect = side.effects.some((e) => e.active)
  const highlightCard = hasActiveEffect && (beat === 0 || beat === 1)
  const isDangerHighlight = side.effects.some((e) => e.active && e.tone === 'crimson')
  const showOutcome = beat >= 3
  const remaining = Math.max(0, side.totalWillpower - side.finalDmg)

  // Movimento suave de aproximação na troca de Força (beat 1) e recuo ao receber dano (beat 2)
  const cardMotion =
    beat === 1
      ? { x: isAttacker ? 10 : -10, rotate: isAttacker ? 2.4 : -2.4, scale: 1.03 }
      : beat === 2 && side.incomingDmg > 0
        ? { x: [0, isAttacker ? -7 : 7, isAttacker ? 4 : -4, 0], rotate: 0, scale: 1 }
        : { x: 0, rotate: 0, scale: 1 }

  return (
    <div className="flex min-w-0 flex-col items-center">
      {/* Papel do personagem no desafio */}
      <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1 text-center">
        <span
          className={`rounded border px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.07em] sm:text-[0.72rem] ${
            side.owner === 'me'
              ? 'border-gold/70 bg-gold/12 text-gold-2'
              : 'border-[#d9586d]/70 bg-[#521523]/55 text-[#f7cbd2]'
          }`}
        >
          {side.role}
        </span>
      </div>

      {/* Carta expandida com dado 3D de dano e carimbo de resultado */}
      <motion.div
        animate={cardMotion}
        transition={{ duration: 0.38, ease: [0.22, 0.8, 0.3, 1] }}
        className="relative w-full max-w-[144px] sm:max-w-[204px]"
      >
        <div
          className={`relative rounded-[5%/3.5%] transition-all duration-200 ${
            highlightCard
              ? isDangerHighlight
                ? 'ring-2 ring-danger shadow-[0_0_24px_rgb(255_123_107/.45)]'
                : 'ring-2 ring-mark shadow-[0_0_24px_rgb(255_217_90/.45)]'
              : 'shadow-[0_14px_30px_rgb(0_0_0/.85)]'
          } ${showOutcome && side.banished ? 'brightness-[0.68] saturate-[0.35]' : ''}`}
        >
          <CardImage card={side.card} translate={tr} onClick={toggleTr} eager />
        </div>

        {/* Selo discreto de Exaurido (mantém a carta em pé para leitura didática) */}
        {(!isAttacker && side.card.type === 'Character') || (isAttacker && beat >= 1) ? (
          <span className="token-3d pointer-events-none absolute -left-1.5 top-2 z-20 rounded border border-gilt/80 bg-night/95 px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.06em] text-fg-2 sm:text-[0.64rem]">
            Exaurido
          </span>
        ) : null}

        {/* Dados físicos 3D de dano no canto superior direito */}
        {showDiceVal > 0 && (
          <div className="pointer-events-none absolute -right-2.5 -top-2.5 z-30 sm:-right-3.5 sm:-top-3">
            <DamageDice value={showDiceVal} size="lg" animateRoll={beat >= 2} />
          </div>
        )}

        {/* Carimbo de resultado na etapa 4 */}
        {showOutcome && (
          <motion.div
            initial={{ scale: 1.45, opacity: 0, rotate: side.banished ? -12 : -4 }}
            animate={{ scale: 1, opacity: 1, rotate: side.banished ? -7 : 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.85, 0.3, 1] }}
            className={`token-3d pointer-events-none absolute inset-x-2 bottom-4 z-30 rounded border-2 py-1 text-center font-display text-[0.76rem] font-extrabold uppercase tracking-[0.12em] shadow-[0_10px_24px_rgb(0_0_0/.9)] sm:inset-x-3 sm:bottom-6 sm:py-1.5 sm:text-[0.9rem] ${
              side.banished
                ? 'border-[#ffb4a8] bg-[#781220]/96 text-[#fff1ed]'
                : 'border-mark bg-night/96 text-gold-2'
            }`}
          >
            {side.banished ? 'Banido' : 'Sobrevive'}
          </motion.div>
        )}
      </motion.div>

      {/* Nome + barra visual de Vontade {W} e dano acumulado */}
      <div className="mt-2 w-full max-w-[168px] sm:max-w-[216px]">
        <div className="flex items-center justify-between gap-1 text-[0.72rem] sm:text-[0.8rem]">
          <span className="truncate font-bold text-fg">{side.name}</span>
          <span className="flex shrink-0 items-center gap-1.5 font-bold tabular-nums text-fg-2">
            <span className="inline-flex items-center gap-0.5 text-gold-2">
              {side.totalStrength}
              <GameIcon k="S" size={12} />
            </span>
            <span className="text-fg-3">/</span>
            <span className="inline-flex items-center gap-0.5 text-fg">
              {side.totalWillpower}
              <GameIcon k="W" size={12} />
            </span>
          </span>
        </div>

        {/* Medidor segmentado de Vontade vs Dano */}
        <div className="mt-1 flex gap-1" aria-label={`Dano ${showDiceVal} de ${side.totalWillpower} vontade`}>
          {Array.from({ length: Math.max(1, side.totalWillpower) }).map((_, slotIdx) => {
            const wasPrev = slotIdx < side.prevDmg
            const isNowDamaged = beat >= 2 && slotIdx < side.finalDmg
            const isNewHit = isNowDamaged && !wasPrev
            return (
              <div
                key={slotIdx}
                className={`h-2 flex-1 rounded-[2px] border transition-all duration-300 ${
                  isNewHit
                    ? 'border-[#ff9d8f] bg-ruby shadow-[0_0_8px_rgb(211_8_47/.7)]'
                    : wasPrev
                      ? 'border-[#a63445] bg-[#8e1528]'
                      : 'border-gilt/45 bg-night-3/80'
                }`}
              />
            )
          })}
        </div>

        <p className="mt-1 text-center text-[0.68rem] tabular-nums text-fg-2 sm:text-[0.75rem]">
          {beat < 2 ? (
            side.prevDmg > 0 ? (
              <span>
                Já tem <b className="text-danger">{side.prevDmg}</b> de {side.totalWillpower} <GameIcon k="W" size={11} />
              </span>
            ) : (
              <span className="text-fg-3">
                Aguenta até {side.totalWillpower} <GameIcon k="W" size={11} />
              </span>
            )
          ) : side.prevDmg > 0 ? (
            <span>
              Dano: <b className="text-danger">{side.prevDmg} + {side.incomingDmg} = {side.finalDmg}</b> / {side.totalWillpower}{' '}
              <GameIcon k="W" size={11} />
            </span>
          ) : (
            <span>
              Dano: <b className={side.banished ? 'text-danger' : 'text-gold-2'}>{side.finalDmg}</b> / {side.totalWillpower}{' '}
              <GameIcon k="W" size={11} />
              {showOutcome && !side.banished && (
                <span className="text-fg-3"> · resta {remaining}</span>
              )}
            </span>
          )}
        </p>
      </div>

      {/* Efeitos em jogo (destacados quando ativos, ou explicados quando inativos na defesa) */}
      {side.effects.length > 0 && (
        <div className="mt-2 flex w-full max-w-[176px] flex-col gap-1.5 sm:max-w-[224px]">
          {side.effects.map((ef) => (
            <motion.div
              key={ef.id}
              data-combat-effect={ef.active ? 'active' : 'inactive'}
              initial={{ opacity: 0.5, y: 4 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: ef.active && beat <= 1 ? 1.02 : 1,
              }}
              transition={{ duration: 0.25 }}
              className={`rounded-[5px] border px-2 py-1 text-left text-[0.68rem] leading-tight sm:px-2.5 sm:py-1.5 sm:text-[0.74rem] ${
                ef.tone === 'gold'
                  ? 'border-mark/90 bg-gold/14 text-gold-2 shadow-[0_0_14px_rgb(255_217_90/.18)]'
                  : ef.tone === 'crimson'
                    ? 'border-danger/85 bg-[#521523]/70 text-[#ffd8d2] shadow-[0_0_14px_rgb(255_123_107/.2)]'
                    : 'border-line bg-night-2/90 text-fg-3'
              }`}
            >
              <div className="flex items-center gap-1 font-bold">
                <span
                  className={`inline-block h-1.5 w-1.5 shrink-0 rotate-45 ${
                    ef.tone === 'gold' ? 'bg-mark' : ef.tone === 'crimson' ? 'bg-danger' : 'bg-fg-3/60'
                  }`}
                />
                <span>
                  <HelperText text={ef.label} />
                </span>
              </div>
              <p className="mt-0.5 text-[0.65rem] text-fg-2/90 sm:text-[0.7rem]">
                <HelperText text={ef.detail} />
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Coluna central entre as duas cartas: setas cruzadas de Força {S}, emblema hexagonal e dados de dano */
function ExchangeCenter({
  attacker,
  defender,
  beat,
}: {
  attacker: SideSummary
  defender: SideSummary
  beat: number
}) {
  const showArrows = beat >= 1
  const showDice = beat >= 2
  const hasCounter = defender.card.type === 'Character'

  return (
    <div className="flex w-[74px] flex-col items-center justify-center self-center py-4 sm:w-[152px] sm:py-8">
      {/* Seta 1: Desafiante -> Alvo */}
      <motion.div
        initial={{ opacity: 0.25, x: -8 }}
        animate={{ opacity: showArrows ? 1 : 0.25, x: showArrows ? 0 : -8 }}
        transition={{ duration: 0.3, ease: [0.2, 0.7, 0.3, 1] }}
        className="flex w-full flex-col items-center gap-1"
      >
        <div className="flex items-center gap-1 rounded border border-gold/75 bg-night-2 px-1.5 py-0.5 text-[0.7rem] font-extrabold tabular-nums text-gold-2 sm:px-2.5 sm:text-[0.82rem]">
          {defender.resistVal > 0 ? (
            <span>
              {attacker.totalStrength}-{defender.resistVal}={defender.incomingDmg}
            </span>
          ) : attacker.bonusStrength > 0 ? (
            <span>
              {attacker.baseStrength}+{attacker.bonusStrength}
            </span>
          ) : (
            <span>{attacker.totalStrength}</span>
          )}
          <GameIcon k="S" size={13} />
          {showDice && defender.incomingDmg > 0 && (
            <span className="ml-0.5 hidden sm:inline-flex">
              <DamageDie value={Math.min(6, defender.incomingDmg)} size="sm" animateRoll={beat === 2} />
            </span>
          )}
        </div>
        <svg viewBox="0 0 120 18" className="h-3.5 w-full text-gold sm:h-4" aria-hidden>
          <line x1="6" y1="9" x2="102" y2="9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M98 3 L114 9 L98 15 L102 9 Z" fill="currentColor" />
        </svg>
      </motion.div>

      {/* Emblema hexagonal central */}
      <motion.div
        animate={beat === 1 ? { scale: [0.9, 1.16, 1] } : { scale: 1 }}
        transition={{ duration: 0.36, ease: [0.2, 0.8, 0.3, 1] }}
        className="my-2 grid h-10 w-10 place-items-center sm:my-3 sm:h-12 sm:w-12"
      >
        <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-[0_4px_10px_rgb(0_0_0/.8)]" aria-hidden>
          <path
            d="M24 3 43 14v20L24 45 5 34V14z"
            fill={beat >= 1 ? '#3a0d17' : '#131a37'}
            stroke={beat >= 1 ? '#ff7b6b' : '#e2bc62'}
            strokeWidth="2.2"
          />
          <text
            x="24"
            y="25.5"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="var(--font-display)"
            fontWeight="800"
            fontSize="13"
            fill="#f3dc9f"
          >
            VS
          </text>
        </svg>
      </motion.div>

      {/* Seta 2: Alvo -> Desafiante (dano de volta) */}
      {hasCounter ? (
        <motion.div
          initial={{ opacity: 0.25, x: 8 }}
          animate={{ opacity: showArrows ? 1 : 0.25, x: showArrows ? 0 : 8 }}
          transition={{ duration: 0.3, delay: showArrows ? 0.08 : 0, ease: [0.2, 0.7, 0.3, 1] }}
          className="flex w-full flex-col items-center gap-1"
        >
          <svg viewBox="0 0 120 18" className="h-3.5 w-full text-danger sm:h-4" aria-hidden>
            <line x1="18" y1="9" x2="114" y2="9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            <path d="M22 3 L6 9 L22 15 L18 9 Z" fill="currentColor" />
          </svg>
          <div className="flex items-center gap-1 rounded border border-danger/70 bg-[#2d0d16] px-1.5 py-0.5 text-[0.7rem] font-extrabold tabular-nums text-[#ffd2cb] sm:px-2.5 sm:text-[0.82rem]">
            {showDice && attacker.incomingDmg > 0 && (
              <span className="mr-0.5 hidden sm:inline-flex">
                <DamageDie value={Math.min(6, attacker.incomingDmg)} size="sm" animateRoll={beat === 2} />
              </span>
            )}
            <span>{attacker.incomingDmg}</span>
            <GameIcon k="S" size={13} />
          </div>
          <span className="hidden text-center text-[0.66rem] text-fg-3 sm:block">ao mesmo tempo</span>
        </motion.div>
      ) : (
        <span className="mt-1 rounded border border-line bg-night-2 px-2 py-0.5 text-center text-[0.66rem] text-fg-3">
          Sem revide
        </span>
      )}
    </div>
  )
}
