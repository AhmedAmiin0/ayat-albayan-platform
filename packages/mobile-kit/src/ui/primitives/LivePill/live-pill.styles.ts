import { space } from '../../../theme';

/** The dot is 6pt: half the pill's 12pt of air. */
const DOT = space[1] + space[1] / 2;

export const PILL = {
  shell: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[1],
    paddingHorizontal: space[2],
    borderRadius: space[3],
  },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
} as const;
