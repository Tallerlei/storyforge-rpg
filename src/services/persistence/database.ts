import Dexie, { type EntityTable } from 'dexie'
import { campaignStateSchema, universePackSchema, type CampaignState, type UniversePack } from '../../domain/schemas'

class StoryforgeDatabase extends Dexie {
  campaigns!: EntityTable<CampaignState, 'id'>
  packs!: EntityTable<UniversePack, 'id'>

  constructor() {
    super('storyforge-rpg')
    this.version(1).stores({
      campaigns: 'id, updatedAt, name',
      packs: 'id, name',
    })
  }
}

const db = new StoryforgeDatabase()

export const campaignRepository = {
  async list(): Promise<CampaignState[]> {
    const rows = await db.campaigns.orderBy('updatedAt').reverse().toArray()
    return rows.map((row) => campaignStateSchema.parse(row))
  },
  async save(campaign: CampaignState): Promise<void> {
    await db.campaigns.put(campaignStateSchema.parse(campaign))
  },
  async get(id: string): Promise<CampaignState | undefined> {
    const campaign = await db.campaigns.get(id)
    return campaign ? campaignStateSchema.parse(campaign) : undefined
  },
  async remove(id: string): Promise<void> {
    await db.campaigns.delete(id)
  },
}

export const packRepository = {
  async list(): Promise<UniversePack[]> {
    const rows = await db.packs.toArray()
    return rows.map((row) => universePackSchema.parse(row))
  },
  async save(pack: UniversePack): Promise<void> {
    await db.packs.put(universePackSchema.parse(pack))
  },
  async remove(id: string): Promise<void> {
    await db.packs.delete(id)
  },
}
