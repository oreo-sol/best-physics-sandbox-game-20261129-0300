# Tumbang Works — a physics sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/oreo-sol/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/oreo-sol/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A complete, original 2D physics sandbox game for the [make.fun best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300). Build towers, bridges, carts and contraptions from beams, planks, wheels, balls, springs, ropes, bombs and anchors — then knock them down, launch them off ramps, and watch joints snap under stress in slow motion.

## How it plays

- **Build** with the toolbar at the bottom: Beam, Plank, Wheel, Ball, Spring, Rope, Bomb, Anchor, Grab, Delete (keys 1–8, G, X). Click the yard to place; parts snap to a 20 px grid, **R** rotates, **Ctrl+Z** undoes, **C** clears.
- **Grab** any body and drag it around; springs stretch and snap when pulled too far.
- **Three challenge levels plus a free yard**: Knock the Tower (topple it with 3 balls), Bridge the Gap (span the ditch, roll the ball into the green zone), Ramp Launch (land the cart in the target ring) — each with stars for efficient builds — and the Free Yard for pure smashing.
- **Feel**: impact dust, screen shake, slow-mo on big collapses, and synthesised WebAudio thuds, pops, cracks and booms — no audio files, no network requests.

## Tech

- Plain static files under `game/` — one HTML page, ES modules, no libraries, no build step, no network requests. All art is drawn in canvas code (wood grain, riveted metal, stone, sky, hills); all sounds are synthesised with WebAudio.
- Our own small Verlet physics engine (`src/physics.js`: point masses, distance constraints, breakable springs, circle collision), split by job: `src/world.js` (bodies and structures), `src/levels.js` (goals and stars), `src/tools.js` (toolbar and placement), `src/render.js` (all drawing), `src/audio.js` (synth sounds), `src/input.js` (mouse and keys), `src/shots.js` (screenshot scenes), `src/main.js` (loop and screens).
- `?shot=start|build|collapse|flight` stages a screenshot scene from the real game state.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Hand it in (from this directory):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
