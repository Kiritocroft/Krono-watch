# DESIGN.md — KRONO (Calibre K-04 Horology Atelier)

## 1. Aesthetic Point of View
- **Reference World**: Swiss horological technical monograph and Biel/Bienne bench caliper blueprint (uncoated bone-stock archival paper for catalog inspection; matte carbon calibration bench for X-Ray mechanical cutaway inspection).
- **Surface Polarity**: Dual with Editorial Light Default (`data-theme="light"` default, instant toggle to `data-theme="xray"` Studio Dark).
- **Density**: Spacious Editorial for narrative sections, Balanced Precision Instrument for the 3D tourbillon workbench and technical ledger.
- **Ownable Element**: Interactive procedural Three.js Calibre K-04 flying tourbillon movement with real gear-train ratios, breathing Archimedean hairspring, selectable escapement frequency (3 Hz / 4 Hz / 5 Hz), axial Z-exploded assembly view, and custom GLSL Fresnel X-Ray shader cutaway.

## 2. Color Tokens (90% Neutral / 10% Accent)

### Editorial Light (Default — `data-theme="light"`)
- `--bg-canvas`: `#f4f1ea` — Uncoated archival monograph paper (primary page background)
- `--bg-surface`: `#ebe6db` — Elevated instrument sheet and workbench bezel
- `--bg-subtle`: `#e1dbcd` — Recessed control wells and active table rows
- `--fg-primary`: `#181614` — Machined graphite ink (>= 14:1 on canvas)
- `--fg-secondary`: `#47433c` — Supporting engineering prose (>= 7.5:1 on canvas)
- `--fg-muted`: `#5e584f` — Metadata, coordinates, captions (>= 5.5:1 on canvas)
- `--border-hairline`: `rgba(24, 22, 20, 0.14)` — 1px structural dividers
- `--border-control`: `#736d63` — Control boundaries (>= 4.2:1 on canvas, >= 3.8:1 on surface)
- `--accent`: `#a63a17` — Synthetic corundum ruby / terracotta signal hue
- `--accent-hover`: `#8a2f12` — Darkened ruby press/hover step
- `--accent-fg`: `#faf8f4` — High-contrast ink on `--accent` (>= 5.5:1)
- `--status-error`: `#9b1c1c` — Validation error text & indicator
- `--status-success`: `#165938` — Confirmed allocation state

### Studio Dark / X-Ray (`data-theme="xray"`)
- `--bg-canvas`: `#101012` — Matte carbon calibration bench
- `--bg-surface`: `#18181c` — Anodized bridge surface
- `--bg-subtle`: `#222228` — Recessed micrometer well
- `--fg-primary`: `#f2f0eb` — Brushed titanium ink (>= 15:1 on canvas)
- `--fg-secondary`: `#b8b4ab` — Etched scale secondary copy (>= 8.5:1 on canvas)
- `--fg-muted`: `#969188` — Technical annotations (>= 5.5:1 on canvas)
- `--border-hairline`: `rgba(242, 240, 235, 0.14)` — 1px structural dividers
- `--border-control`: `#7c7870` — Control boundaries (>= 4.1:1 on canvas, >= 3.5:1 on surface)
- `--accent`: `#f59e0b` — Calibrated signal amber for X-Ray escapement energy
- `--accent-hover`: `#d97706` — Pressed amber signal step
- `--accent-fg`: `#101012` — Matte carbon text on `--accent` (>= 9:1)
- `--status-error`: `#f87171` — Validation error on dark surface
- `--status-success`: `#4ade80` — Confirmed allocation on dark surface

## 3. Typography & Optical Rules
- **Display Font**: `'Cormorant Garamond', Georgia, serif` — Weights `400`, `600`; tracking `-0.03em`; line-height `1.02`; `text-wrap: balance`.
- **Body / UI Font**: `'Instrument Sans', system-ui, sans-serif` — Weights `400`, `500`, `600`; body max-width `62ch`; line-height `1.6`; `text-wrap: pretty`.
- **Monospace Font**: `'JetBrains Mono', ui-monospace, monospace` — Weights `400`, `500`; `font-variant-numeric: tabular-nums lining-nums` on all frequencies, tolerances, and dimensions.
- **Rendered sizes (6 fixed roles)**:
  - `--text-display`: `clamp(2.5rem, 1.8rem + 3.4vw, 4.75rem)`
  - `--text-h2`: `clamp(1.75rem, 1.4rem + 1.4vw, 2.5rem)`
  - `--text-h3`: `clamp(1.18rem, 1.08rem + 0.4vw, 1.38rem)`
  - `--text-body`: `1rem` (`16px`)
  - `--text-sm`: `0.875rem` (`14px`)
  - `--text-xs`: `0.75rem` (`12px`)
- **Weights**: 3 active weights (`400`, `500`, `600`).

## 4. Spatial Grid & Geometry
- **Max Container**: `84rem` (`1344px`) with `clamp(1rem, 3.2vw, 3rem)` outer inline padding.
- **Primary Layout Motif**: Asymmetric `7fr / 5fr` hero instrument split, sticky-left dissection narrative paired with scrolling mechanical telemetry, shared `1px` hairline architectural matrix (`gap: 1px`), and semantic specification ledger table.
- **Corner Radius Scale**: `2px` technical tags/kbd, `4px` controls/inputs, `8px` primary instrument frames (`R_outer = R_inner + padding` strictly enforced on nested docks).
- **Blur Budget**: `none` — opaque calibrated surfaces and `1px` hairlines only; zero floating blur orbs or backdrop-filter haze.
- **Asset & Runtime Budget**: Zero external raster hero photos (all mechanical visuals generated via procedural WebGL geometry, procedural canvas micro-textures, and crisp vector telemetry); production JS bundle focused cleanly on Three.js, GSAP, Lenis, and React.

## 5. Motion & Affordances
- **Curve & Timing**: `cubic-bezier(0.22, 1, 0.36, 1)` — `160ms` micro control states, `320ms` theme/mode morph, `600ms` 3D camera inspection flights.
- **Interactive States**: Subtle luminance shift on hover, `translateY(1px)` active press compression, `2px solid var(--accent)` focus-visible outline with `3px` offset. Zero hover-scale on content cards.
- **Reduced Motion & Offscreen**: Tiered `prefers-reduced-motion: reduce` disables Lenis smooth scroll, parallax, and auto-spin while preserving manual step inspection and <=160ms opacity/color transitions. WebGL loop pauses automatically when offscreen via `IntersectionObserver` or when user activates the visible `Pause Movement` control.

## 6. Anti-Patterns Specific to This Brand
- Never render glowing neon cyberpunk purple/cyan auras or floating sci-fi rings around a Swiss mechanical watch movement.
- Never fabricate sales counts, auction prices, celebrity endorsements, or unverified accuracy claims; label bench tolerances explicitly as Calibre K-04 engineering target specifications.
- Never hide the hero headline or primary 3D canvas behind a preloader curtain or `opacity: 0` delay.
