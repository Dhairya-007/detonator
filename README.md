# Detonate the Bomb

A browser puzzle game: you are trapped with a device that **must** go off. Read its manual, work out the rules, and press DETONATE in the right order.

**[Play it](https://detonatebomb.netlify.app/)**

## How it plays

- **50 devices** across **10 tiers**, from TOO EASY to IMPOSSIBLE. Each device is its own puzzle.
- Harder tiers add a timer (up to 6 minutes), more phases per device, and fewer allowed mistakes (3 at the start, 1 at the top).
- Up to **3 hints** per device, each one costs points.
- Your score carries across levels. Finishing faster and with fewer mistakes scores more.
- Tip: serial numbers always end with a digit. That's your parity reference.

You can start at level 1 or jump to any device from the level picker.

## Run it locally

Needs Node 20.

```bash
npm install
npm start        # dev server at http://localhost:4200
npm run build    # production build in dist/detonate-the-bomb/browser
```

## How it's built

Angular 17 with standalone components and signals, all client-side, no backend.

- `src/app/levels/` has one component per device, registered in `registry.ts`.
- `src/app/services/game.service.ts` holds score, hints, mistakes and level flow.
- `src/app/services/level.types.ts` defines the 10 tiers: timer, mistakes allowed, phases.
- `src/app/shared/` has the device frame and the DETONATE button shared by every level.

Deployed on Netlify (`netlify.toml`).
