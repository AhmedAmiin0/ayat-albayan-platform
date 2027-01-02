import { useState } from 'react';
import { pressMemory } from './press-memory';
import type { PressMemory } from './press-memory.types';

/** For a page that opens its room more than once: the last presses, until the page is left. */
export function useKeptPresses(): PressMemory {
  const [memory] = useState(pressMemory);
  return memory;
}
