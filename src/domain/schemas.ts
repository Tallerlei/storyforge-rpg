import { z } from 'zod'

export const engineIdSchema = z.enum(['d20', 'dsa-3d20', 'd100', 'pbta-2d6'])

export const stateChangeSchema = z
  .object({
    hpDelta: z.number().int().min(-100).max(100).optional(),
    resourceDeltas: z.record(z.string().min(1), z.number().int().min(-100).max(100)).optional(),
    currencyDelta: z.number().int().min(-10_000).max(10_000).optional(),
    addItems: z.array(z.string().min(1).max(80)).max(20).optional(),
    removeItems: z.array(z.string().min(1).max(80)).max(20).optional(),
    setLocation: z.string().min(1).max(120).optional(),
    questUpdates: z.record(z.string().min(1), z.enum(['active', 'complete', 'failed'])).optional(),
    flagUpdates: z.record(z.string().min(1), z.boolean()).optional(),
  })
  .strict()

export const oracleEntrySchema = z
  .object({
    text: z.string().min(1).max(240),
    weight: z.number().positive().max(100).default(1),
    tags: z.array(z.string().min(1).max(40)).max(8).default([]),
    stateChange: stateChangeSchema.optional(),
  })
  .strict()

export const oracleTableSchema = z
  .object({
    id: z.string().min(1).max(80),
    name: z.string().min(1).max(100),
    description: z.string().max(300),
    hidden: z.boolean().default(true),
    entries: z.array(oracleEntrySchema).min(2).max(100),
  })
  .strict()

const attributeSchema = z.object({
  id: z.string().min(1).max(20),
  label: z.string().min(1).max(50),
  short: z.string().min(1).max(8),
})

const skillSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(80),
  attributes: z.array(z.string().min(1).max(20)).min(1).max(3),
})

const resourceSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  max: z.number().int().positive().max(999),
})

const riskConsequenceSchema = z.object({
  success: stateChangeSchema,
  partial: stateChangeSchema,
  failure: stateChangeSchema,
})

export const characterTemplateSchema = z
  .object({
    id: z.string().min(1).max(60),
    name: z.string().min(1).max(80),
    description: z.string().min(1).max(300),
    maxHp: z.number().int().min(1).max(999),
    attributes: z.record(z.string().min(1), z.number().int().min(-5).max(100)),
    skills: z.record(z.string().min(1), z.number().int().min(0).max(100)),
    resources: z.record(z.string().min(1), z.number().int().min(0).max(999)),
    inventory: z.array(z.string().min(1).max(80)).max(50),
    currency: z.number().int().min(0).max(100_000),
  })
  .strict()

export const universePackSchema = z
  .object({
    id: z.string().min(1).max(80),
    version: z.literal(1),
    name: z.string().min(1).max(100),
    tagline: z.string().min(1).max(160),
    currency: z.string().min(1).max(40),
    theme: z
      .object({
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        surface: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        ink: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        muted: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        border: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        fontStyle: z.enum(['serif', 'gothic', 'modern', 'mono']),
      })
      .strict(),
    engine: engineIdSchema,
    attributes: z.array(attributeSchema).min(1).max(20),
    skills: z.array(skillSchema).min(1).max(100),
    resources: z.array(resourceSchema).max(12),
    systemPrompt: z.string().min(80).max(8_000),
    lore: z.string().min(40).max(8_000),
    starterTemplates: z.array(characterTemplateSchema).min(1).max(12),
    riskConsequences: z
      .object({
        safe: riskConsequenceSchema,
        challenging: riskConsequenceSchema,
        dangerous: riskConsequenceSchema,
      })
      .strict(),
    oracleTables: z.array(oracleTableSchema).max(30),
  })
  .strict()

export const itemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1).max(80),
    quantity: z.number().int().positive().max(999).default(1),
  })
  .strict()

export const characterSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    archetype: z.string().min(1).max(80),
    hp: z.number().int().min(0).max(999),
    maxHp: z.number().int().min(1).max(999),
    attributes: z.record(z.string().min(1), z.number().int().min(-5).max(100)),
    skills: z.record(z.string().min(1), z.number().int().min(0).max(100)),
    resources: z.record(z.string().min(1), z.number().int().min(0).max(999)),
    currency: z.number().int().min(0).max(100_000),
    inventory: z.array(itemSchema).max(100),
  })
  .strict()

export const pendingCheckSchema = z
  .object({
    skillId: z.string().min(1).max(60),
    label: z.string().min(1).max(100),
    difficulty: z.number().int().min(-20).max(40),
    risk: z.enum(['safe', 'challenging', 'dangerous']),
    narrativeReason: z.string().min(1).max(300),
    oracleTableId: z.string().min(1).max(80).optional(),
  })
  .strict()

export const resolutionSchema = z
  .object({
    id: z.string().min(1),
    intent: z.string().min(1).max(600),
    engine: engineIdSchema,
    skillId: z.string().min(1).max(60).optional(),
    dice: z.array(z.number().int().min(1).max(100)).max(6),
    target: z.number().int().min(-100).max(200).optional(),
    margin: z.number().int().min(-200).max(200),
    tier: z.enum(['critical-success', 'success', 'partial', 'failure', 'critical-failure']),
    explanation: z.string().min(1).max(400),
    stateChange: stateChangeSchema,
    oracleReveals: z.array(z.string().min(1).max(300)).max(8),
    createdAt: z.number().int().nonnegative(),
  })
  .strict()

export const entitySchema = z
  .object({
    id: z.string().min(1).max(100),
    kind: z.enum(['npc', 'place', 'quest', 'faction', 'fact', 'item']),
    name: z.string().min(1).max(120),
    status: z.string().min(1).max(160),
    tags: z.array(z.string().min(1).max(40)).max(12),
    public: z.boolean(),
  })
  .strict()

export const turnSchema = z
  .object({
    id: z.string().min(1),
    playerText: z.string().min(1).max(600),
    resolution: resolutionSchema.optional(),
    narrative: z.string().min(1).max(3_000),
    suggestions: z
      .array(
        z.object({
          label: z.string().min(1).max(120),
          check: pendingCheckSchema.nullable(),
        }),
      )
      .min(2)
      .max(4),
    createdAt: z.number().int().nonnegative(),
  })
  .strict()

export const campaignStateSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1).max(120),
    createdAt: z.number().int().nonnegative(),
    updatedAt: z.number().int().nonnegative(),
    pack: universePackSchema,
    character: characterSchema,
    location: z.string().min(1).max(120),
    quests: z.record(z.string().min(1), z.enum(['active', 'complete', 'failed'])),
    flags: z.record(z.string().min(1), z.boolean()),
    entities: z.array(entitySchema).max(500),
    turns: z.array(turnSchema).max(5_000),
    summary: z.string().max(8_000),
    summaryThroughTurn: z.number().int().min(0),
    pendingCheck: pendingCheckSchema.nullable(),
    pendingResolution: resolutionSchema.nullable(),
  })
  .strict()

export const narratorResponseSchema = z
  .object({
    narrative: z.string().min(1).max(2_200),
    suggestedActions: z
      .array(
        z.object({
          label: z.string().min(1).max(120),
          check: pendingCheckSchema.nullable(),
        }),
      )
      .min(2)
      .max(4),
  })
  .strict()

export type StateChange = z.infer<typeof stateChangeSchema>
export type UniversePack = z.infer<typeof universePackSchema>
export type CharacterTemplate = z.infer<typeof characterTemplateSchema>
export type Character = z.infer<typeof characterSchema>
export type PendingCheck = z.infer<typeof pendingCheckSchema>
export type ResolutionResult = z.infer<typeof resolutionSchema>
export type CampaignState = z.infer<typeof campaignStateSchema>
export type NarratorResponse = z.infer<typeof narratorResponseSchema>
export type Entity = z.infer<typeof entitySchema>
export type OracleTable = z.infer<typeof oracleTableSchema>
