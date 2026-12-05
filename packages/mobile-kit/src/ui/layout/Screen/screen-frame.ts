import { space } from '../../../theme';

const BODY = { paddingHorizontal: space[4], paddingTop: space[2], gap: space[4] } as const;
/** A chat, and a list screen's header blocks (title, search, pills): the tight 8pt rhythm. */
const TIGHT_BODY = { ...BODY, gap: space[2] } as const;
/** A scroll screen's last row ends this far above the tab bar. */
const SCROLL_END = space[5];

const TOP_ONLY = ['top'] as const;
const TOP_AND_BOTTOM = ['top', 'bottom'] as const;

/** A tab screen leaves the bottom to the tab bar; a chat or a screen above the tabs owns it. */
export const screenEdges = (ownsBottom: boolean) => (ownsBottom ? TOP_AND_BOTTOM : TOP_ONLY);

/** A tight body (chat, list) runs its last child under the bar; the rest stop above it. */
export function screenBody(tight: boolean, inset: number) {
  const rhythm = tight ? TIGHT_BODY : BODY;
  return { flex: 1, ...rhythm, paddingBottom: tight ? 0 : inset };
}

export const scrollContent = (inset: number) => ({ ...BODY, paddingBottom: SCROLL_END + inset });
