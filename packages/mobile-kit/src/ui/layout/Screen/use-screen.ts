import { use } from 'react';
import { useTabBarInset } from '../tab-bar-inset';
import { FullScreenContext } from './full-screen';
import { screenBody, screenEdges, scrollContent } from './screen-frame';
import type { ScreenFlags, ScreenView } from './Screen.types';

export function useScreen({ chat, list, sheet }: ScreenFlags): ScreenView {
  const bar = useTabBarInset();
  const fullScreen = use(FullScreenContext);
  const inset = sheet ? 0 : bar;
  return {
    edges: screenEdges(chat || fullScreen),
    body: screenBody(chat || list, inset),
    scrollContent: scrollContent(inset),
  };
}
