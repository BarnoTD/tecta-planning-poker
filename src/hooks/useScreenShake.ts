import { useCallback, useRef } from 'react';

interface ShakeConfig {
  intensity?: number;
  duration?: number;
}

export default function useScreenShake() {
  const elRef = useRef<HTMLDivElement | null>(null);

  const shake = useCallback((config?: ShakeConfig) => {
    const intensity = config?.intensity ?? 4;
    const duration = config?.duration ?? 300;
    const el = elRef.current;
    if (!el) return;

    const style = el.style;
    const origTransform = style.transform;

    style.setProperty('--shake-intensity', `${intensity}px`);
    style.setProperty('--shake-duration', `${duration}ms`);
    style.animation = 'none';
    void el.offsetHeight;
    style.animation = `screen-shake ${duration}ms ease-out`;
    el.classList.add('screen-shake');

    setTimeout(() => {
      style.animation = '';
      el.classList.remove('screen-shake');
      style.transform = origTransform;
    }, duration);
  }, []);

  const register = useCallback((el: HTMLDivElement | null) => {
    elRef.current = el;
  }, []);

  return { shake, register };
}
