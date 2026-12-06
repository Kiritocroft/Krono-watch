import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowDown, Pause, Play, Scan } from 'lucide-react';
import { AllocationForm } from './components/AllocationForm';
import { DissectionRail, MECHANICAL_CHAPTERS, MechanicalChapter } from './components/DissectionRail';
import { SpecLedger } from './components/SpecLedger';
import { TourbillonStage } from './components/TourbillonStage';
import { useEscapementAudio } from './hooks/useEscapementAudio';
import { useReducedMotion } from './hooks/useReducedMotion';
import { BeatRateHz, CameraPreset, ThemeMode } from './three/TourbillonScene';

gsap.registerPlugin(ScrollTrigger);

function getInitialQueryState(): {
  theme: ThemeMode;
  explode: number;
  camera: CameraPreset;
  beatHz: BeatRateHz;
} {
  const params = new URLSearchParams(window.location.search);
  const rawTheme = params.get('theme');
  const theme: ThemeMode = rawTheme === 'xray' ? 'xray' : 'light';

  const rawExplode = Number.parseFloat(params.get('explode') ?? '0');
  const explode = Number.isNaN(rawExplode) ? 0 : Math.min(Math.max(rawExplode, 0), 1);

  const rawCamera = params.get('camera');
  const validCameras: CameraPreset[] = ['dial', 'tourbillon', 'profile', 'train'];
  const camera: CameraPreset = validCameras.includes(rawCamera as CameraPreset)
    ? (rawCamera as CameraPreset)
    : 'dial';

  const rawHz = Number.parseInt(params.get('hz') ?? '4', 10);
  const beatHz: BeatRateHz = rawHz === 3 || rawHz === 5 ? rawHz : 4;

  return { theme, explode, camera, beatHz };
}

export function App() {
  const initial = getInitialQueryState();
  const reducedMotion = useReducedMotion();
  const { audioEnabled, toggleAudio, triggerTick } = useEscapementAudio();

  const [theme, setTheme] = useState<ThemeMode>(initial.theme);
  const [beatHz, setBeatHz] = useState<BeatRateHz>(initial.beatHz);
  const [explode, setExplode] = useState<number>(initial.explode);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(initial.camera);
  const [paused, setPaused] = useState<boolean>(false);
  const [activeChapterId, setActiveChapterId] = useState<string>(MECHANICAL_CHAPTERS[0].id);

  const appRootRef = useRef<HTMLDivElement | null>(null);
  const workbenchSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Keyboard shortcuts for fast workbench calibration (ignored inside form fields)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'x') {
        setTheme((prev) => (prev === 'xray' ? 'light' : 'xray'));
      } else if (key === 'e') {
        setExplode((prev) => (prev > 0.3 ? 0 : 0.85));
      } else if (key === 'p') {
        setPaused((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Canonical GSAP + Lenis single-ticker sync, disabled under prefers-reduced-motion
  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const updateLenis = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const chapters = gsap.utils.toArray<HTMLElement>('[data-chapter-id]');
      chapters.forEach((el) => {
        const chapterId = el.dataset.chapterId;
        if (!chapterId) return;

        ScrollTrigger.create({
          trigger: el,
          start: 'top 56%',
          end: 'bottom 44%',
          onEnter: () => setActiveChapterId(chapterId),
          onEnterBack: () => setActiveChapterId(chapterId),
        });
      });

      gsap.utils.toArray<HTMLElement>('.spec-table tbody tr').forEach((row) => {
        gsap.from(row, {
          y: 12,
          opacity: 0,
          duration: 0.42,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: row,
            start: 'top 92%',
            once: true,
          },
        });
      });
    }, appRootRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
    };
  }, [reducedMotion]);

  const handleSelectChapter = useCallback(
    (chapter: MechanicalChapter, jumpToWorkbench: boolean) => {
      setActiveChapterId(chapter.id);
      setCameraPreset(chapter.camera);
      setExplode(chapter.explode);
      setTheme(chapter.suggestedTheme);
      if (jumpToWorkbench) {
        workbenchSectionRef.current?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [reducedMotion]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'xray' ? 'light' : 'xray'));
  }, []);

  return (
    <div ref={appRootRef} className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-lockup">
            <a href="#top" className="brand-wordmark">
              KRONO
            </a>
            <span className="brand-ref mono-label">REF. K-04 · BIEL</span>
          </div>

          <nav className="primary-nav" aria-label="Primary">
            <a href="#dissection" className="nav-link">
              Dissection
            </a>
            <a href="#calibre" className="nav-link">
              Metrology
            </a>
            <a href="#specifications" className="nav-link">
              Ledger
            </a>
            <a href="#reserve" className="nav-link">
              Dossier
            </a>
          </nav>

          <div className="header-controls">
            <button
              type="button"
              className={theme === 'xray' ? 'btn-header is-accent' : 'btn-header'}
              aria-pressed={theme === 'xray'}
              onClick={toggleTheme}
            >
              <Scan size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{theme === 'xray' ? 'Editorial' : 'X-Ray'}</span>
            </button>

            <button
              type="button"
              className="btn-header"
              aria-pressed={paused}
              onClick={() => setPaused((prev) => !prev)}
              aria-label={paused ? 'Resume 3D movement animation' : 'Pause 3D movement animation'}
            >
              {paused ? (
                <Play size={16} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Pause size={16} strokeWidth={1.5} aria-hidden="true" />
              )}
              <span className="hide-xs">{paused ? 'Run' : 'Pause'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section
          id="top"
          ref={workbenchSectionRef}
          className="hero-section"
          aria-labelledby="hero-heading"
        >
          <div className="container hero-grid">
            <div className="hero-editorial">
              <p className="eyebrow">CALIBRE K-04 · FLYING TOURBILLON</p>
              <h1 id="hero-heading" className="display-heading">
                Precision exposed to the tenth of a second.
              </h1>
              <p className="hero-lead">
                An openworked Swiss mechanical calibre machined in Grade 5 titanium. Inspect the
                coupled gear train, separate all seven axial layers in real time, and switch into
                the X-Ray cutaway to trace escapement kinematics.
              </p>

              <div className="hero-actions">
                <button
                  type="button"
                  className="btn-primary-action"
                  onClick={() => {
                    if (theme === 'xray') {
                      setTheme('light');
                      setExplode(0);
                      setCameraPreset('dial');
                    } else {
                      setTheme('xray');
                      setExplode(0.82);
                      setCameraPreset('profile');
                    }
                  }}
                >
                  {theme === 'xray' ? 'Return to Editorial View' : 'Open X-Ray Cutaway'}
                </button>
                <a href="#dissection" className="btn-secondary-link">
                  <span>Read Mechanical Anatomy</span>
                  <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>

              <dl className="hero-metrics" aria-label="Key Calibre K-04 bench metrics">
                <div className="hero-metric-cell">
                  <dt className="mono-label">FREQUENCY</dt>
                  <dd className="mono-value">{(beatHz * 7200).toLocaleString('en-US')} vph</dd>
                </div>
                <div className="hero-metric-cell">
                  <dt className="mono-label">POWER RESERVE</dt>
                  <dd className="mono-value">72 hours</dd>
                </div>
                <div className="hero-metric-cell">
                  <dt className="mono-label">JEWELS / PARTS</dt>
                  <dd className="mono-value">33 / 248</dd>
                </div>
              </dl>
            </div>

            <div className="hero-workbench">
              <TourbillonStage
                theme={theme}
                beatHz={beatHz}
                explode={explode}
                cameraPreset={cameraPreset}
                paused={paused}
                reducedMotion={reducedMotion}
                audioEnabled={audioEnabled}
                onThemeChange={setTheme}
                onBeatHzChange={setBeatHz}
                onExplodeChange={setExplode}
                onCameraPresetChange={setCameraPreset}
                onPausedChange={setPaused}
                onToggleAudio={toggleAudio}
                onTick={triggerTick}
              />
            </div>
          </div>
        </section>

        <DissectionRail
          activeChapterId={activeChapterId}
          onSelectChapter={handleSelectChapter}
        />

        <SpecLedger
          beatHz={beatHz}
          theme={theme}
          paused={paused}
          reducedMotion={reducedMotion}
          onBeatHzChange={setBeatHz}
        />

        <AllocationForm />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="brand-wordmark">KRONO</span>
            <p className="cell-caption">
              Independent Mechanical Horology Monograph · Calibre K-04 Interactive Workbench.
            </p>
          </div>

          <div className="footer-shortcuts" aria-label="Keyboard shortcuts">
            <span className="shortcut-item">
              <kbd>X</kbd> X-Ray Mode
            </span>
            <span className="shortcut-item">
              <kbd>E</kbd> Explode Assembly
            </span>
            <span className="shortcut-item">
              <kbd>P</kbd> Pause Movement
            </span>
          </div>

          <a href="#top" className="footer-top-link">
            Return to 3D Workbench
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
