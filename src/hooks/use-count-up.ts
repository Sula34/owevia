import { useEffect, useRef, useState } from 'react';

export function useCountUp(target: number, options?: { durationMs?: number; enabled?: boolean }) {
  const durationMs = options?.durationMs ?? 900;
  const enabled = options?.enabled ?? true;
  const previous = useRef(0);
  const [value, setValue] = useState(enabled ? 0 : target);

  useEffect(() => {
    if (!enabled) {
      previous.current = target;
      setValue(target);
      return;
    }

    const from = previous.current;
    const start = Date.now();
    let frame = 0;

    const tick = () => {
      const progress = Math.min(1, (Date.now() - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setValue(from + (target - from) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        previous.current = target;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [durationMs, enabled, target]);

  return value;
}
