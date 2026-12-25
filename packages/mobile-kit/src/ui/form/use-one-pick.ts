import { useState } from 'react';

type OnePick = (run: () => Promise<void>) => void;

function onePick(): OnePick {
  let open = false;
  return (run) => {
    if (open) return;
    open = true;
    void run().finally(() => {
      open = false;
    });
  };
}

/**
 * One system picker at a time: the phone refuses a second while the first is open, so a double tap
 * would read as a failed upload. Kept per screen: a pick the phone never answers ends with it.
 */
export function useOnePick(): OnePick {
  const [pick] = useState(onePick);
  return pick;
}
