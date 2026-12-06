import { useEffect, useRef } from 'react';
import { Layers, Pause, Play, RotateCcw, Scan, Volume2, VolumeX } from 'lucide-react';
import {
  BeatRateHz,
  CameraPreset,
  ThemeMode,
  TourbillonScene,
} from '../three/TourbillonScene';

interface TourbillonStageProps {
  theme: ThemeMode;
  beatHz: BeatRateHz;
  explode: number;
  cameraPreset: CameraPreset;
  paused: boolean;
  reducedMotion: boolean;
  audioEnabled: boolean;
  onThemeChange: (next: ThemeMode) => void;
  onBeatHzChange: (next: BeatRateHz) => void;
  onExplodeChange: (next: number) => void;
  onCameraPresetChange: (next: CameraPreset) => void;
  onPausedChange: (next: boolean) => void;
  onToggleAudio: () => void;
  onTick: () => void;
}

const CAMERA_LABELS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'dial', label: 'Dial' },
  { id: 'tourbillon', label: 'Tourbillon' },
  { id: 'profile', label: 'Profile' },
  { id: 'train', label: 'Gear Train' },
];

const BEAT_OPTIONS: Array<{ hz: BeatRateHz; vph: string }> = [
  { hz: 3, vph: '21,600' },
  { hz: 4, vph: '28,800' },
  { hz: 5, vph: '36,000' },
];

export function TourbillonStage(props: TourbillonStageProps) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TourbillonScene | null>(null);
  const tickRef = useRef(props.onTick);
  tickRef.current = props.onTick;

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const instance = new TourbillonScene(
      host,
      {
        theme: props.theme,
        beatHz: props.beatHz,
        explode: props.explode,
        cameraPreset: props.cameraPreset,
        paused: props.paused,
        reducedMotion: props.reducedMotion,
      },
      () => tickRef.current()
    );
    sceneRef.current = instance;
    (
      window as unknown as {
        __kronoRender?: (
          t: number,
          opts?: {
            theme?: ThemeMode;
            beatHz?: BeatRateHz;
            explode?: number;
            cameraPreset?: CameraPreset;
            orbitYaw?: number;
            orbitPitch?: number;
          }
        ) => void;
      }
    ).__kronoRender = (t, opts) => {
      if (opts?.theme) props.onThemeChange(opts.theme);
      if (opts?.beatHz) props.onBeatHzChange(opts.beatHz);
      if (opts?.explode !== undefined) props.onExplodeChange(opts.explode);
      if (opts?.cameraPreset) props.onCameraPresetChange(opts.cameraPreset);
      instance.renderDeterministic(t, opts);
    };

    return () => {
      delete (window as unknown as { __kronoRender?: unknown }).__kronoRender;
      instance.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.updateState({
      theme: props.theme,
      beatHz: props.beatHz,
      explode: props.explode,
      cameraPreset: props.cameraPreset,
      paused: props.paused,
      reducedMotion: props.reducedMotion,
    });
  }, [
    props.theme,
    props.beatHz,
    props.explode,
    props.cameraPreset,
    props.paused,
    props.reducedMotion,
  ]);

  const vphNumber = props.beatHz * 7200;

  return (
    <div className="workbench-frame">
      <div className="workbench-topbar">
        <span className="mono-label">
          CAL. K-04 · {vphNumber.toLocaleString('en-US')} VPH
        </span>
        <div className="workbench-top-actions">
          <button
            type="button"
            className="btn-icon-inline"
            onClick={() => sceneRef.current?.resetOrbit()}
            aria-label="Reset 3D viewing angle"
            title="Reset viewing angle"
          >
            <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className="btn-icon-inline"
            onClick={props.onToggleAudio}
            aria-pressed={props.audioEnabled}
            aria-label={props.audioEnabled ? 'Mute acoustic escapement tick' : 'Enable acoustic escapement tick'}
          >
            {props.audioEnabled ? (
              <Volume2 size={16} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <VolumeX size={16} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{props.audioEnabled ? 'Tick On' : 'Tick Off'}</span>
          </button>
        </div>
      </div>

      <div className="workbench-canvas-wrap">
        <div
          ref={canvasHostRef}
          className="workbench-canvas"
          role="img"
          aria-label={`Interactive 3D Calibre K-04 flying tourbillon movement in ${
            props.theme === 'xray' ? 'Studio X-Ray cutaway' : 'Editorial metallic'
          } mode at ${props.beatHz} Hz and ${Math.round(props.explode * 100)} percent axial separation`}
        />
        <span className="workbench-hint mono-label" aria-hidden="true">
          DRAG TO INSPECT · {props.theme === 'xray' ? 'GLSL X-RAY' : 'GRADE 5 TI'}
        </span>
      </div>

      <div className="workbench-dock">
        <div className="dock-row">
          <div className="dock-group">
            <span className="dock-label" id="camera-group-label">
              Camera Angle
            </span>
            <div className="segmented-row" role="group" aria-labelledby="camera-group-label">
              {CAMERA_LABELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={props.cameraPreset === item.id ? 'seg-btn is-active' : 'seg-btn'}
                  aria-pressed={props.cameraPreset === item.id}
                  onClick={() => props.onCameraPresetChange(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dock-group">
            <span className="dock-label" id="beat-group-label">
              Beat Rate
            </span>
            <div className="segmented-row" role="group" aria-labelledby="beat-group-label">
              {BEAT_OPTIONS.map((item) => (
                <button
                  key={item.hz}
                  type="button"
                  className={props.beatHz === item.hz ? 'seg-btn is-active' : 'seg-btn'}
                  aria-pressed={props.beatHz === item.hz}
                  onClick={() => props.onBeatHzChange(item.hz)}
                >
                  {item.hz} Hz
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="dock-row dock-row-bottom">
          <div className="explode-control">
            <label htmlFor="axial-explode-range" className="dock-label">
              <Layers size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Axial Disassembly</span>
              <span className="mono-value">{Math.round(props.explode * 100)}%</span>
            </label>
            <input
              id="axial-explode-range"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(props.explode * 100)}
              onChange={(e) => props.onExplodeChange(Number(e.target.value) / 100)}
              className="range-slider"
            />
          </div>

          <div className="dock-toggles">
            <button
              type="button"
              className={props.theme === 'xray' ? 'btn-tactile is-accent' : 'btn-tactile'}
              aria-pressed={props.theme === 'xray'}
              onClick={() => props.onThemeChange(props.theme === 'xray' ? 'light' : 'xray')}
            >
              <Scan size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{props.theme === 'xray' ? 'Editorial Light' : 'X-Ray Mode'}</span>
            </button>

            <button
              type="button"
              className="btn-tactile"
              aria-pressed={props.paused}
              onClick={() => props.onPausedChange(!props.paused)}
            >
              {props.paused ? (
                <Play size={16} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Pause size={16} strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{props.paused ? 'Run' : 'Pause'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
