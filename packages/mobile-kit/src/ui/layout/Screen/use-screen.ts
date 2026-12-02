import { use } from 'react';
import type { Edge } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { useTabBarInset } from '../tab-bar-inset';
import { FullScreenContext } from './full-screen';
import type { ScreenLayout } from './Screen.types';

const BODY = { paddingHorizontal: 16, paddingTop: 8, gap: 16 } as const;
/** A chat, and a list screen's header blocks (title, search, pills): the tight 8pt rhythm. */
const TIGHT_BODY = { paddingHorizontal: 16, paddingTop: 8, gap: 8 } as const;

const edgesOf = (full: boolean): Edge[] => (full ? ['top', 'bottom'] : ['top']);

const bodyOf = (tight: boolean, inset: number) =>
  tight ? { flex: 1, ...TIGHT_BODY, paddingBottom: 0 } : { flex: 1, ...BODY, paddingBottom: inset };

/** The safe-area edges and the body styles of one screen. */
export function useScreen({ chat, list, sheet }: ScreenLayout) {
  const bar = useTabBarInset();
  const { color } = useTheme();
  const fullScreen = use(FullScreenContext);
  const inset = sheet === true ? 0 : bar;
  return {
    background: color.margin,
    edges: edgesOf(chat === true || fullScreen),
    scrollContent: { ...BODY, paddingBottom: 24 + inset },
    body: bodyOf(chat === true || list === true, inset),
  };
}
