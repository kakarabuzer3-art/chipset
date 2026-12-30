# Chipset — Lithography Machine

Interactive 3D EUV lithography simulator, Mask Lab and Verilog Chip Code Lab.
Live: https://chipset-pied.vercel.app

## Why this repo exists

The world competition over chips is really a competition over manufacturing.
TSMC (Taiwan) manufactures the most advanced chips. ASML (Netherlands) builds
the EUV lithography machines TSMC uses. This project learns that machine in
code first, then designs chips in code, then prepares a design a real foundry
can fabricate.

Honest limit: code alone cannot manufacture a physical chip or an EUV machine.
Every number in this project is labelled measured, estimated, or simulated.

## What is inside

- **3D Lithography Studio** (Three.js) — EUV source, mask/reticle, projection
  optics and wafer stage. Seven process steps: Deposit → Photoresist →
  Mask Align → EUV Exposure → Develop → Etch → Strip & Inspect.
- **Mask Lab** — draw a 12×12 pattern; it appears on the 3D mask and wafer.
- **Chip Code Lab** — edit real Verilog (full adder, MUX, 4-bit counter),
  run the educational simulator, download the `.v` file.
- **Physics Calculator** — Rayleigh resolution `CD = k1 · λ / NA`, depth of
  focus, and an educational throughput estimate.
- **Layer Stack** — tap each chip layer (substrate → gate → metal → pads) and
  see what it does and how lithography makes it.
- **Yield Lab** — defect density, die size and wafer cost sliders with a wafer
  map: Poisson/Murphy yield, good dies, cost per good die.
- **Overlay Lab** — shift alignment X/Y and dose error; watch the via land
  or miss its pad with a PASS/WARN/FAIL verdict.
- **RTL** (`rtl/`) — real chip blocks: synthesizable Verilog UART transmitter
  and receiver with testbenches and a TX→RX loopback test.
  See [rtl/README.md](rtl/README.md).
- **Factory Roadmap** — simulator → chip design → MPW shuttle → package/test → product.

## Stack

Next.js (App Router) · React · TypeScript · Three.js · Vercel

## Run locally

```bash
npm install
npm run dev
```

Verify before shipping:

```bash
npm run typecheck
npm run build
```

## Structure

```text
app/          routes, SEO metadata, robots, sitemap
components/   LithographyStudio (UI), Machine3D (Three.js scene)
lib/          physics.ts (process + formulas), verilog.ts (presets + simulator)
docs/         ROADMAP.md, PHYSICS.md
```

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md). Physics notes: [docs/PHYSICS.md](docs/PHYSICS.md).

TSMC and ASML are trademarks of their owners. This is an independent
educational project, not affiliated with them.
