import { BookOpen, Dices, ListChecks, MessageSquareText, ShieldCheck, X } from 'lucide-react'
import { engineGuide } from '../domain/rulesHelp'
import type { CampaignState } from '../domain/schemas'
import { Modal } from './ui/Modal'

export function RulesGuide({ campaign, onClose }: { campaign: CampaignState; onClose: () => void }) {
  const guide = engineGuide(campaign.pack)
  return (
    <Modal title="Spielhilfe" onClose={onClose}>
      <p className="modal-intro">
        Storyforge trennt Erzählen und Regeln: Die KI beschreibt die Szene, die lokale Engine
        würfelt und sichert deine Werte.
      </p>

      <section className="help-section">
        <h3><MessageSquareText size={20} /> So gibst du Aktionen ein</h3>
        <ol>
          <li>Tippe eine vorgeschlagene Aktion an, wenn sie genau zu deinem Plan passt.</li>
          <li>Schreibe sonst konkret, was du tun möchtest: Ziel + Vorgehen + Besonderheit.</li>
          <li>Wenn Unsicherheit, Gefahr oder Zeitdruck wichtig ist, plant die KI eine passende Probe.</li>
          <li>Die Probe wird erst ausgeführt, wenn du auf <strong>Würfeln</strong> tippst.</li>
        </ol>
        <div className="help-example">
          <small>GUTES BEISPIEL</small>
          <p>„Ich lösche die Laterne, schleiche an der Wache vorbei und suche nach einer Seitenpforte.“</p>
        </div>
      </section>

      <section className="help-section">
        <h3><Dices size={20} /> {guide.title}</h3>
        <ol>{guide.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="help-callout">{guide.hint}</p>
      </section>

      <section className="help-section">
        <h3><ListChecks size={20} /> Bedeutung der Ergebnisse</h3>
        <div className="tier-guide">
          <article className="critical-success"><strong>Triumph</strong><span>Besonders stark gelungen; zusätzlicher Vorteil.</span></article>
          <article className="success"><strong>Erfolg</strong><span>Dein unmittelbares Ziel gelingt.</span></article>
          <article className="partial"><strong>Erfolg mit Preis</strong><span>Ziel erreicht, aber mit Komplikation oder Kosten.</span></article>
          <article className="failure"><strong>Rückschlag</strong><span>Neues Hindernis statt Sackgasse; die Geschichte geht weiter.</span></article>
          <article className="critical-failure"><strong>Kritischer Misserfolg</strong><span>Deutlicher, spielbarer Nachteil.</span></article>
        </div>
      </section>

      <section className="help-section">
        <h3><ShieldCheck size={20} /> Was die KI nicht darf</h3>
        <ul>
          <li>Sie würfelt nicht und ändert Werte nicht selbst.</li>
          <li>Das App-Ergebnis wird gespeichert, bevor es erzählt wird.</li>
          <li>Geheime Orakel-Inhalte erscheinen erst, wenn du sie lokal aufdeckst.</li>
          <li>Bei einem Verbindungsfehler bleibt ein Ergebnis gespeichert und ist ohne erneuten Wurf wiederholbar.</li>
        </ul>
      </section>

      <div className="help-footer">
        <BookOpen size={18} />
        <span>{campaign.pack.name} · {campaign.character.archetype}</span>
      </div>
      <button className="modal-close" onClick={onClose} aria-label="Schließen"><X /></button>
    </Modal>
  )
}
