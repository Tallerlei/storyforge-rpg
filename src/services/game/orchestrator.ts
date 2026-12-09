import { createId } from '../../domain/id'
import { applyStateChange, mergeStateChanges, resolveCheck, validateCheck } from '../../domain/engine'
import { resolveOracle } from '../../domain/oracle'
import { secureDice } from '../../domain/dice'
import {
  campaignStateSchema,
  type CampaignState,
  type NarratorResponse,
  type PendingCheck,
} from '../../domain/schemas'
import { buildIntentPrompt, buildNarrationPrompt } from '../ai/prompt'
import { requestCampaignSummary, requestCheckProposal, requestNarration } from '../ai/provider'
import type { ProviderSettings } from '../persistence/settings'

export async function createOpening(
  campaign: CampaignState,
  settings: ProviderSettings,
): Promise<CampaignState> {
  const response = await requestNarration(
    buildNarrationPrompt({
      campaign,
      playerText: 'Die Geschichte beginnt.',
      opening: true,
    }),
    settings,
  )
  return appendNarration(campaign, 'Die Geschichte beginnt.', response)
}

export function stageCheck(campaign: CampaignState, check: PendingCheck, intent: string): CampaignState {
  validateCheck(campaign.pack, campaign.character, check)
  return campaignStateSchema.parse({
    ...campaign,
    pendingCheck: { ...check, narrativeReason: `${intent}: ${check.narrativeReason}` },
    updatedAt: Date.now(),
  })
}

export async function planFreeAction(
  campaign: CampaignState,
  playerText: string,
  settings: ProviderSettings,
): Promise<CampaignState> {
  const check = await requestCheckProposal(buildIntentPrompt(campaign, playerText), settings)
  if (check) return stageCheck(campaign, check, playerText)
  return narrateTurn(campaign, playerText, settings)
}

export async function completeActionWithoutCheck(
  campaign: CampaignState,
  playerText: string,
  settings: ProviderSettings,
): Promise<CampaignState> {
  return narrateTurn(campaign, playerText, settings)
}

export function resolvePendingCheck(campaign: CampaignState): CampaignState {
  if (!campaign.pendingCheck) throw new Error('There is no pending check.')
  if (campaign.pendingResolution) throw new Error('The pending result is waiting for narration. Use Retry instead.')

  const resolution = resolveCheck(
    campaign.character,
    campaign.pack,
    campaign.pendingCheck,
    campaign.pendingCheck.narrativeReason,
    secureDice,
  )
  let resolved = applyStateChange(campaign, resolution.stateChange)

  if (campaign.pendingCheck.oracleTableId) {
    const oracle = resolveOracle(resolved.pack, campaign.pendingCheck.oracleTableId, secureDice)
    resolved = applyStateChange(resolved, oracle.stateChange)
    resolution.stateChange = mergeStateChanges(resolution.stateChange, oracle.stateChange)
    resolution.oracleReveals = [oracle.text]
    resolved.entities = [...resolved.entities, oracle.entity]
  }

  return campaignStateSchema.parse({
    ...resolved,
    pendingCheck: null,
    pendingResolution: resolution,
    updatedAt: Date.now(),
  })
}

export async function continuePendingNarration(
  campaign: CampaignState,
  settings: ProviderSettings,
): Promise<CampaignState> {
  if (!campaign.pendingResolution) {
    throw new Error('There is no locally resolved result waiting for narration.')
  }
  return narrateTurn(campaign, campaign.pendingResolution.intent, settings, campaign.pendingResolution)
}

export async function refreshSummary(
  campaign: CampaignState,
  settings: ProviderSettings,
): Promise<CampaignState> {
  const turns = campaign.turns.slice(campaign.summaryThroughTurn)
  if (turns.length < 8) return campaign
  const prompt = [
    campaign.pack.systemPrompt,
    '\nCreate a compact campaign memory from the prior summary and these authoritative turns.',
    '\nPreserve only facts present in the turns. Do not invent or reveal hidden facts.',
    `\nPRIOR SUMMARY:\n${campaign.summary}`,
    `\nNEW TURNS:\n${JSON.stringify(
      turns.map((turn) => ({
        playerText: turn.playerText,
        result: turn.resolution?.explanation,
        tier: turn.resolution?.tier,
        oracleReveals: turn.resolution?.oracleReveals,
        narrative: turn.narrative,
      })),
    )}`,
    '\nReturn {"summary":"..."}. Include active goals, NPC relationships, injuries, discovered places, and important possessions.',
  ].join('\n')
  const summary = await requestCampaignSummary(prompt, settings)
  return {
    ...campaign,
    summary,
    summaryThroughTurn: campaign.turns.length,
    updatedAt: Date.now(),
  }
}

async function narrateTurn(
  campaign: CampaignState,
  playerText: string,
  settings: ProviderSettings,
  resolution = campaign.pendingResolution ?? undefined,
): Promise<CampaignState> {
  const response = await requestNarration(
    buildNarrationPrompt({ campaign, playerText, resolution, opening: false }),
    settings,
  )
  return appendNarration(campaign, playerText, response, resolution)
}

function appendNarration(
  campaign: CampaignState,
  playerText: string,
  response: NarratorResponse,
  resolution = undefined as CampaignState['pendingResolution'] | undefined,
): CampaignState {
  for (const action of response.suggestedActions) {
    if (action.check) validateCheck(campaign.pack, campaign.character, action.check)
  }
  return campaignStateSchema.parse({
    ...campaign,
    turns: [
      ...campaign.turns,
      {
        id: createId('turn'),
        playerText,
        resolution: resolution ?? undefined,
        narrative: response.narrative,
        suggestions: response.suggestedActions,
        createdAt: Date.now(),
      },
    ],
    pendingCheck: null,
    pendingResolution: null,
    updatedAt: Date.now(),
  })
}
