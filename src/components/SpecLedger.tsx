import { BeatRateHz, ThemeMode } from '../three/TourbillonScene';
import { OscilloscopeCanvas } from './OscilloscopeCanvas';

interface SpecLedgerProps {
  beatHz: BeatRateHz;
  theme: ThemeMode;
  paused: boolean;
  reducedMotion: boolean;
  onBeatHzChange: (next: BeatRateHz) => void;
}

const METALLURGY_ROWS = [
  {
    code: 'Ti-6Al-4V',
    component: 'Case, Bezel & Tourbillon Carriage',
    finish: 'Radial satin brushing, 45° hand-beveled anglage',
    density: '4.43 g/cm³',
  },
  {
    code: 'CuBe2',
    component: 'Center & Third Going Train Wheels',
    finish: 'Circular sunburst graining, gilded involute flanks',
    density: '8.25 g/cm³',
  },
  {
    code: 'Al2O3:Cr',
    component: '33 Synthetic Corundum Pivot Jewels',
    finish: 'Olive-drilled oil sinks, mirror-polished cap stones',
    density: '3.98 g/cm³',
  },
  {
    code: 'SiO2 / Al2O3',
    component: 'Domed Box Sapphire Crystal',
    finish: 'Dual-side colorless anti-reflective vapor deposition',
    density: '2,000 HV',
  },
];

const LEDGER_SPECS = [
  { parameter: 'Reference Designation', value: 'Calibre K-04 (Prototype Series)', note: 'Manual-wind openworked' },
  { parameter: 'Case Diameter', value: '40.50 mm', note: 'Grade 5 Titanium or DLC Carbon' },
  { parameter: 'Total Case Thickness', value: '9.40 mm', note: 'Including domed sapphire crystal' },
  { parameter: 'Lug-to-Lug Span', value: '47.20 mm', note: 'Curved down-turned horn profile' },
  { parameter: 'Movement Weight', value: '14.80 g', note: 'Mainplate + bridges + train' },
  { parameter: 'Oscillation Frequency', value: '28,800 vph (4.0 Hz)', note: 'Bench-tested across 3, 4, and 5 Hz' },
  { parameter: 'Target Daily Rate', value: '-1.0 / +2.0 s/day', note: '6-position bench engineering target' },
  { parameter: 'Power Reserve', value: '72 hours', note: 'Twin series-coupled barrels' },
  { parameter: 'Component Count', value: '248 parts', note: 'Including 33 jewel bearings' },
  { parameter: 'Water Resistance', value: '50 m / 5 ATM', note: 'Twin fluorocarbon gasket crown' },
];

export function SpecLedger({
  beatHz,
  theme,
  paused,
  reducedMotion,
  onBeatHzChange,
}: SpecLedgerProps) {
  return (
    <>
      <section id="calibre" className="section-matrix" aria-labelledby="matrix-heading">
        <div className="container">
          <div className="section-header-split">
            <div>
              <span className="eyebrow">METROLOGY & METALLURGY</span>
              <h2 id="matrix-heading" className="section-title">
                Measured acoustics, alloy composition, and case geometry.
              </h2>
            </div>
            <p className="prose-body">
              All tolerances reflect Calibre K-04 bench engineering targets measured prior to
              individual numbered casing in Biel/Bienne.
            </p>
          </div>

          <div className="hairline-matrix">
            <div className="matrix-cell matrix-cell-wide">
              <div className="matrix-cell-head">
                <h3 className="cell-title">Acoustic Beat-Rate Calibration</h3>
                <div className="inline-hz-switch" role="group" aria-label="Select oscilloscope frequency">
                  {([3, 4, 5] as BeatRateHz[]).map((hz) => (
                    <button
                      key={hz}
                      type="button"
                      className={beatHz === hz ? 'seg-btn is-active' : 'seg-btn'}
                      aria-pressed={beatHz === hz}
                      onClick={() => onBeatHzChange(hz)}
                    >
                      {hz} Hz
                    </button>
                  ))}
                </div>
              </div>
              <OscilloscopeCanvas
                beatHz={beatHz}
                theme={theme}
                paused={paused}
                reducedMotion={reducedMotion}
              />
              <p className="cell-caption">
                Changing frequency here updates both the acoustic impulse waveform and the live 3D
                tourbillon escapement cadence above.
              </p>
            </div>

            <div className="matrix-cell">
              <span className="mono-label">CASE PROPORTIONS</span>
              <h3 className="cell-title">Axial Envelope</h3>
              <dl className="dimension-list">
                <div className="dimension-row">
                  <dt>Case Diameter</dt>
                  <dd className="mono-value">40.50 mm</dd>
                </div>
                <div className="dimension-row">
                  <dt>Total Profile</dt>
                  <dd className="mono-value">9.40 mm</dd>
                </div>
                <div className="dimension-row">
                  <dt>Movement Height</dt>
                  <dd className="mono-value">4.85 mm</dd>
                </div>
                <div className="dimension-row">
                  <dt>Lug-to-Lug</dt>
                  <dd className="mono-value">47.20 mm</dd>
                </div>
                <div className="dimension-row">
                  <dt>Tourbillon Aperture</dt>
                  <dd className="mono-value">11.40 mm</dd>
                </div>
              </dl>
            </div>

            <div className="matrix-cell matrix-cell-full">
              <span className="mono-label">MATERIAL SPECIMENS</span>
              <h3 className="cell-title">Metallurgical Finish Schedule</h3>
              <div className="metallurgy-grid">
                {METALLURGY_ROWS.map((item) => (
                  <div key={item.code} className="metallurgy-item">
                    <div className="metallurgy-top">
                      <span className="mono-value is-accent-text">{item.code}</span>
                      <span className="mono-label">{item.density}</span>
                    </div>
                    <p className="metallurgy-part">{item.component}</p>
                    <p className="cell-caption">{item.finish}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="specifications"
        className="section-ledger"
        aria-labelledby="specifications-heading"
      >
        <div className="container">
          <div className="section-header-split">
            <div>
              <span className="eyebrow">TECHNICAL DOSSIER</span>
              <h2 id="specifications-heading" className="section-title">
                Calibre K-04 Engineering Ledger
              </h2>
            </div>
            <p className="prose-body">
              Complete bench parameters for the K-04 manual-wind architecture. Figures denote target
              production specifications for Atelier Batch 01.
            </p>
          </div>

          <div className="table-scroll-shell">
            <table className="spec-table">
              <caption className="sr-only">
                Calibre K-04 technical specifications, dimensions, and target tolerances
              </caption>
              <thead>
                <tr>
                  <th scope="col">Parameter</th>
                  <th scope="col">Engineering Specification</th>
                  <th scope="col">Bench Notes</th>
                </tr>
              </thead>
              <tbody>
                {LEDGER_SPECS.map((row) => (
                  <tr key={row.parameter}>
                    <th scope="row">{row.parameter}</th>
                    <td className="mono-value">{row.value}</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
