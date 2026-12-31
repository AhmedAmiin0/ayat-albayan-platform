import { shape, space } from '../../theme';

/** The badge is 36pt: the glyph's 22 with 7 of air each side (as a card's). */
const BADGE = space[5] + space[3];
/** With less room than this for the words (large text), the button takes a line of its own. */
const WORDS = space[7] * 3;

/** The lesson bar's rows under a chat's header: the running lesson and the call. */
export const LIVE_BAR = {
  shell: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2],
    paddingHorizontal: space[3],
    borderRadius: shape.radius.lg,
    borderWidth: 1,
  },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: { flexGrow: 1, flexShrink: 1, flexBasis: WORDS, minWidth: 0, gap: space[1] },
  action: { flexShrink: 0 },
  /** A bar with the refusal under it, clear of the bar below. */
  stack: { gap: space[2], paddingBottom: space[2] },
} as const;
