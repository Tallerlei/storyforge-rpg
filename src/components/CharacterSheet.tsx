import { useState } from 'react'
import { Backpack, BookMarked, CircleHelp, Download, Dices, Edit3, FileStack, LogOut, MapPin, X } from 'lucide-react'
import { engineGuide } from '../domain/rulesHelp'
import type { CampaignState } from '../domain/schemas'
import { useGameStore } from '../store/gameStore'
import { Modal } from './ui/Modal'

interface Props {
  campaign: CampaignState
  onClose: () => void
}

export function CharacterSheet({ campaign, onClose }: Props) {
  const closeCampaign = useGameStore((state) => state.closeCampaign)
  const renameCampaign = useGameStore((state) => state.renameCampaign)
  const duplicateCampaign = useGameStore((state) => state.duplicateCampaign)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(campaign.name)

  const exportCampaign = () => {
    const safe = { ...campaign, pack: campaign.pack }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' }),
    )
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${campaign.name.toLowerCase().replaceAll(' ', '-')}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Modal title="Charakterbogen" onClose={onClose}>
      <div className="sheet-identity">
        <div className="portrait-mark">{campaign.character.name.slice(0, 1).toUpperCase()}</div>
        <div>
          <p className="eyebrow">{campaign.character.archetype}</p>
          <h3>{campaign.character.name}</h3>
          <span><MapPin size={14} /> {campaign.location}</span>
        </div>
      </div>

      <div className="sheet-stats">
        <article><strong>{campaign.character.hp}/{campaign.character.maxHp}</strong><span>Lebenskraft</span></article>
        <article><strong>{campaign.character.currency}</strong><span>{campaign.pack.currency}</span></article>
        {campaign.pack.resources.map((resource) => (
          <article key={resource.id}>
            <strong>{campaign.character.resources[resource.id] ?? 0}/{resource.max}</strong>
            <span>{resource.label}</span>
          </article>
        ))}
      </div>

      <section className="sheet-section">
        <h4><Dices size={18} /> Eigenschaften & Fertigkeiten</h4>
        <div className="attribute-grid">
          {campaign.pack.attributes.map((attribute) => (
            <span key={attribute.id}><small>{attribute.short}</small><strong>{campaign.character.attributes[attribute.id] ?? '—'}</strong></span>
          ))}
        </div>
        <div className="skill-list">
          {campaign.pack.skills.map((skill) => (
            <span key={skill.id}><label>{skill.label}</label><strong>{campaign.character.skills[skill.id] ?? 0}</strong></span>
          ))}
        </div>
      </section>

      <details className="sheet-section rules-details">
        <summary><CircleHelp size={18} /> Regeln dieser Welt</summary>
        <h4>{engineGuide(campaign.pack).title}</h4>
        <ol>{engineGuide(campaign.pack).steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="help-callout">{engineGuide(campaign.pack).hint}</p>
      </details>

      <section className="sheet-section">
        <h4><Backpack size={18} /> Inventar</h4>
        {campaign.character.inventory.length ? (
          <div className="item-grid">
            {campaign.character.inventory.map((item) => (
              <span key={item.id}>{item.name}{item.quantity > 1 ? ` ×${item.quantity}` : ''}</span>
            ))}
          </div>
        ) : <p className="muted">Leere Taschen.</p>}
      </section>

      <section className="sheet-section">
        <h4><BookMarked size={18} /> Offene Fäden</h4>
        {Object.keys(campaign.quests).length ? (
          <div className="quest-list">
            {Object.entries(campaign.quests).map(([quest, status]) => (
              <span key={quest}><strong>{quest}</strong><small>{status}</small></span>
            ))}
          </div>
        ) : <p className="muted">Noch keine festgeschriebenen Quests.</p>}
      </section>

      <section className="sheet-section">
        <h4><FileStack size={18} /> Kampagnenledger</h4>
        {campaign.entities.filter((entity) => entity.public).length ? (
          <div className="ledger-list">
            {campaign.entities.filter((entity) => entity.public).map((entity) => (
              <article key={entity.id}><span>{entity.kind}</span><strong>{entity.name}</strong><p>{entity.status}</p></article>
            ))}
          </div>
        ) : <p className="muted">Geheimnisse werden erst nach einer lokalen Orakelprobe sichtbar.</p>}
      </section>

      <section className="sheet-section campaign-tools">
        <h4>Kampagne</h4>
        {renaming ? (
          <form onSubmit={(event) => {
            event.preventDefault()
            void renameCampaign(campaign.id, name)
            setRenaming(false)
          }}>
            <input value={name} onChange={(event) => setName(event.target.value)} aria-label="Kampagnenname" />
            <button className="primary compact" type="submit">Speichern</button>
          </form>
        ) : (
          <div>
            <button className="secondary" onClick={() => setRenaming(true)}><Edit3 size={16} /> Umbenennen</button>
            <button className="secondary" onClick={() => void duplicateCampaign(campaign.id)}><FileStack size={16} /> Duplizieren</button>
            <button className="secondary" onClick={exportCampaign}><Download size={16} /> Exportieren</button>
            <button className="secondary danger-text" onClick={() => { closeCampaign(); onClose() }}><LogOut size={16} /> Zur Bibliothek</button>
          </div>
        )}
      </section>
      <button className="modal-close" onClick={onClose} aria-label="Schließen"><X /></button>
    </Modal>
  )
}
