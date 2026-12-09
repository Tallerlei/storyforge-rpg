# Storyforge RPG

A mobile-first, browser-only hybrid AI tabletop RPG. The TypeScript engine owns
dice, checks, HP, resources, inventory, oracle reveals, and persistence. The LLM
only narrates an already-resolved result and proposes validated next actions.

## Features

- BYOK Gemini and OpenAI-compatible provider profiles
- Gemini, Groq, OpenRouter, and local Ollama defaults with editable model/base URL
- Authoritative `d20`, DSA-style `3d20`, `d100`, and `2d6+stat` resolution
- DSA-inspired and original grimdark starter universes
- Strict narration-only Zod responses with one validation repair attempt
- Atomic state transitions and recoverable pending narration
- IndexedDB campaign library, rolling summaries, and public entity ledger
- Hidden JSON oracle tables that are resolved only when discovered
- Custom Universe Pack import/export
- Mobile story feed, action chips, dice feedback, character drawer, themes, TTS,
  and optional Web Audio cues
- Static GitHub Pages deployment with no backend

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

The Playwright mobile smoke test uses mocked provider responses:

```bash
npx playwright install chromium
npm run test:e2e
```

## BYOK and privacy

Provider credentials live only in browser `localStorage`. They are not sent to
Storyforge infrastructure, because this project has none, and are not included
in campaign or pack exports. Browser storage is convenient, not a secure vault:
avoid shared/untrusted devices and extensions. Prompts and campaign facts are
still sent to the selected cloud provider according to that provider's terms.

Ollama is contacted directly at `http://localhost:11434/v1` by default. Allow the
app origin in Ollama's CORS configuration if the browser blocks the request.

## Hybrid turn flow

1. The player selects a suggestion or enters free text.
2. A suggestion carries a proposed check, or an intent-only request proposes one
   for free text.
3. The engine validates the proposal and waits for the player to roll.
4. `crypto.getRandomValues` resolves the dice, risk consequence, and any hidden
   oracle entry locally.
5. State is committed and the resolution is persisted.
6. The LLM receives the fixed result and returns narration plus legal next
   actions. It cannot return HP, inventory, currency, dice, or state patches.

If narration fails, the resolved result remains stored and can be retried without
rolling twice.

## Universe Packs

Import JSON from **Universe Packs** on the start screen. Built-in packs serve as
canonical examples. A pack controls:

- identity and original lore/tone
- theme tokens
- engine: `d20`, `dsa-3d20`, `d100`, or `pbta-2d6`
- attributes, skills, resources, and starter characters
- deterministic risk consequences
- hidden weighted oracle tables

Every import is strictly validated with Zod. Invalid JSON is shown with a field
error and never partially imported. Keep hidden facts inside oracle entries: the
prompt receives only table IDs/names until the local engine reveals an entry.

## Deployment

The included workflow tests and deploys `dist/` to GitHub Pages after pushes to
`main`. Repository Pages should be configured to use **GitHub Actions**. The
Vite base path is `/storyforge-rpg/`; adjust it if the repository is renamed.

## License

MIT
