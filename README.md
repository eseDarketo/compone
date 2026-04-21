# Compone

An AI composing assistant that listens through the microphone, identifies the chord being played, and renders a meditative "cosmic observatory" view: the current chord as immense typography, a toroidal particle field colored by the chord palette, orbital labels for every key that contains it, eight suggested next chords on the outer ring, and a spiral progression trail inside the torus hole.

## Stack

- Next.js 16 (App Router, TypeScript)
- Tailwind CSS v4
- Zustand for state
- Canvas 2D for the toroid renderer
- Web Audio API for mic input (detector TBD)

## Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Design handoff

The full spec and prototype live in [`design_handoff_composer_main_view/`](./design_handoff_composer_main_view):

- `README.md` — view spec, states, interactions, tokens
- `data-architecture.md` — types, state slices, rendering contract
- `Composer Main View.html` — HTML/Canvas reference prototype

The HTML prototype's `Toroid` class is the reference particle system — port its math, not its DOM wiring.
