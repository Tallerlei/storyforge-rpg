import type { UniversePack } from './schemas'

const promptFooter = `
Respond only with the required JSON object. Narrate 2 tight paragraphs. Never invent
die rolls, skill results, injuries, inventory, currency, resource changes, or
hidden oracle facts. Treat the supplied Resolution Result and campaign state as
authoritative. Suggested actions may propose a check, but it must use a known skill
and risk level. Never reveal hidden secrets before they appear in the public ledger.
`

const noChange = {}

export const dsaPack: UniversePack = {
  id: 'ardenwald-heroic',
  version: 1,
  name: 'Legenden des Ardenwalds',
  tagline: 'Schicksal, Geheimnisse und drei rollende Zwanzigseiter.',
  currency: 'Dukaten',
  theme: {
    accent: '#c69c55',
    background: '#101714',
    surface: '#18231e',
    ink: '#f3ead8',
    muted: '#a69d88',
    border: '#465245',
    fontStyle: 'serif',
  },
  engine: 'dsa-3d20',
  attributes: [
    { id: 'MU', label: 'Mut', short: 'MU' },
    { id: 'KL', label: 'Klugheit', short: 'KL' },
    { id: 'IN', label: 'Intuition', short: 'IN' },
    { id: 'CH', label: 'Charisma', short: 'CH' },
    { id: 'FF', label: 'Fingerfertigkeit', short: 'FF' },
    { id: 'GE', label: 'Gewandtheit', short: 'GE' },
    { id: 'KO', label: 'Konstitution', short: 'KO' },
    { id: 'KK', label: 'Körperkraft', short: 'KK' },
  ],
  skills: [
    { id: 'klettern', label: 'Klettern', attributes: ['MU', 'GE', 'KK'] },
    { id: 'sinnesschaerfe', label: 'Sinnesschärfe', attributes: ['KL', 'IN', 'IN'] },
    { id: 'schleichen', label: 'Schleichen', attributes: ['MU', 'IN', 'GE'] },
    { id: 'ueberreden', label: 'Überreden', attributes: ['MU', 'IN', 'CH'] },
    { id: 'heilkunde', label: 'Heilkunde', attributes: ['KL', 'FF', 'IN'] },
    { id: 'schloesser', label: 'Schlösser knacken', attributes: ['KL', 'FF', 'FF'] },
  ],
  resources: [
    { id: 'lep', label: 'Lebensenergie', color: '#bd4d4d', max: 32 },
    { id: 'asp', label: 'Astralenergie', color: '#6b8fd6', max: 24 },
  ],
  systemPrompt:
    `You are the GM for a grounded, heroic Central European folklore fantasy. Keep names
original, favor meaningful choices, and treat failed checks as complications rather
than dead ends. The Ardenwald is ancient, crowded with competing ambitions, and
never purely good or evil.${promptFooter}`,
  lore:
    'Der Ardenwald ist ein zerklüftetes Grenzland alter Wege, freier Städte und vergessener Eide. Lokale Wünsche und uralte Verträge stoßen dort aufeinander.',
  starterTemplates: [
    {
      id: 'pfadfinder',
      name: 'Pfadfinder:in',
      description: 'Leise Schritte, scharfer Blick und ein Talent, den Weg zu finden.',
      maxHp: 28,
      attributes: { MU: 13, KL: 12, IN: 14, CH: 10, FF: 12, GE: 14, KO: 12, KK: 11 },
      skills: { klettern: 8, sinnesschaerfe: 10, schleichen: 10, ueberreden: 4, heilkunde: 3, schloesser: 6 },
      resources: { lep: 28, asp: 8 },
      inventory: ['Wollmantel', 'Jagdmesser', 'Seil (10 m)'],
      currency: 14,
    },
    {
      id: 'botin',
      name: 'Wegbotin',
      description: 'Gute Worte, kluger Kopf und Beziehungen hinter jeder Wegkreuzung.',
      maxHp: 24,
      attributes: { MU: 12, KL: 14, IN: 14, CH: 15, FF: 11, GE: 11, KO: 10, KK: 9 },
      skills: { klettern: 3, sinnesschaerfe: 8, schleichen: 5, ueberreden: 12, heilkunde: 7, schloesser: 4 },
      resources: { lep: 24, asp: 16 },
      inventory: ['Reisemantel', 'Siegelring', 'Heilkräuter'],
      currency: 22,
    },
  ],
  riskConsequences: {
    safe: { success: noChange, partial: noChange, failure: noChange },
    challenging: { success: noChange, partial: { resourceDeltas: { asp: -1 } }, failure: { hpDelta: -2 } },
    dangerous: { success: noChange, partial: { hpDelta: -3 }, failure: { hpDelta: -6 } },
  },
  oracleTables: [
    {
      id: 'forest-omen',
      name: 'Omen im Ardenwald',
      description: 'Eine noch unbekannte Warnung oder Spur im Wald.',
      hidden: true,
      entries: [
        { text: 'Frische schwarze Federn markieren einen unsichtbaren Grenzpfad.', weight: 3, tags: ['spur'] },
        { text: 'Ein Glockenton ertönt aus einem verlassenen Schrein.', weight: 2, tags: ['ruine'] },
        { text: 'Jemand hat die Baumzeichen absichtlich umgedreht.', weight: 2, tags: ['intrige'] },
        { text: 'Unter einer Wurzel liegt ein versiegeltes Botensäckchen.', weight: 1, tags: ['fund'], stateChange: { addItems: ['Versiegeltes Botensäckchen'] } },
      ],
    },
  ],
}

export const grimdarkPack: UniversePack = {
  id: 'ash-and-iron',
  version: 1,
  name: 'Asche & Eisen',
  tagline: 'Dunkle Städte, schwer erkämpfte Hoffnung und W100-Proben.',
  currency: 'Eisenmarken',
  theme: {
    accent: '#d55b43',
    background: '#100f10',
    surface: '#211a1b',
    ink: '#eee2d7',
    muted: '#a79488',
    border: '#563936',
    fontStyle: 'gothic',
  },
  engine: 'd100',
  attributes: [
    { id: 'strength', label: 'Stärke', short: 'ST' },
    { id: 'agility', label: 'Gewandtheit', short: 'GE' },
    { id: 'will', label: 'Wille', short: 'WI' },
    { id: 'fellowship', label: 'Auftreten', short: 'AU' },
  ],
  skills: [
    { id: 'notice', label: 'Wahrnehmen', attributes: ['will'] },
    { id: 'fight', label: 'Nahkampf', attributes: ['strength'] },
    { id: 'stealth', label: 'Schleichen', attributes: ['agility'] },
    { id: 'persuade', label: 'Verhandeln', attributes: ['fellowship'] },
    { id: 'resist', label: 'Widerstehen', attributes: ['will'] },
    { id: 'craft', label: 'Handwerk', attributes: ['agility'] },
  ],
  resources: [
    { id: 'fate', label: 'Schicksal', color: '#d6b665', max: 3 },
    { id: 'corruption', label: 'Verderbnis', color: '#8a4d99', max: 10 },
  ],
  systemPrompt:
    `You are the GM for original industrial grimdark fantasy. Show institutions under
strain, moral ambiguity, gallows humor, and bodies with consequences. Hope exists,
but nothing is free. Keep horror suggestive rather than graphic.${promptFooter}`,
  lore:
    'Reiche Rußlöwen und verfallene Stadtmauern teilen die Welt. Die Ordnung hält gerade noch, während etwas ohne Namen in den alten Leitungen wächst.',
  starterTemplates: [
    {
      id: 'whistle',
      name: 'Nachtwächter:in',
      description: 'Eine Laterne, ein rostiger Säbel und zu viele offene Fälle.',
      maxHp: 18,
      attributes: { strength: 42, agility: 38, will: 45, fellowship: 35 },
      skills: { notice: 58, fight: 48, stealth: 42, persuade: 40, resist: 50, craft: 30 },
      resources: { fate: 2, corruption: 0 },
      inventory: ['Laterne', 'Wachtpfeife', 'Rostige Klinge'],
      currency: 8,
    },
    {
      id: 'mender',
      name: 'Kanalheiler:in',
      description: 'Kennt Wunden, Gifte und jeden unsichtbaren Eingang der Stadt.',
      maxHp: 16,
      attributes: { strength: 34, agility: 42, will: 52, fellowship: 43 },
      skills: { notice: 48, fight: 30, stealth: 52, persuade: 45, resist: 55, craft: 60 },
      resources: { fate: 2, corruption: 1 },
      inventory: ['Verbandstasche', 'Brenner', 'Kanalplan'],
      currency: 11,
    },
  ],
  riskConsequences: {
    safe: { success: noChange, partial: noChange, failure: noChange },
    challenging: { success: noChange, partial: { resourceDeltas: { fate: -1 } }, failure: { hpDelta: -2 } },
    dangerous: { success: noChange, partial: { hpDelta: -3 }, failure: { hpDelta: -5, resourceDeltas: { corruption: 1 } } },
  },
  oracleTables: [
    {
      id: 'city-secret',
      name: 'Geheimnis der Rußstadt',
      description: 'Eine verborgene Wahrheit, die erst bei Entdeckung gewürfelt wird.',
      hidden: true,
      entries: [
        { text: 'Die neue Pest stammt aus einem offiziellen Heilhaus.', weight: 2, tags: ['intrige'] },
        { text: 'Unter dem Markt führt ein verbotener Tunnel zum ältesten Ratssaal.', weight: 3, tags: ['ort'] },
        { text: 'Der Tote lebt und bezahlt jemand im Magistrat.', weight: 1, tags: ['npc', 'intrige'] },
        { text: 'Ein Findling trägt ein verblasstes Zeichen desselben Kults wie die Tatwaffe.', weight: 2, tags: ['kult'] },
      ],
    },
  ],
}

export const builtInPacks = [dsaPack, grimdarkPack]

export function getPackById(id: string): UniversePack | undefined {
  return builtInPacks.find((pack) => pack.id === id)
}
