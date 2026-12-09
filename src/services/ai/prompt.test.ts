import { describe, expect, it } from 'vitest'
import { createCampaign } from '../../domain/campaign'
import { dsaPack } from '../../domain/packs'
import { buildIntentPrompt, buildNarrationPrompt } from './prompt'

describe('GM prompts', () => {
  it('never includes hidden oracle entries or private ledger entities', () => {
    const campaign = createCampaign('Test', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    campaign.entities = [
      { id: 'secret', kind: 'fact', name: 'Hidden', status: 'Die Priesterin ist der Verräter.', tags: [], public: false },
      { id: 'public', kind: 'npc', name: 'Guard', status: 'Skeptisch.', tags: [], public: true },
    ]
    const prompt = buildNarrationPrompt({
      campaign,
      playerText: 'Öffne die Tür.',
      opening: false,
    })
    expect(prompt).not.toContain('Die Priesterin ist der Verräter.')
    expect(prompt).not.toContain(dsaPack.oracleTables[0].entries[0].text)
    expect(prompt).toContain('Guard')
    expect(prompt).toContain(dsaPack.oracleTables[0].id)
  })

  it('does not expose oracle entry text during intent planning', () => {
    const campaign = createCampaign('Test', 'Mira', dsaPack, dsaPack.starterTemplates[0])
    const prompt = buildIntentPrompt(campaign, 'Suche nach Spuren.')
    expect(prompt).toContain('forest-omen')
    expect(prompt).not.toContain(dsaPack.oracleTables[0].entries[0].text)
  })
})
