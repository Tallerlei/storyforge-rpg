import { useEffect, useState } from 'react'
import { BookOpen, ChevronRight, Library, Plus, Settings, Trash2 } from 'lucide-react'
import { builtInPacks } from '../domain/packs'
import type { CharacterTemplate, UniversePack } from '../domain/schemas'
import { packRepository } from '../services/persistence/database'
import { useGameStore } from '../store/gameStore'

interface Props {
  onSettings: () => void
  onPacks: () => void
}

export function SetupScreen({ onSettings, onPacks }: Props) {
  const campaigns = useGameStore((state) => state.campaigns)
  const initialized = useGameStore((state) => state.initialized)
  const loadCampaign = useGameStore((state) => state.loadCampaign)
  const deleteCampaign = useGameStore((state) => state.deleteCampaign)
  const create = useGameStore((state) => state.createCampaign)
  const busy = useGameStore((state) => state.busy)
  const error = useGameStore((state) => state.error)
  const [packs, setPacks] = useState<UniversePack[]>(builtInPacks)
  const [selectedPack, setSelectedPack] = useState<UniversePack>(builtInPacks[0])
  const [selectedTemplate, setSelectedTemplate] = useState<CharacterTemplate>(
    builtInPacks[0].starterTemplates[0],
  )
  const [campaignName, setCampaignName] = useState('Das offene Blatt')
  const [characterName, setCharacterName] = useState('')
  const [creating, setCreating] = useState(false)
  const showCreation = creating || (initialized && campaigns.length === 0)

  useEffect(() => {
    const refreshPacks = () => {
      void packRepository.list().then((custom) => setPacks([...builtInPacks, ...custom])).catch(() => undefined)
    }
    refreshPacks()
    window.addEventListener('storyforge:packs-changed', refreshPacks)
    return () => window.removeEventListener('storyforge:packs-changed', refreshPacks)
  }, [])

  const selectPack = (pack: UniversePack) => {
    setSelectedPack(pack)
    setSelectedTemplate(pack.starterTemplates[0])
  }

  return (
    <main className="setup-shell">
      <header className="setup-header">
        <a className="brand" href="#top">
          <BookOpen size={24} aria-hidden="true" />
          <span>STORYFORGE</span>
        </a>
        <div className="header-actions">
          <button className="icon-button" onClick={onPacks} aria-label="Universen verwalten">
            <Library size={20} />
          </button>
          <button className="icon-button" onClick={onSettings} aria-label="Anbietereinstellungen">
            <Settings size={20} />
          </button>
        </div>
      </header>

      <section className="setup-hero" id="top">
        <p className="eyebrow">DEIN TISCH. DEINE REGELN.</p>
        <h1>Die Geschichte wartet nicht.</h1>
        <p>
          Ein KI-Spielmeister erzählt. Die Engine würfelt, behält Beute und Regeln im Griff
          und lässt jede Entscheidung zählen.
        </p>
        <div className="hero-rule" />
      </section>

      {!showCreation && campaigns.length > 0 && (
        <section className="panel setup-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FORTSETZEN</p>
              <h2>Deine Kampagnen</h2>
            </div>
            <button className="primary compact" onClick={() => setCreating(true)}>
              <Plus size={17} /> Neu
            </button>
          </div>
          <div className="campaign-list">
            {campaigns.map((campaign) => (
              <article className="campaign-card" key={campaign.id}>
                <button className="campaign-open" onClick={() => loadCampaign(campaign.id)}>
                  <span className="campaign-sigil">{campaign.pack.name.slice(0, 1)}</span>
                  <span>
                    <strong>{campaign.name}</strong>
                    <small>
                      {campaign.character.name} · {campaign.pack.name} · {campaign.turns.length}{' '}
                      Züge
                    </small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </button>
                <button
                  className="icon-button subtle"
                  aria-label={`${campaign.name} löschen`}
                  onClick={() => {
                    if (window.confirm(`"${campaign.name}" wirklich löschen?`)) {
                      void deleteCampaign(campaign.id)
                    }
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {showCreation && (
        <section className="panel setup-section creation">
          <div className="section-heading">
            <div>
              <p className="eyebrow">01 · WELT</p>
              <h2>Wähle dein Universum</h2>
            </div>
            {campaigns.length > 0 && (
              <button className="text-button" onClick={() => setCreating(false)}>
                Abbrechen
              </button>
            )}
          </div>
          <div className="pack-grid">
            {packs.map((pack) => (
              <button
                key={pack.id}
                className={`pack-card ${selectedPack.id === pack.id ? 'selected' : ''}`}
                style={{ '--pack-accent': pack.theme.accent } as React.CSSProperties}
                onClick={() => selectPack(pack)}
              >
                <span className="pack-mark">{pack.engine === 'dsa-3d20' ? '3×20' : pack.engine === 'd100' ? 'W100' : '2×6'}</span>
                <strong>{pack.name}</strong>
                <small>{pack.tagline}</small>
              </button>
            ))}
          </div>

          <div className="creation-block">
            <p className="eyebrow">02 · HELD:IN</p>
            <label>
              Kampagnenname
              <input value={campaignName} onChange={(event) => setCampaignName(event.target.value)} />
            </label>
            <label>
              Name deiner Figur
              <input
                value={characterName}
                onChange={(event) => setCharacterName(event.target.value)}
                placeholder="Name eingeben"
                autoComplete="off"
              />
            </label>
            <div className="template-grid">
              {selectedPack.starterTemplates.map((template) => (
                <button
                  className={`template-card ${selectedTemplate.id === template.id ? 'selected' : ''}`}
                  key={template.id}
                  onClick={() => setSelectedTemplate(template)}
                >
                  <strong>{template.name}</strong>
                  <span>{template.description}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="error-box" role="alert">{error}</p>}
          <button
            className="primary wide"
            disabled={busy || !campaignName.trim() || !characterName.trim()}
            onClick={() => void create(campaignName, characterName, selectedPack, selectedTemplate)}
          >
            {busy ? 'Der Spielmeister eröffnet die Tafel …' : 'Kampagne beginnen'}
            {!busy && <ChevronRight size={19} />}
          </button>
        </section>
      )}
      <footer>Dein API-Schlüssel bleibt in diesem Browser. Keine Accounts. Kein Backend.</footer>
    </main>
  )
}
