import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  Coins,
  Dices,
  Heart,
  LoaderCircle,
  MapPin,
  Send,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { CampaignState, ResolutionResult } from '../domain/schemas'
import { describeCheck, describeResult, tierHelp } from '../domain/rulesHelp'
import { playRollCue, speakNarration, stopNarration } from '../services/feedback'
import { useGameStore } from '../store/gameStore'
import { CharacterSheet } from './CharacterSheet'
import { JustifiedNarrative } from './JustifiedNarrative'
import { RulesGuide } from './RulesGuide'

interface Props {
  campaign: CampaignState
  onSettings: () => void
}

export function GameScreen({ campaign, onSettings }: Props) {
  const busy = useGameStore((state) => state.busy)
  const error = useGameStore((state) => state.error)
  const notice = useGameStore((state) => state.notice)
  const settings = useGameStore((state) => state.settings)
  const chooseAction = useGameStore((state) => state.chooseAction)
  const sendFreeText = useGameStore((state) => state.sendFreeText)
  const rollPendingCheck = useGameStore((state) => state.rollPendingCheck)
  const retryPendingNarration = useGameStore((state) => state.retryPendingNarration)
  const retryOpening = useGameStore((state) => state.retryOpening)
  const clearError = useGameStore((state) => state.clearError)
  const updateSettings = useGameStore((state) => state.updateSettings)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [checkHelpOpen, setCheckHelpOpen] = useState(false)
  const [action, setAction] = useState('')
  const feedEnd = useRef<HTMLDivElement>(null)
  const lastTurn = campaign.turns.at(-1)
  const suggestions = campaign.pendingCheck ? [] : lastTurn?.suggestions ?? []

  useEffect(() => {
    feedEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [busy, campaign.turns.length, campaign.pendingCheck, campaign.pendingResolution])

  useEffect(() => {
    if (lastTurn) speakNarration(lastTurn.narrative, settings)
    return stopNarration
  }, [lastTurn, settings])

  const roll = async () => {
    await rollPendingCheck()
    const result = useGameStore.getState().campaign?.turns.at(-1)?.resolution
      ?? useGameStore.getState().campaign?.pendingResolution
    if (result) playRollCue(settings, result.tier.includes('critical'))
  }

  const theme = {
    '--accent': campaign.pack.theme.accent,
    '--app-bg': campaign.pack.theme.background,
    '--surface': campaign.pack.theme.surface,
    '--ink': campaign.pack.theme.ink,
    '--muted': campaign.pack.theme.muted,
    '--border': campaign.pack.theme.border,
  } as CSSProperties

  return (
    <div className="game-shell" data-universe={campaign.pack.id} style={theme}>
      <header className="game-bar">
        <button className="brand-button" onClick={() => setSheetOpen(true)} aria-label="Charakterbogen öffnen">
          <BookOpen size={21} />
        </button>
        <div className="resource-strip">
          <span><Heart size={14} /> {campaign.character.hp}<small>/{campaign.character.maxHp}</small></span>
          {campaign.pack.resources.slice(0, 1).map((resource) => (
            <span key={resource.id}><Sparkles size={14} /> {campaign.character.resources[resource.id] ?? 0}<small> {resource.label.slice(0, 3)}</small></span>
          ))}
          <span><Coins size={14} /> {campaign.character.currency}</span>
        </div>
        <button className="location-chip" onClick={() => setSheetOpen(true)}>
          <MapPin size={13} /> <span>{campaign.location}</span><ChevronDown size={13} />
        </button>
        <button className="icon-button" onClick={onSettings} aria-label="Einstellungen"><Settings size={19} /></button>
      </header>

      <main className="story-feed" aria-live="polite">
        <div className="scene-banner">
          <div className="scene-glyph"><Sparkles size={32} /></div>
          <p>{campaign.pack.name}</p>
          <h1>{campaign.name}</h1>
          <span>{campaign.pack.tagline}</span>
        </div>

        {campaign.turns.map((turn) => (
          <motion.article className="turn" key={turn.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {turn.playerText !== 'Die Geschichte beginnt.' && (
              <div className="player-turn">
                <span>DEIN ZUG</span>
                <p>{turn.playerText.split(':').slice(-1)[0].trim()}</p>
              </div>
            )}
            {turn.resolution && <ResultCard result={turn.resolution} />}
            <div className="narrative-card">
              <div className="gm-label"><BookOpen size={14} /> SPIELLEITUNG</div>
              <JustifiedNarrative
                text={turn.narrative}
                themeKey={`${campaign.pack.id}:${campaign.pack.theme.fontStyle}`}
              />
            </div>
          </motion.article>
        ))}

        <AnimatePresence>
          {busy && (
            <motion.section
              className="processing-card"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
            >
              <div className="processing-seal">
                <BookOpen size={22} />
                <span className="processing-orbit" />
              </div>
              <div>
                <span className="gm-label">
                  {campaign.pendingResolution ? 'ERGEBNIS WIRD ERZÄHLT' : 'SPIELLEITUNG DENKT'}
                </span>
                <h2>
                  {campaign.turns.length === 0
                    ? 'Die Welt wird eröffnet'
                    : campaign.pendingResolution
                      ? 'Der nächste Zug nimmt Gestalt an'
                      : 'Der Spielmeister webt die nächste Szene'}
                </h2>
                <p>
                  Regeln und Zustand bleiben lokal gesichert
                  <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
                </p>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {campaign.turns.length === 0 && !campaign.pendingCheck && (
          <section className="pending-resolution">
            <p>Die Kampagne ist gespeichert, aber der Spielmeister konnte die Eröffnung noch nicht erzählen.</p>
            <button className="primary" disabled={busy} onClick={() => void retryOpening()}>
              {busy ? <LoaderCircle className="spin" /> : <BookOpen size={18} />} Eröffnung wiederholen
            </button>
          </section>
        )}

        <AnimatePresence>
          {campaign.pendingResolution && (
            <motion.div className="pending-resolution" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <ResultCard result={campaign.pendingResolution} />
              <p>Das lokale Ergebnis wurde gespeichert. Die Erzählung kann jetzt sicher wiederholt werden.</p>
              <button className="primary" disabled={busy} onClick={() => void retryPendingNarration()}>
                Erzählung fortsetzen
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={feedEnd} />
      </main>

      <footer className="action-dock">
        {campaign.pendingCheck ? (
          <motion.section className="check-card" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <div className="dice-icon"><Dices size={30} /></div>
            <div>
              <p className="eyebrow">PROBE · {riskLabel(campaign.pendingCheck.risk)}</p>
              <h2>{campaign.pendingCheck.label}</h2>
              <p>{campaign.pendingCheck.narrativeReason.split(':').slice(-1)[0].trim()}</p>
              <button className="inline-help" onClick={() => setCheckHelpOpen(!checkHelpOpen)} aria-expanded={checkHelpOpen}>
                <CircleHelp size={14} /> Was wird geprüft?
              </button>
            </div>
            <button className="roll-button" disabled={busy} onClick={() => void roll()}>
              {busy ? <LoaderCircle className="spin" /> : <Dices />} Würfeln
            </button>
            <AnimatePresence>
              {checkHelpOpen && (
                <motion.div className="check-explainer" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <CheckExplainer campaign={campaign} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        ) : campaign.pendingResolution ? null : (
          <>
            <div className="suggested-actions" aria-label="Vorgeschlagene Aktionen">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.label}
                  disabled={busy}
                  onClick={() => void chooseAction(suggestion.label, suggestion.check)}
                >
                  {suggestion.check && <Dices size={14} />}
                  {suggestion.label}
                </button>
              ))}
            </div>
            <div className="input-help">
              <span>Freie Aktionen sind willkommen.</span>
              <button onClick={() => setHelpOpen(true)}><CircleHelp size={14} /> Tipp für gute Aktionen</button>
            </div>
            <form className="action-form" onSubmit={async (event) => {
              event.preventDefault()
              const submittedAction = action
              await sendFreeText(submittedAction)
              if (!useGameStore.getState().error) setAction('')
            }}>
              <input
                value={action}
                onChange={(event) => setAction(event.target.value)}
                disabled={busy}
                aria-label="Freie Aktion"
                placeholder="Was tust du?"
                maxLength={600}
              />
              <button type="submit" disabled={busy || !action.trim()} aria-label="Aktion senden">
                {busy ? <LoaderCircle className="spin" /> : <Send size={19} />}
              </button>
            </form>
          </>
        )}
        <div className="dock-meta">
          <button className="dock-help" onClick={() => setHelpOpen(true)}><CircleHelp size={14} /> Spielhilfe</button>
          <button onClick={() => {
            updateSettings({ ...settings, narrationEnabled: !settings.narrationEnabled })
            if (settings.narrationEnabled) stopNarration()
          }}>
            {settings.narrationEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </footer>

      <AnimatePresence>
        {(error || notice) && (
          <motion.div
            className={error ? 'toast error' : 'toast'}
            role={error ? 'alert' : 'status'}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <Shield size={17} />
            <span>{error ?? notice}</span>
            {error && <button onClick={clearError}>Schließen</button>}
          </motion.div>
        )}
      </AnimatePresence>

      {sheetOpen && <CharacterSheet campaign={campaign} onClose={() => setSheetOpen(false)} />}
      {helpOpen && <RulesGuide campaign={campaign} onClose={() => setHelpOpen(false)} />}
    </div>
  )
}

function ResultCard({ result }: { result: ResolutionResult }) {
  const tier = tierHelp(result.tier)
  return (
    <div className={`result-card ${result.tier}`}>
      <div className="dice-row" aria-label={`Würfel ${result.dice.join(', ')}`}>
        {result.dice.map((die, index) => (
          <motion.span key={`${result.id}-${index}`} initial={{ rotate: -35, scale: 0.7 }} animate={{ rotate: 0, scale: 1 }}>{die}</motion.span>
        ))}
      </div>
      <div><strong>{tier.label}</strong><p>{result.explanation}</p></div>
      <details className="result-details">
        <summary><CircleHelp size={14} /> Ergebnis verstehen</summary>
        <p>{tier.description}</p>
        <p>{describeResult(result)}</p>
      </details>
      {result.oracleReveals.map((reveal) => <p className="oracle-reveal" key={reveal}><Sparkles size={14} /> {reveal}</p>)}
    </div>
  )
}

function CheckExplainer({ campaign }: { campaign: CampaignState }) {
  if (!campaign.pendingCheck) return null
  const preview = describeCheck(campaign.pack, campaign.character, campaign.pendingCheck)
  return (
    <>
      <strong>{preview.title}</strong>
      <p className="formula">{preview.formula}</p>
      <p>{preview.target}</p>
      {preview.chance && <p className="chance">{preview.chance}</p>}
      <p>{preview.consequence}</p>
    </>
  )
}

function riskLabel(risk: 'safe' | 'challenging' | 'dangerous'): string {
  return {
    safe: 'SICHER',
    challenging: 'ANSPRUCHSVOLL',
    dangerous: 'GEFÄHRLICH',
  }[risk]
}
