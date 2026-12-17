import { createContext } from 'react';
import type { LayoutRectangle } from 'react-native';

/** Where a cell reports its frame (useDayCover's `frame`); the list provides it. */
export const CellFrames = createContext<(key: string, frame: LayoutRectangle | null) => void>(
  () => undefined,
);
