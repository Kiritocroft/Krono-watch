import { useEffect, useState } from 'react';

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('reduce') === '1') return true;
    return window.matchMedia ? window.matchMedia(REDUCE_QUERY).matches : false;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reduce') === '1') {
      setReduced(true);
      return;
    }
    const mq = window.matchMedia(REDUCE_QUERY);
    const onChange = () => setReduced(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
