import { ArrowUpRight } from 'lucide-react';
import { CameraPreset, ThemeMode } from '../three/TourbillonScene';

export interface MechanicalChapter {
  index: string;
  id: string;
  title: string;
  subsystem: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  material: string;
  camera: CameraPreset;
  explode: number;
  suggestedTheme: ThemeMode;
}

export const MECHANICAL_CHAPTERS: MechanicalChapter[] = [
  {
    index: '01',
    id: 'barrel',
    title: 'Twin Coaxial Mainspring Barrel',
    subsystem: 'Torque Delivery · 11 o’clock Axis',
    summary:
      'Series-coupled twin barrels unwind across 72 hours of linear torque, reducing amplitude drop between full wind and hour sixty-four. Openworked ratchet teeth expose mainspring coil tension directly through the dial side.',
    metricLabel: 'Torque Flatness',
    metricValue: '72.0 h',
    material: 'Nivaflex NM Alloy / Grade 5 Ti',
    camera: 'train',
    explode: 0.28,
    suggestedTheme: 'light',
  },
  {
    index: '02',
    id: 'train',
    title: 'Openworked Involute Going Train',
    subsystem: 'Center, Third & Fourth Wheels',
    summary:
      'Four spoked beryllium-copper and stainless wheels transfer torque from the ratchet drum to the tourbillon carriage. Each pinion pivots on synthetic corundum rubies seated directly inside the chamfered mainplate.',
    metricLabel: 'Total Gear Ratio',
    metricValue: '1 : 60.0',
    material: 'CuBe2 Beryllium Copper / Corundum',
    camera: 'profile',
    explode: 0.72,
    suggestedTheme: 'light',
  },
  {
    index: '03',
    id: 'tourbillon',
    title: '60-Second Flying Tourbillon Cage',
    subsystem: 'Cantilevered Carriage · 6 o’clock Aperture',
    summary:
      'Supported exclusively from its lower sapphire-jewel bearing with no upper bridge obstructing the dial plane, the three-arm titanium carriage completes one rotation per minute to average vertical positional rate errors.',
    metricLabel: 'Carriage Mass',
    metricValue: '0.29 g',
    material: 'CNC Grade 5 Titanium (Ti-6Al-4V)',
    camera: 'tourbillon',
    explode: 0.42,
    suggestedTheme: 'xray',
  },
  {
    index: '04',
    id: 'escapement',
    title: 'Variable-Inertia Balance & Hairspring',
    subsystem: 'Free-Sprung Swiss Lever Regulating Organ',
    summary:
      'Eight peripheral inertia weights replace conventional regulator pins for shock-stable timing. Switch between 21,600, 28,800, and 36,000 vph on the workbench to inspect how the Archimedean spiral breathes under load.',
    metricLabel: 'Reference Frequency',
    metricValue: '28,800 vph',
    material: 'Glucydur Rim / Blued Nivarox Spiral',
    camera: 'tourbillon',
    explode: 0.88,
    suggestedTheme: 'xray',
  },
];

interface DissectionRailProps {
  activeChapterId: string;
  onSelectChapter: (chapter: MechanicalChapter, jumpToWorkbench: boolean) => void;
}

export function DissectionRail({
  activeChapterId,
  onSelectChapter,
}: DissectionRailProps) {
  const active =
    MECHANICAL_CHAPTERS.find((c) => c.id === activeChapterId) ?? MECHANICAL_CHAPTERS[0];

  return (
    <section id="dissection" className="section-dissection" aria-labelledby="dissection-heading">
      <div className="container">
        <div className="dissection-grid">
          <div className="dissection-sticky">
            <span className="eyebrow">ANATOMY OF CALIBRE K-04</span>
            <h2 id="dissection-heading" className="section-title">
              Four mechanical assemblies aligned on a 9.4 mm vertical stack.
            </h2>
            <p className="prose-body">
              Every wheel, bridge, and ruby seat is exposed without cosmetic cover plates. Select
              any assembly chapter to drive the 3D workbench directly to its inspection angle and
              axial separation depth.
            </p>

            <div className="active-readout" aria-live="polite">
              <div className="readout-row">
                <span className="mono-label">ACTIVE LAYER</span>
                <span className="mono-value">
                  {active.index} / {active.title}
                </span>
              </div>
              <div className="readout-row">
                <span className="mono-label">MATERIAL SPEC</span>
                <span className="mono-value">{active.material}</span>
              </div>
              <div className="readout-row">
                <span className="mono-label">{active.metricLabel.toUpperCase()}</span>
                <span className="mono-value is-accent-text">{active.metricValue}</span>
              </div>
              <div className="readout-row">
                <span className="mono-label">Z-SEPARATION PRESET</span>
                <span className="mono-value">{Math.round(active.explode * 100)}%</span>
              </div>
            </div>
          </div>

          <ol className="chapter-list">
            {MECHANICAL_CHAPTERS.map((chapter) => {
              const isCurrent = chapter.id === active.id;
              return (
                <li
                  key={chapter.id}
                  data-chapter-id={chapter.id}
                  className={isCurrent ? 'chapter-item is-current' : 'chapter-item'}
                >
                  <div className="chapter-head">
                    <span className="chapter-num mono-value">{chapter.index}</span>
                    <span className="mono-label">{chapter.subsystem}</span>
                  </div>
                  <h3 className="chapter-title">{chapter.title}</h3>
                  <p className="prose-body">{chapter.summary}</p>
                  <div className="chapter-footer">
                    <div className="chapter-kv">
                      <span className="mono-label">{chapter.metricLabel}</span>
                      <span className="mono-value">{chapter.metricValue}</span>
                    </div>
                    <button
                      type="button"
                      className="btn-link-action"
                      onClick={() => onSelectChapter(chapter, true)}
                    >
                      <span>Inspect {chapter.index} in 3D</span>
                      <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
