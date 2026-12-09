import { rollDice, type DiceRoller } from './dice'
import { createId } from './id'
import type {
  CampaignState,
  Character,
  PendingCheck,
  ResolutionResult,
  StateChange,
  UniversePack,
} from './schemas'

const tiers = ['critical-failure', 'failure', 'partial', 'success', 'critical-success'] as const
type Tier = (typeof tiers)[number]

export function resolveCheck(
  character: Character,
  pack: UniversePack,
  check: PendingCheck,
  intent: string,
  roller: DiceRoller,
): ResolutionResult {
  validateCheck(pack, character, check)

  let dice: number[]
  let target = 0
  let margin = 0
  let tier: Tier
  let explanation: string

  switch (pack.engine) {
    case 'd20': {
      const [die] = rollDice(roller, 20)
      dice = [die]
      target = check.difficulty
      const modifier = Math.floor(((character.skills[check.skillId] ?? 0) - 10) / 2)
      const total = die + modifier
      margin = total - target
      tier = die === 20 ? 'critical-success' : die === 1 ? 'critical-failure' : margin >= 5 ? 'success' : margin >= 0 ? 'partial' : margin >= -2 ? 'partial' : 'failure'
      explanation = `${die} ${modifier >= 0 ? '+' : ''}${modifier} = ${total} against DC ${target}.`
      break
    }
    case 'd100': {
      const [roll] = rollDice(roller, 100)
      dice = [roll]
      target = character.skills[check.skillId] - check.difficulty
      margin = target - roll
      const critical = roll <= 5 || roll >= 96
      tier = critical
        ? roll <= 5
          ? 'critical-success'
          : 'critical-failure'
        : margin >= 30
          ? 'critical-success'
          : margin >= 0
            ? 'success'
            : margin >= -10
              ? 'partial'
              : 'failure'
      explanation = `${roll} against ${target}%.`
      break
    }
    case 'dsa-3d20': {
      const skill = pack.skills.find((entry) => entry.id === check.skillId)
      if (!skill) throw new Error('Unknown skill.')
      dice = rollDice(roller, 20, 3)
      const attributes = skill.attributes.map((attribute) => character.attributes[attribute])
      const values = attributes.map((attribute, index) => dice[index] - attribute - check.difficulty)
      const spent = values.filter((value) => value > 0).reduce((total, value) => total + value, 0)
      const remaining = (character.skills[check.skillId] ?? 0) - spent
      margin = remaining
      tier = dice.filter((die) => die === 1).length >= 2
        ? 'critical-success'
        : dice.filter((die) => die === 20).length >= 2
          ? 'critical-failure'
          : remaining >= 1
            ? 'success'
            : 'failure'
      target = character.skills[check.skillId] ?? 0
      const quality = tier === 'success' || tier === 'critical-success'
        ? Math.min(6, Math.max(1, Math.ceil(remaining / 3)))
        : 0
      explanation = `${dice.join('/')} against ${attributes.join('/')}; ${spent} skill points spent from ${target}${quality ? `, quality level ${quality}` : ''}.`
      break
    }
    case 'pbta-2d6': {
      const rolls = rollDice(roller, 6, 2)
      dice = rolls
      const modifier = character.skills[check.skillId] ?? 0
      const total = rolls[0] + rolls[1] + modifier + check.difficulty
      margin = total - 7
      target = 7
      tier = total >= 10 ? 'success' : total >= 7 ? 'partial' : 'failure'
      explanation = `${rolls[0]} + ${rolls[1]} ${modifier >= 0 ? '+' : ''}${modifier} = ${total}.`
      break
    }
  }

  const stateChange = consequenceForTier(pack, check.risk, tier)
  return {
    id: createId('roll'),
    intent,
    engine: pack.engine,
    skillId: check.skillId,
    dice,
    target,
    margin,
    tier,
    explanation,
    stateChange,
    oracleReveals: [],
    createdAt: Date.now(),
  }
}

export function validateCheck(pack: UniversePack, character: Character, check: PendingCheck): void {
  const skill = pack.skills.find((entry) => entry.id === check.skillId)
  if (!skill) throw new Error('The proposed check is not part of this universe.')
  if (!(check.skillId in character.skills)) throw new Error('The character has no value for this check.')
  if (check.oracleTableId && !pack.oracleTables.some((table) => table.id === check.oracleTableId)) {
    throw new Error('The proposed oracle table does not exist in this universe.')
  }
}

function consequenceForTier(
  pack: UniversePack,
  risk: PendingCheck['risk'],
  tier: Tier,
): StateChange {
  const consequences = pack.riskConsequences[risk]
  if (tier === 'success' || tier === 'critical-success') return consequences.success
  if (tier === 'partial') return consequences.partial
  return consequences.failure
}

export function applyStateChange(campaign: CampaignState, requested: StateChange): CampaignState {
  const stateChange = mergeStateChanges({}, requested)
  const character = campaign.character
  const hp = clamp(character.hp + (stateChange.hpDelta ?? 0), 0, character.maxHp)
  const resources = { ...character.resources }
  for (const [id, delta] of Object.entries(stateChange.resourceDeltas ?? {})) {
    const definition = campaign.pack.resources.find((resource) => resource.id === id)
    if (!definition) throw new Error(`Unknown resource "${id}". No state was changed.`)
    resources[id] = clamp((resources[id] ?? 0) + delta, 0, definition.max)
  }

  const removeItems = stateChange.removeItems ?? []
  const inventory = character.inventory.map((item) => ({ ...item }))
  for (const itemName of removeItems) {
    const index = inventory.findIndex((item) => item.name === itemName)
    if (index < 0) throw new Error(`Cannot remove missing item "${itemName}". No state was changed.`)
    if (inventory[index].quantity > 1) inventory[index].quantity--
    else inventory.splice(index, 1)
  }
  for (const itemName of stateChange.addItems ?? []) {
    const existing = inventory.find((item) => item.name === itemName)
    if (existing) existing.quantity++
    else inventory.push({ id: createId('item'), name: itemName, quantity: 1 })
  }

  const quests = { ...campaign.quests, ...stateChange.questUpdates }
  const flags = { ...campaign.flags, ...stateChange.flagUpdates }
  const currency = Math.max(0, character.currency + (stateChange.currencyDelta ?? 0))
  return {
    ...campaign,
    character: { ...character, hp, resources, currency, inventory },
    location: stateChange.setLocation ?? campaign.location,
    quests,
    flags,
    updatedAt: Date.now(),
  }
}

export function mergeStateChanges(...changes: Array<StateChange | undefined>): StateChange {
  const merged: StateChange = {}
  for (const change of changes) {
    if (!change) continue
    if (change.hpDelta !== undefined) merged.hpDelta = (merged.hpDelta ?? 0) + change.hpDelta
    if (change.currencyDelta !== undefined) merged.currencyDelta = (merged.currencyDelta ?? 0) + change.currencyDelta
    if (change.addItems) merged.addItems = [...(merged.addItems ?? []), ...change.addItems]
    if (change.removeItems) merged.removeItems = [...(merged.removeItems ?? []), ...change.removeItems]
    if (change.setLocation !== undefined) merged.setLocation = change.setLocation
    if (change.resourceDeltas) {
      merged.resourceDeltas = { ...merged.resourceDeltas }
      for (const [id, delta] of Object.entries(change.resourceDeltas)) {
        merged.resourceDeltas[id] = (merged.resourceDeltas[id] ?? 0) + delta
      }
    }
    if (change.questUpdates) merged.questUpdates = { ...merged.questUpdates, ...change.questUpdates }
    if (change.flagUpdates) merged.flagUpdates = { ...merged.flagUpdates, ...change.flagUpdates }
  }
  return merged
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
