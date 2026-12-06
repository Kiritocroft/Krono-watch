import { useCallback, useEffect, useRef, useState } from 'react';

export function useEscapementAudio() {
  const [enabled, setEnabled] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const phaseRef = useRef(0);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      if (next && !ctxRef.current) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctxRef.current = new AudioCtor();
      }
      if (next && ctxRef.current?.state === 'suspended') {
        void ctxRef.current.resume();
      }
      return next;
    });
  }, []);

  const triggerTick = useCallback(() => {
    const ctx = ctxRef.current;
    if (!enabled || !ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const isTock = phaseRef.current % 2 === 1;
    phaseRef.current += 1;

    // Synthesize a dry Swiss pallet-fork metallic impulse (high-Q ping + micro click)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTock ? 4450 : 5120, now);
    osc.frequency.exponentialRampToValueAtTime(isTock ? 1680 : 1920, now + 0.018);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  }, [enabled]);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, []);

  return { audioEnabled: enabled, toggleAudio: toggle, triggerTick };
}
