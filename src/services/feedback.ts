import type { ProviderSettings } from './persistence/settings'

let audioContext: AudioContext | null = null

export function playRollCue(settings: ProviderSettings, critical: boolean): void {
  if (!settings.soundEnabled) return
  audioContext ??= new AudioContext()
  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(critical ? 220 : 145, audioContext.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(
    critical ? 660 : 95,
    audioContext.currentTime + 0.22,
  )
  gain.gain.setValueAtTime(0.06, audioContext.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.28)
  oscillator.connect(gain).connect(audioContext.destination)
  oscillator.start()
  oscillator.stop(audioContext.currentTime + 0.3)
}

export function speakNarration(text: string, settings: ProviderSettings): void {
  if (!settings.narrationEnabled || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  const voice = window.speechSynthesis
    .getVoices()
    .find((candidate) => candidate.name === settings.voiceName)
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? 'de-DE'
  utterance.rate = 0.95
  window.speechSynthesis.speak(utterance)
}

export function stopNarration(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
