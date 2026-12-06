# KRONO — Calibre K-04 Interactive 3D Horology Atelier

An interactive Three.js and GLSL horological workbench for inspecting the **Calibre K-04 Flying Tourbillon** directly in the browser. Built with React, TypeScript, Vite, GSAP, Lenis, and a WCAG 2.2 verified dual-mode design system (`DESIGN.md`).

<!-- Drag and drop promo-video/krono-teaser-github.mp4 below in the GitHub README editor to embed the native 30-second video player -->

## Highlights

- **Procedural 3D Calibre K-04 Movement (`src/three/`)**: Involute spoked gear train with mathematically coupled center distances and ratios, openworked mainplate with procedural *Côtes de Genève* and *perlage* surface textures, sculpted Grade 5 titanium lugs, fluted 3 o'clock crown, and a 60-second flying tourbillon with a breathing Archimedean hairspring.
- **Dual Mode Visual System (`DESIGN.md`)**: Defaults to **Editorial Light** (uncoated archival paper `#f4f1ea`, graphite ink, ruby accent `#a63a17`) and switches instantly to **Studio Dark / X-Ray** (`#101012` matte carbon, custom GLSL Fresnel cutaway shaders, and signal amber `#f59e0b`).
- **Real-Time Bench Controls**:
  - **Axial Disassembly (`0%`–`100%`)**: Separates all seven mechanical layers along the Z-axis with automatic camera pullback.
  - **Selectable Beat Rate**: Switch between `3 Hz` (21,600 vph), `4 Hz` (28,800 vph), and `5 Hz` (36,000 vph) to drive both the 3D escapement and the live timing oscilloscope.
  - **4 Camera Presets + Drag Orbit**: `Dial`, `Tourbillon`, `Profile`, and `Gear Train`.
  - **Optional Synthesized Acoustic Tick**: Muted by default; toggle on for pallet-fork metallic impulses via Web Audio API.
- **Accessibility & Motion Discipline**: Tiered `prefers-reduced-motion` support, visible `:focus-visible` outlines, semantic ledger table, keyboard shortcuts (`X` X-Ray, `E` Explode, `P` Pause), and automatic `IntersectionObserver` offscreen WebGL pause.

## Quick Start

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## Deterministic Inspection Query Parameters

Append query flags to freeze reproducible frames or inspect specific states:

```text
/?theme=xray&explode=0.82&camera=profile&hz=5&t=1.8
/?reduce=1&t=1.8
```

## Architecture

```text
DESIGN.md                     Visual direction, tokens, contrast floors, and motion spec
src/
├── styles/tokens.css         Dual-mode CSS custom properties matching DESIGN.md
├── styles/main.css           Layout grids, hairline matrix, tactile controls, responsive ledger
├── three/gearGeometry.ts     Procedural involute gears, escape wheel, cage, hairspring, lugs
├── three/metalTextures.ts    Procedural Côtes de Genève, perlage, sunburst, and PMREM softbox
├── three/xrayShaders.ts      GLSL Fresnel X-Ray cutaway, sapphire rim, and calibration reticle
├── three/TourbillonScene.ts  Three.js render loop, escapement kinematics, disposal
├── components/               TourbillonStage, OscilloscopeCanvas, DissectionRail, SpecLedger, AllocationForm
└── hooks/                    useReducedMotion, useEscapementAudio
```

## License

MIT
