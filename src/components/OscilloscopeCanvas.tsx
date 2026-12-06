import { useEffect, useRef } from 'react';
import { BeatRateHz, ThemeMode } from '../three/TourbillonScene';

interface OscilloscopeCanvasProps {
  beatHz: BeatRateHz;
  theme: ThemeMode;
  paused: boolean;
  reducedMotion: boolean;
}

export function OscilloscopeCanvas({
  beatHz,
  theme,
  paused,
  reducedMotion,
}: OscilloscopeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ beatHz, theme, paused, reducedMotion });
  stateRef.current = { beatHz, theme, paused, reducedMotion };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let visible = true;
    let phase = 0;
    let lastTime = performance.now();

    const drawFrame = (p: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(Math.round(rect.width), 240);
      const h = Math.max(Math.round(rect.height), 140);

      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isXray = stateRef.current.theme === 'xray';
      const bg = isXray ? '#141418' : '#e6e0d3';
      const gridCol = isXray ? 'rgba(242, 240, 235, 0.1)' : 'rgba(24, 22, 20, 0.1)';
      const inkCol = isXray ? 'rgba(242, 240, 235, 0.45)' : 'rgba(24, 22, 20, 0.42)';
      const accentCol = isXray ? '#f59e0b' : '#a63a17';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Calibrated micrometer grid lines
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 1;
      const cols = 8;
      for (let i = 1; i < cols; i++) {
        const x = Math.round((w / cols) * i) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      const midY = Math.round(h / 2) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      // Secondary balance harmonic wave (monochrome ink)
      const hz = stateRef.current.beatHz;
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const u = x / w;
        const y = midY + Math.sin((u * hz * 2.2 - p * hz) * Math.PI * 2) * (h * 0.24);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Primary escapement impulse trace (single accent hue)
      ctx.strokeStyle = accentCol;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 1) {
        const u = x / w;
        const cycle = (u * hz * 2.2 - p * hz) * 2;
        const local = ((cycle % 1) + 1) % 1;
        // Sharp pallet stone impulse spike followed by damped decay
        let amp = 0;
        if (local < 0.08) {
          amp = Math.sin((local / 0.08) * Math.PI) * 0.92;
        } else if (local < 0.28) {
          const decay = (local - 0.08) / 0.2;
          amp = -Math.sin(decay * Math.PI * 3) * Math.exp(-decay * 3.8) * 0.42;
        }
        const y = midY - amp * (h * 0.38);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0] ? entries[0].isIntersecting : true;
        if (visible) lastTime = performance.now();
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (visible) {
        if (!stateRef.current.paused && !stateRef.current.reducedMotion) {
          phase += dt * 0.32;
        }
        drawFrame(phase);
      }
      rafId = requestAnimationFrame(loop);
    };

    drawFrame(0.35);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const halfBeatMs = (1000 / (beatHz * 2)).toFixed(1);

  return (
    <div className="oscilloscope-module">
      <div className="oscilloscope-meta">
        <span className="mono-label">ESCAPEMENT IMPULSE TRACE</span>
        <span className="mono-value">
          {beatHz} Hz · {halfBeatMs} ms / impulse
        </span>
      </div>
      <canvas
        ref={canvasRef}
        className="oscilloscope-canvas"
        aria-label={`Live escapement acoustic impulse waveform at ${beatHz} Hz, ${halfBeatMs} milliseconds per beat`}
        role="img"
      />
    </div>
  );
}
