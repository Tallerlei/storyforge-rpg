import type { CampaignState, ResolutionResult } from '../../domain/schemas'

export interface NarrationInput {
  campaign: CampaignState
  playerText: string
  resolution?: ResolutionResult
  opening: boolean
}

export function buildNarrationPrompt(input: NarrationInput): string {
  const { campaign, playerText, resolution, opening } = input
  const recentTurns = campaign.turns.slice(-8).map((turn) => ({
    playerText: turn.playerText,
    resolution: turn.resolution
      ? {
          tier: turn.resolution.tier,
          explanation: turn.resolution.explanation,
          oracleReveals: turn.resolution.oracleReveals,
        }
      : undefined,
    narrative: turn.narrative,
  }))
  const publicState = {
    character: campaign.character,
    location: campaign.location,
    quests: campaign.quests,
    flags: campaign.flags,
    publicLedger: campaign.entities.filter((entity) => entity.public),
    summary: campaign.summary,
    recentTurns,
  }

  return [
    campaign.pack.systemPrompt,
    `\nLORE:\n${campaign.pack.lore}`,
    `\nKNOWN RULES:\n${JSON.stringify({
      engine: campaign.pack.engine,
      skills: campaign.pack.skills,
      resources: campaign.pack.resources,
      currency: campaign.pack.currency,
      oracleTables: campaign.pack.oracleTables.map(({ id, name }) => ({ id, name })),
    })}`,
    `\nAUTHORITATIVE PUBLIC GAME STATE:\n${JSON.stringify(publicState)}`,
    `\nPLAYER INTENT:\n${opening ? 'Open the campaign and establish the first meaningful choice.' : playerText}`,
    resolution
      ? `\nAUTHORITATIVE RESOLUTION RESULT (do not calculate or override):\n${JSON.stringify(resolution)}`
      : '\nNo check has been rolled yet.',
    `\nOUTPUT JSON:\n{"narrative":"2 tight atmospheric paragraphs","suggestedActions":[{"label":"...","check":null}]}
Each check, if present, must use a known skill, difficulty integer, risk from safe/challenging/dangerous, a short narrativeReason, and optionally a known oracleTableId. The response may not contain state changes, dice, hidden facts, or fields beyond this schema.`,
  ].join('\n')
}

export function buildIntentPrompt(campaign: CampaignState, playerText: string): string {
  return [
    campaign.pack.systemPrompt,
    '\nThe player has entered free text. Decide whether a check is needed, but do not roll, narrate, or mutate state.',
    `\nKNOWN SKILLS:\n${JSON.stringify(campaign.pack.skills)}`,
    `\nORACLE TABLE NAMES (do not reveal entries):\n${JSON.stringify(campaign.pack.oracleTables.map(({ id, name }) => ({ id, name })))}`,
    `\nCURRENT PUBLIC STATE:\n${JSON.stringify({
      location: campaign.location,
      character: campaign.character,
      summary: campaign.summary,
      publicLedger: campaign.entities.filter((entity) => entity.public),
    })}`,
    `\nPLAYER INTENT:\n${playerText}`,
    '\nReturn exactly one of {"check":null} or {"check":{"skillId":"known skill id","label":"...","difficulty":0,"risk":"safe|challenging|dangerous","narrativeReason":"...","oracleTableId":"known id or omit"}}.',
  ].join('\n')
}
