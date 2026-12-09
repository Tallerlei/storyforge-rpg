import { describe, expect, it, vi } from 'vitest'
import { createCampaign } from './campaign'
import { applyStateChange, resolveCheck } from './engine'
import { dsaPack, grimdarkPack } from './packs'
import { resolveOracle } from './oracle'

function dice(...values: number[]) {
  const roller = vi.fn<(sides: number) => number>()
  values.forEach((value) => roller.mockReturnValueOnce(value))
  return roller
}

describe('resolution engine', () => {
  it('resolves DSA 3d20 checks from three secure rolls', () => {
    const campaign = createCampaign('Probe', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    const result = resolveCheck(
      campaign.character,
      dsaPack,
      {
        skillId: 'schleichen',
        label: 'Vorbeischleichen',
        difficulty: 0,
        risk: 'challenging',
        narrativeReason: 'Die Wache darf nichts hören.',
      },
      'Schleiche vorbei',
      dice(5, 8, 10),
    )
    expect(result.dice).toEqual([5, 8, 10])
    expect(result.tier).toBe('success')
    expect(result.engine).toBe('dsa-3d20')
  })

  it('treats a double one as critical success and a double twenty as critical failure', () => {
    const campaign = createCampaign('Probe', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    const check = {
      skillId: 'schleichen',
      label: 'Vorbeischleichen',
      difficulty: 0,
      risk: 'safe',
      narrativeReason: 'Schnell.',
    } as const
    expect(resolveCheck(campaign.character, dsaPack, check, 'Los', dice(1, 1, 18)).tier).toBe('critical-success')
    expect(resolveCheck(campaign.character, dsaPack, check, 'Los', dice(20, 20, 10)).tier).toBe('critical-failure')
  })

  it('uses roll-under d100 and exposes near-miss partial outcomes', () => {
    const campaign = createCampaign('Nacht', 'Vera', grimdarkPack, grimdarkPack.starterTemplates[0])
    const result = resolveCheck(
      campaign.character,
      grimdarkPack,
      {
        skillId: 'notice',
        label: 'Die Fährte finden',
        difficulty: 0,
        risk: 'safe',
        narrativeReason: 'Schauen.',
      },
      'Suchen',
      dice(64),
    )
    expect(result.target).toBe(58)
    expect(result.tier).toBe('partial')
  })

  it('uses the 2d6 outcome bands without changing the character directly', () => {
    const pack = {
      ...dsaPack,
      engine: 'pbta-2d6' as const,
      skills: [{ id: 'flair', label: 'Flair', attributes: ['MU'] }],
    }
    const campaign = createCampaign('Test', 'Mo', pack, {
      ...pack.starterTemplates[0],
      skills: { flair: 0 },
    })
    const result = resolveCheck(
      campaign.character,
      pack,
      { skillId: 'flair', label: 'Improvisieren', difficulty: 0, risk: 'safe', narrativeReason: 'Zeit drängt.' },
      'Mach was',
      dice(4, 3),
    )
    expect(result.tier).toBe('partial')
    expect(campaign.character.hp).toBe(result.stateChange.hpDelta === undefined ? campaign.character.hp : 28)
  })

  it('applies state atomically and rejects an unknown resource', () => {
    const campaign = createCampaign('Probe', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    const changed = applyStateChange(campaign, {
      hpDelta: -3,
      addItems: ['Messingmünze'],
      currencyDelta: -4,
    })
    expect(changed.character.hp).toBe(campaign.character.hp - 3)
    expect(changed.character.currency).toBe(campaign.character.currency - 4)
    expect(changed.character.inventory.some((item) => item.name === 'Messingmünze')).toBe(true)
    expect(changed).not.toBe(campaign)
    expect(() => applyStateChange(campaign, { resourceDeltas: { unknown: 1 } })).toThrow('Unknown resource')
    expect(campaign.character.resources.unknown).toBeUndefined()
  })

  it('refuses to remove an item that is not present', () => {
    const campaign = createCampaign('Probe', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    expect(() => applyStateChange(campaign, { removeItems: ['Nicht vorhanden'] })).toThrow('missing item')
    expect(campaign.character.inventory).toEqual(
      dsaPack.starterTemplates[0].inventory.map((name) => expect.objectContaining({ name })),
    )
  })

  it('reveals and applies only the selected oracle entry', () => {
    const result = resolveOracle(grimdarkPack, 'city-secret', () => 1)
    expect(result.text).toBe(grimdarkPack.oracleTables[0].entries[0].text)
    expect(result.entity.public).toBe(true)
    expect(result.stateChange).toEqual({})
  })
})
