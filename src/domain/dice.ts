export type DiceRoller = (sides: number) => number

export const secureDice: DiceRoller = (sides) => {
  if (!Number.isInteger(sides) || sides < 2 || sides > 100) {
    throw new Error('Dice must have between 2 and 100 sides.')
  }
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure browser randomness is unavailable.')
  }

  const range = 2 ** 32
  const limit = range - (range % sides)
  const values = new Uint32Array(1)
  do {
    crypto.getRandomValues(values)
  } while (values[0] >= limit)
  return (values[0] % sides) + 1
}

export function rollDice(roller: DiceRoller, sides: number, count = 1): number[] {
  return Array.from({ length: count }, () => roller(sides))
}
