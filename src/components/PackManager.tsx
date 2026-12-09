import { useEffect, useRef, useState } from 'react'
import { Download, FileJson, Trash2, Upload, X } from 'lucide-react'
import { universePackSchema, type UniversePack } from '../domain/schemas'
import { builtInPacks } from '../domain/packs'
import { packRepository } from '../services/persistence/database'
import { Modal } from './ui/Modal'

export function PackManager({ onClose }: { onClose: () => void }) {
  const [packs, setPacks] = useState<UniversePack[]>([])
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const refresh = () => {
    void packRepository.list().then(setPacks)
  }

  useEffect(refresh, [])

  const importPack = async (file: File) => {
    setError(null)
    try {
      const parsed = JSON.parse(await file.text())
      const pack = universePackSchema.parse(parsed)
      if (builtInPacks.some((entry) => entry.id === pack.id)) {
        throw new Error('Die ID gehört bereits zu einem eingebauten Pack. Vergib eine eigene ID.')
      }
      await packRepository.save(pack)
      refresh()
      window.dispatchEvent(new Event('storyforge:packs-changed'))
    } catch (issue) {
      setError(issue instanceof Error ? `Import fehlgeschlagen: ${issue.message}` : 'Import fehlgeschlagen.')
    }
  }

  const download = (pack: UniversePack) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${pack.id}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Modal title="Universe Packs" onClose={onClose}>
      <p className="modal-intro">
        Packs verändern Regeln, Attribute, Ressourcen, Theme, Geheimtabellen und Starterfiguren.
        Alles wird lokal importiert und validiert.
      </p>
      <input
        ref={fileInput}
        hidden
        type="file"
        accept="application/json,.json"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void importPack(file)
          event.target.value = ''
        }}
      />
      <button className="primary" onClick={() => fileInput.current?.click()}><Upload size={17} /> JSON-Pack importieren</button>
      {error && <p className="error-box">{error}</p>}
      <div className="pack-library">
        {[...builtInPacks, ...packs].map((pack) => {
          const custom = !builtInPacks.some((entry) => entry.id === pack.id)
          return (
            <article key={pack.id} className="library-row">
              <FileJson size={22} />
              <span><strong>{pack.name}</strong><small>{pack.engine} · v{pack.version}</small></span>
              <button className="icon-button" onClick={() => download(pack)} aria-label={`${pack.name} exportieren`}><Download size={17} /></button>
              {custom && <button className="icon-button danger-text" onClick={() => { void packRepository.remove(pack.id).then(() => {
                refresh()
                window.dispatchEvent(new Event('storyforge:packs-changed'))
              }) }} aria-label={`${pack.name} löschen`}><Trash2 size={17} /></button>}
            </article>
          )
        })}
      </div>
      <button className="modal-close" onClick={onClose} aria-label="Schließen"><X /></button>
    </Modal>
  )
}
