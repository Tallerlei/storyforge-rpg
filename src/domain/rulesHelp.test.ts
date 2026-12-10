import { describe, expect, it } from 'vitest'
import { createCampaign } from './campaign'
import { dsaPack, grimdarkPack } from './packs'
import { describeCheck, describeResult, engineGuide } from './rulesHelp'

describe('rules help', () => {
  it('explains a DSA check from the actual character values', () => {
    const campaign = createCampaign('Test', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    const preview = describeCheck(dsaPack, campaign.character, {
      skillId: 'schleichen',
      label: 'Schleichen',
      difficulty: 1,
      risk: 'dangerous',
      narrativeReason: 'Die Wache dreht sich um.',
    })

    expect(preview.formula).toContain('MU 13')
    expect(preview.formula).toContain('GE 14')
    expect(preview.target).toContain('Talentwert 10')
    expect(preview.consequence).toContain('3 Lebensenergie')
  })

  it('explains d100 target chance and difficulty', () => {
    const campaign = createCampaign('Test', 'Vera', grimdarkPack, grimdarkPack.starterTemplates[0])
    const preview = describeCheck(grimdarkPack, campaign.character, {
      skillId: 'notice',
      label: 'Wahrnehmen',
      difficulty: 8,
      risk: 'safe',
      narrativeReason: 'Im Schatten bewegt sich etwas.',
    })

    expect(preview.formula).toBe('W100 ≤ 50')
    expect(preview.chance).toBe('50% Grundchance')
  })

  it('has a complete in-world guide for each supported engine', () => {
    expect(engineGuide(dsaPack).steps).toHaveLength(3)
    expect(engineGuide(grimdarkPack).hint).toContain('kritisch')
    expect(engineGuide({ ...dsaPack, engine: 'd20' }).title).toBe('W20-Proben')
    expect(engineGuide({ ...dsaPack, engine: 'pbta-2d6' }).title).toBe('2W6 + Wert')
  })

  it('describes an already-authoritative roll without recalculating it', () => {
    const explanation = describeResult({
      id: 'roll_test',
      intent: 'Suchen',
      engine: 'd100',
      skillId: 'notice',
      dice: [64],
      target: 58,
      margin: -6,
      tier: 'partial',
      explanation: '64 against 58%.',
      stateChange: {},
      oracleReveals: [],
      createdAt: 0,
    })

    expect(explanation).toContain('W100 zeigt 64')
    expect(explanation).toContain('6 darunter')
  })
})
