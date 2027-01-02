import { deviceNowMs } from '@ab/client-core';
import { focusManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

/** When the app last came back to the front, on the device's clock; 0 before it has. */
export function useReturnedAt(): number {
  const [at, setAt] = useState(0);
  useEffect(
    () => focusManager.subscribe((inFront) => setAt((last) => (inFront ? deviceNowMs() : last))),
    [],
  );
  return at;
}
