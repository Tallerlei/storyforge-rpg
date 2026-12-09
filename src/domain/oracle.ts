import type { DiceRoller } from './dice'
import { createId } from './id'
import type { Entity, StateChange, UniversePack } from './schemas'

export function resolveOracle(
  pack: UniversePack,
  tableId: string,
  roller: DiceRoller,
): { text: string; stateChange: StateChange; entity: Entity } {
  const table = pack.oracleTables.find((entry) => entry.id === tableId)
  if (!table) throw new Error('Unknown oracle table.')

  const totalWeight = table.entries.reduce((sum, entry) => sum + entry.weight, 0)
  let cursor = (roller(100) / 100) * totalWeight
  const selected = table.entries.find((entry) => (cursor -= entry.weight) <= 0) ?? table.entries.at(-1)!

  return {
    text: selected.text,
    stateChange: selected.stateChange ?? {},
    entity: {
      id: createId('discovery'),
      kind: 'fact',
      name: table.name,
      status: selected.text,
      tags: selected.tags,
      public: true,
    },
  }
}
