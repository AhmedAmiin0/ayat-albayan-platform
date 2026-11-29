import { useEffect, useState } from 'react';

const MINUTE = 60_000;

/** A display clock that ticks every minute, for a countdown label only. */
export function useMinuteNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), MINUTE);
    return () => clearInterval(id);
  }, []);
  return now;
}
