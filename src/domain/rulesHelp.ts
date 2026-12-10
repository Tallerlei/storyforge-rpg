import type { CampaignState, PendingCheck, ResolutionResult, StateChange, UniversePack } from './schemas'

export interface CheckPreview {
  title: string
  formula: string
  target: string
  chance?: string
  consequence: string
}

export function describeCheck(
  pack: UniversePack,
  character: CampaignState['character'],
  check: PendingCheck,
): CheckPreview {
  const skill = pack.skills.find((entry) => entry.id === check.skillId)
  const skillValue = character.skills[check.skillId] ?? 0
  const riskName = riskNames[check.risk]

  switch (pack.engine) {
    case 'd20': {
      const modifier = Math.floor((skillValue - 10) / 2)
      return {
        title: '1W20 + Modifikator gegen SG',
        formula: `W20 ${signed(modifier)} = Gesamt`,
        target: `Ziel: Schwierigkeit ${check.difficulty}`,
        chance: `Erfolg bereits ab ${Math.max(2, check.difficulty - modifier)} auf dem W20`,
        consequence: riskConsequence(pack, check),
      }
    }
    case 'dsa-3d20': {
      const attributes = skill?.attributes.map((id) => {
        const attribute = pack.attributes.find((entry) => entry.id === id)
        return `${attribute?.short ?? id} ${character.attributes[id]}`
      }) ?? []
      return {
        title: '3W20 gegen drei Eigenschaften',
        formula: `3 × W20 auf ${attributes.join(' · ')}`,
        target: `Talentwert ${skillValue}; Schwierigkeit ${difficultyLabel(check.difficulty)}`,
        consequence: `${riskName}. ${riskConsequence(pack, check)} Überwürfe verbrauchen Talentpunkte; übrig gebliebene Punkte bestimmen die Qualitätsstufe.`,
      }
    }
    case 'd100': {
      const target = skillValue - check.difficulty
      return {
        title: 'W100 unter oder gleich der Fertigkeit',
        formula: `W100 ≤ ${target}`,
        target: `${skillValue}% Fertigkeit ${difficultyLabel(check.difficulty)}`,
        chance: `${Math.max(0, Math.min(100, target))}% Grundchance`,
        consequence: riskConsequence(pack, check),
      }
    }
    case 'pbta-2d6': {
      const modifier = skillValue + check.difficulty
      return {
        title: '2W6 + Modifikator',
        formula: `2 × W6 ${signed(modifier)} = Gesamt`,
        target: '7–9: Erfolg mit Preis · 10+: voller Erfolg · 6−: Rückschlag',
        consequence: riskConsequence(pack, check),
      }
    }
  }
}

export function describeResult(
  result: ResolutionResult,
): string {
  switch (result.engine) {
    case 'd20': {
      const total = (result.target ?? 0) + result.margin
      const modifier = total - result.dice[0]
      return `Der rohe W20 (${result.dice[0]}) wurde mit ${signed(modifier)} auf ${total} modifiziert. Gegen SG ${result.target} lag das Ergebnis ${marginLabel(result.margin)}.`
    }
    case 'dsa-3d20': {
      return `Die Würfe ${result.dice.join('/')} wurden gegen die gespeicherten Eigenschaftswerte dieser Probe gewertet. Vom Talentwert ${result.target} blieben nach allen Überwürfen ${Math.max(0, result.margin)} Punkte übrig.`
    }
    case 'd100':
      return `Der W100 zeigt ${result.dice[0]}. Der wirksame Zielwert war ${result.target}%. Der Abstand beträgt ${marginLabel(result.margin)}.`
    case 'pbta-2d6': {
      const total = (result.target ?? 7) + result.margin
      const modifier = total - result.dice[0] - result.dice[1]
      return `${result.dice[0]} + ${result.dice[1]} ${signed(modifier)} ergibt ${total}. Bei 7–9 ist die Handlung gelungen, aber mit einem Preis.`
    }
  }
}

export function tierHelp(tier: ResolutionResult['tier']): { label: string; description: string } {
  return {
    'critical-success': {
      label: 'Kritischer Triumph',
      description: 'Außergewöhnliches Gelingen mit einem besonders starken Vorteil.',
    },
    success: {
      label: 'Erfolg',
      description: 'Dein Ziel gelingt wie beabsichtigt; die Engine setzt das Ergebnis fest.',
    },
    partial: {
      label: 'Erfolg mit Preis',
      description: 'Die Handlung gelingt oder kommt voran, fordert aber Zeit, Ressourcen oder eine Komplikation.',
    },
    failure: {
      label: 'Rückschlag',
      description: 'Das Ziel gelingt nicht. Die Geschichte geht trotzdem weiter – mit einer neuen Lage.',
    },
    'critical-failure': {
      label: 'Kritischer Misserfolg',
      description: 'Die Probe schlägt deutlich fehl oder löst einen schweren, aber spielbaren Nachteil aus.',
    },
  }[tier]
}

export function engineGuide(pack: UniversePack): { title: string; steps: string[]; hint: string } {
  switch (pack.engine) {
    case 'd20':
      return {
        title: 'W20-Proben',
        steps: [
          'Die App würfelt einen W20.',
          'Der Fertigkeitsmodifikator wird automatisch addiert.',
          'Die Summe muss mindestens den Schwierigkeitsgrad erreichen.',
        ],
        hint: 'Eine 20 ist ein kritischer Triumph, eine 1 ein kritischer Misserfolg.',
      }
    case 'dsa-3d20':
      return {
        title: '3W20-Talentproben',
        steps: [
          'Drei W20 werden gegen die drei Eigenschaften der Fertigkeit gewertet.',
          'Jeder Wert über einer Eigenschaft verbraucht Talentpunkte.',
          'Reichen die Talentpunkte, gelingt die Probe; verbleibende Punkte ergeben die Qualitätsstufe.',
        ],
        hint: 'Doppelte 1 ist ein kritischer Triumph. Doppelte 20 ist ein kritischer Misserfolg.',
      }
    case 'd100':
      return {
        title: 'W100-Fertigkeitsprobe',
        steps: [
          'Die App würfelt einen W100.',
          'Ist das Ergebnis höchstens so hoch wie dein angepasster Fertigkeitswert, gelingt die Probe.',
          'Je größer der Abstand, desto eindeutiger das Ergebnis.',
        ],
        hint: 'Ein sehr niedriger Wurf ist kritisch positiv, ein sehr hoher kritisch negativ.',
      }
    case 'pbta-2d6':
      return {
        title: '2W6 + Wert',
        steps: [
          'Zwei W6 werden addiert; danach wird dein Modifikator verrechnet.',
          'Ab 10: voller Erfolg. Von 7 bis 9: Erfolg mit Preis.',
          'Bei 6 oder weniger entsteht ein Rückschlag, der die Geschichte weitertreibt.',
        ],
        hint: 'Ein Fehlschlag blockiert die Handlung nicht; er verändert die Lage.',
      }
  }
}

const riskNames = {
  safe: 'Sicher',
  challenging: 'Anspruchsvoll',
  dangerous: 'Gefährlich',
}

function riskConsequence(pack: UniversePack, check: PendingCheck): string {
  const changes = pack.riskConsequences[check.risk]
  const partial = stateChangeLabel(changes.partial)
  const failure = stateChangeLabel(changes.failure)
  if (partial === failure) return `Bei Preis oder Fehlschlag: ${failure}.`
  return `Bei Preis: ${partial}. Bei Fehlschlag: ${failure}.`
}

export function stateChangeLabel(change: StateChange): string {
  const parts: string[] = []
  if (change.hpDelta) parts.push(`${Math.abs(change.hpDelta)} Lebensenergie ${change.hpDelta < 0 ? 'weniger' : 'mehr'}`)
  if (change.currencyDelta) parts.push(`${Math.abs(change.currencyDelta)} Währung ${change.currencyDelta < 0 ? 'weniger' : 'mehr'}`)
  for (const [resource, delta] of Object.entries(change.resourceDeltas ?? {})) {
    parts.push(`${resource} ${signed(delta)}`)
  }
  if (change.addItems?.length) parts.push(`erhältst ${change.addItems.join(', ')}`)
  if (change.removeItems?.length) parts.push(`verlierst ${change.removeItems.join(', ')}`)
  if (change.setLocation) parts.push(`Ort wird ${change.setLocation}`)
  return parts.length ? parts.join('; ') : 'keine direkte Änderung am Charakter'
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`
}

function difficultyLabel(value: number): string {
  if (value === 0) return 'ohne Erschwernis'
  return value > 0 ? `mit Erschwernis +${value}` : `mit Erleichterung ${value}`
}

function marginLabel(margin: number): string {
  if (margin === 0) return 'genau auf dem Grenzwert'
  return margin > 0 ? `${margin} über dem nötigen Wert` : `${Math.abs(margin)} darunter`
}
