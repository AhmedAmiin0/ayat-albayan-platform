import { useState } from 'react';

/** The unpaid package the save failure offers to cancel; once cancelled the save starts over. */
export function useCancelAsk(onCancelled: () => void) {
  const [id, setId] = useState<string | null>(null);
  return {
    id,
    ask: setId,
    close: () => setId(null),
    done: () => {
      setId(null);
      onCancelled();
    },
  };
}
