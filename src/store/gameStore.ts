import { create } from 'zustand'
import { createCampaign } from '../domain/campaign'
import { createId } from '../domain/id'
import type { CampaignState, CharacterTemplate, PendingCheck, UniversePack } from '../domain/schemas'
import {
  completeActionWithoutCheck,
  continuePendingNarration,
  createOpening,
  planFreeAction,
  refreshSummary,
  resolvePendingCheck,
  stageCheck,
} from '../services/game/orchestrator'
import { campaignRepository } from '../services/persistence/database'
import {
  loadProviderSettings,
  saveProviderSettings,
  type ProviderSettings,
} from '../services/persistence/settings'

interface GameStore {
  campaign: CampaignState | null
  campaigns: CampaignState[]
  initialized: boolean
  settings: ProviderSettings
  busy: boolean
  error: string | null
  notice: string | null
  initialize: () => Promise<void>
  createCampaign: (name: string, characterName: string, pack: UniversePack, template: CharacterTemplate) => Promise<void>
  retryOpening: () => Promise<void>
  loadCampaign: (id: string) => Promise<void>
  closeCampaign: () => void
  renameCampaign: (id: string, name: string) => Promise<void>
  duplicateCampaign: (id: string) => Promise<void>
  deleteCampaign: (id: string) => Promise<void>
  saveCampaign: () => Promise<void>
  updateSettings: (settings: ProviderSettings) => void
  chooseAction: (label: string, check: PendingCheck | null) => Promise<void>
  sendFreeText: (text: string) => Promise<void>
  rollPendingCheck: () => Promise<void>
  retryPendingNarration: () => Promise<void>
  clearError: () => void
}

export const useGameStore = create<GameStore>((set, get) => ({
  campaign: null,
  campaigns: [],
  initialized: false,
  settings: loadProviderSettings(),
  busy: false,
  error: null,
  notice: null,
  async initialize() {
    try {
      const campaigns = await campaignRepository.list()
      set({ campaigns })
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ initialized: true })
    }
  },
  async createCampaign(name, characterName, pack, template) {
    set({ busy: true, error: null, notice: null })
    try {
      let campaign = createCampaign(name, characterName, pack, template)
      await campaignRepository.save(campaign)
      set({ campaign, campaigns: [campaign, ...get().campaigns] })
      campaign = await createOpening(campaign, get().settings)
      await campaignRepository.save(campaign)
      set((state) => ({
        campaign,
        campaigns: state.campaigns.map((entry) => (entry.id === campaign.id ? campaign : entry)),
      }))
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  async retryOpening() {
    const campaign = get().campaign
    if (!campaign || campaign.turns.length > 0) return
    set({ busy: true, error: null, notice: null })
    try {
      const next = await createOpening(campaign, get().settings)
      await campaignRepository.save(next)
      set({ campaign: next })
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  async loadCampaign(id) {
    set({ busy: true, error: null })
    try {
      const campaign = await campaignRepository.get(id)
      if (!campaign) throw new Error('This campaign no longer exists.')
      set({ campaign })
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  closeCampaign: () => set({ campaign: null, error: null }),
  async renameCampaign(id, name) {
    const campaign = get().campaigns.find((entry) => entry.id === id)
    if (!campaign || !name.trim()) return
    const renamed = { ...campaign, name: name.trim(), updatedAt: Date.now() }
    try {
      await campaignRepository.save(renamed)
      set((state) => ({
        campaigns: state.campaigns.map((entry) => (entry.id === id ? renamed : entry)),
        campaign: state.campaign?.id === id ? renamed : state.campaign,
      }))
    } catch (error) {
      set({ error: messageFrom(error) })
    }
  },
  async duplicateCampaign(id) {
    const source = get().campaigns.find((entry) => entry.id === id)
    if (!source) return
    const duplicate = {
      ...source,
      id: createId('campaign'),
      name: `${source.name} (Kopie)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pendingCheck: null,
      pendingResolution: null,
    }
    try {
      await campaignRepository.save(duplicate)
      set((state) => ({ campaigns: [duplicate, ...state.campaigns] }))
    } catch (error) {
      set({ error: messageFrom(error) })
    }
  },
  async deleteCampaign(id) {
    try {
      await campaignRepository.remove(id)
      set((state) => ({
        campaigns: state.campaigns.filter((entry) => entry.id !== id),
        campaign: state.campaign?.id === id ? null : state.campaign,
      }))
    } catch (error) {
      set({ error: messageFrom(error) })
    }
  },
  async saveCampaign() {
    const campaign = get().campaign
    if (!campaign) return
    try {
      await campaignRepository.save(campaign)
      set((state) => ({
        campaigns: state.campaigns.map((entry) => (entry.id === campaign.id ? campaign : entry)),
      }))
    } catch (error) {
      set({ error: messageFrom(error) })
    }
  },
  updateSettings(settings) {
    saveProviderSettings(settings)
    set({ settings, notice: 'Einstellungen gespeichert.' })
  },
  async chooseAction(label, check) {
    const campaign = get().campaign
    if (!campaign) return
    set({ busy: true, error: null, notice: null })
    try {
      const next = check
        ? stageCheck(campaign, check, label)
        : await completeActionWithoutCheck(campaign, label, get().settings)
      await campaignRepository.save(next)
      set({ campaign: next })
      if (!next.pendingCheck && !next.pendingResolution) {
        try {
          const summarized = await refreshSummary(next, get().settings)
          await campaignRepository.save(summarized)
          set({ campaign: summarized })
        } catch (error) {
          set({ notice: `Die Runde wurde gespeichert. Zusammenfassung fehlgeschlagen: ${messageFrom(error)}` })
        }
      }
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  async sendFreeText(text) {
    const campaign = get().campaign
    if (!campaign || !text.trim()) return
    set({ busy: true, error: null, notice: null })
    try {
      const next = await planFreeAction(campaign, text.trim(), get().settings)
      await campaignRepository.save(next)
      set({ campaign: next })
      if (!next.pendingCheck) {
        try {
          const summarized = await refreshSummary(next, get().settings)
          await campaignRepository.save(summarized)
          set({ campaign: summarized })
        } catch (error) {
          set({ notice: `Die Runde wurde gespeichert. Zusammenfassung fehlgeschlagen: ${messageFrom(error)}` })
        }
      }
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  async rollPendingCheck() {
    const campaign = get().campaign
    if (!campaign?.pendingCheck) return
    set({ busy: true, error: null, notice: null })
    try {
      let next = resolvePendingCheck(campaign)
      await campaignRepository.save(next)
      set({ campaign: next })
      next = await continuePendingNarration(next, get().settings)
      await campaignRepository.save(next)
      set({ campaign: next })
      try {
        next = await refreshSummary(next, get().settings)
        await campaignRepository.save(next)
        set({ campaign: next })
      } catch (error) {
        set({ notice: `Die Runde wurde gespeichert. Zusammenfassung fehlgeschlagen: ${messageFrom(error)}` })
      }
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  async retryPendingNarration() {
    const campaign = get().campaign
    if (!campaign?.pendingResolution) return
    set({ busy: true, error: null, notice: null })
    try {
      const next = await continuePendingNarration(campaign, get().settings)
      await campaignRepository.save(next)
      set({ campaign: next })
      try {
        const summarized = await refreshSummary(next, get().settings)
        await campaignRepository.save(summarized)
        set({ campaign: summarized })
      } catch (error) {
        set({ notice: `Die Runde wurde gespeichert. Zusammenfassung fehlgeschlagen: ${messageFrom(error)}` })
      }
    } catch (error) {
      set({ error: messageFrom(error) })
    } finally {
      set({ busy: false })
    }
  },
  clearError: () => set({ error: null }),
}))

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}
