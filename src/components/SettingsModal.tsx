import { useState } from 'react'
import { Check, Eye, EyeOff, FlaskConical, KeyRound, X } from 'lucide-react'
import { testProviderConnection } from '../services/ai/provider'
import { applyProviderPreset, clearProviderSettings, type ProviderSettings } from '../services/persistence/settings'
import { useGameStore } from '../store/gameStore'
import { Modal } from './ui/Modal'

interface Props {
  onClose: () => void
}

export function SettingsModal({ onClose }: Props) {
  const settings = useGameStore((state) => state.settings)
  const updateSettings = useGameStore((state) => state.updateSettings)
  const [draft, setDraft] = useState<ProviderSettings>(settings)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)

  const updatePreset = (preset: ProviderSettings['preset']) => {
    const next = applyProviderPreset(preset)
    setDraft({ ...next, soundEnabled: draft.soundEnabled, narrationEnabled: draft.narrationEnabled })
  }

  const test = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      await testProviderConnection(draft)
      setTestResult('Verbindung erfolgreich.')
    } catch (error) {
      setTestResult(error instanceof Error ? error.message : 'Verbindung fehlgeschlagen.')
    } finally {
      setTesting(false)
    }
  }

  return (
    <Modal title="Einstellungen" onClose={onClose}>
      <div className="settings-callout">
        <KeyRound size={22} />
        <p>
          <strong>Bring your own key.</strong> Der Schlüssel wird nur in diesem Browser in
          localStorage gespeichert. Nutze die App nicht auf einem fremden oder ungesicherten Gerät.
        </p>
      </div>
      <div className="form-grid">
        <label>
          Anbieterprofil
          <select
            value={draft.preset}
            onChange={(event) => updatePreset(event.target.value as ProviderSettings['preset'])}
          >
            <option value="gemini">Google Gemini</option>
            <option value="groq">Groq</option>
            <option value="openrouter">OpenRouter</option>
            <option value="ollama">Ollama (lokal)</option>
            <option value="custom">OpenAI-kompatibel</option>
          </select>
        </label>
        <label>
          Modell
          <input value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} />
        </label>
        <label className="full">
          API-Basis-URL
          <input
            type="url"
            value={draft.baseUrl}
            onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })}
          />
        </label>
        <label className="full">
          API-Schlüssel
          <span className="password-field">
            <input
              type={showKey ? 'text' : 'password'}
              value={draft.apiKey}
              onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
              placeholder={draft.preset === 'ollama' ? 'Nicht erforderlich' : 'Key eingeben'}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" aria-label={showKey ? 'Schlüssel verbergen' : 'Schlüssel zeigen'} onClick={() => setShowKey(!showKey)}>
              {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
      </div>
      <div className="toggle-list">
        <label>
          <span><strong>Würfelklang</strong><small>Sehr dezentes lokales Feedback</small></span>
          <input type="checkbox" checked={draft.soundEnabled} onChange={(event) => setDraft({ ...draft, soundEnabled: event.target.checked })} />
        </label>
        <label>
          <span><strong>Erzählung vorlesen</strong><small>Web Speech API, standardmäßig aus</small></span>
          <input type="checkbox" checked={draft.narrationEnabled} onChange={(event) => setDraft({ ...draft, narrationEnabled: event.target.checked })} />
        </label>
      </div>
      {draft.preset === 'ollama' && (
        <p className="settings-note">
          Ollama muss CORS für die Pages- oder lokale Origin erlauben. Der Browser ruft deinen
          lokalen Server direkt auf; Storyforge sendet nichts an ein eigenes Backend.
        </p>
      )}
      {testResult && <p className={testResult.includes('erfolgreich') ? 'success-box' : 'error-box'}>{testResult}</p>}
      <div className="modal-actions split">
        <button
          className="danger-text"
          onClick={() => {
            clearProviderSettings()
            const next = applyProviderPreset('gemini')
            setDraft(next)
            setTestResult(null)
          }}
        >
          Schlüssel löschen
        </button>
        <div>
          <button className="secondary" onClick={() => void test()} disabled={testing}>
            <FlaskConical size={17} /> {testing ? 'Prüft …' : 'Verbindung testen'}
          </button>
          <button
            className="primary"
            onClick={() => {
              updateSettings(draft)
              onClose()
            }}
          >
            <Check size={17} /> Speichern
          </button>
        </div>
      </div>
      <button className="modal-close" onClick={onClose} aria-label="Schließen"><X /></button>
    </Modal>
  )
}
