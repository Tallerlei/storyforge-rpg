import { lazy, Suspense, useEffect, useState } from 'react'
import { PackManager } from './components/PackManager'
import { SetupScreen } from './components/SetupScreen'
import { SettingsModal } from './components/SettingsModal'
import { useGameStore } from './store/gameStore'

const GameScreen = lazy(() =>
  import('./components/GameScreen').then((module) => ({ default: module.GameScreen })),
)

export default function App() {
  const initialize = useGameStore((state) => state.initialize)
  const campaign = useGameStore((state) => state.campaign)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [packsOpen, setPacksOpen] = useState(false)

  useEffect(() => {
    void initialize()
  }, [initialize])

  return (
    <>
      {campaign ? (
        <Suspense fallback={<div className="loading-screen">Chronik wird geöffnet …</div>}>
          <GameScreen campaign={campaign} onSettings={() => setSettingsOpen(true)} />
        </Suspense>
      ) : (
        <SetupScreen onSettings={() => setSettingsOpen(true)} onPacks={() => setPacksOpen(true)} />
      )}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {packsOpen && <PackManager onClose={() => setPacksOpen(false)} />}
    </>
  )
}
