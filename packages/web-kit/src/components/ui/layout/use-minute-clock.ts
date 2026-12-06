import { currentServerNow } from '@ab/client-core';
import { useEffect, useState } from 'react';

/** The server's time, re-rendered on every server minute boundary. */
export function useMinuteClock(): Date {
  const [now, setNow] = useState(currentServerNow);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const schedule = () => {
      id = setTimeout(
        () => {
          setNow(currentServerNow());
          schedule();
        },
        60_000 - (currentServerNow().getTime() % 60_000),
      );
    };
    schedule();
    return () => clearTimeout(id);
  }, []);
  return now;
}
