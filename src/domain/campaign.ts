import { createId } from './id'
import {
  campaignStateSchema,
  type CampaignState,
  type CharacterTemplate,
  type UniversePack,
} from './schemas'

export function createCampaign(
  name: string,
  characterName: string,
  pack: UniversePack,
  template: CharacterTemplate,
): CampaignState {
  const now = Date.now()
  return campaignStateSchema.parse({
    id: createId('campaign'),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
    pack,
    character: {
      name: characterName.trim(),
      archetype: template.name,
      hp: template.maxHp,
      maxHp: template.maxHp,
      attributes: template.attributes,
      skills: template.skills,
      resources: template.resources,
      currency: template.currency,
      inventory: template.inventory.map((item) => ({
        id: createId('item'),
        name: item,
        quantity: 1,
      })),
    },
    location: 'Am Rand der bekannten Welt',
    quests: {},
    flags: {},
    entities: [],
    turns: [],
    summary: 'Die Geschichte beginnt.',
    summaryThroughTurn: 0,
    pendingCheck: null,
    pendingResolution: null,
  })
}
