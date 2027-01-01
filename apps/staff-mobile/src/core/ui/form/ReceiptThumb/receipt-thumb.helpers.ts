import { space, t } from '@ab/mobile-kit';

export const BOX = { small: { width: 48, height: 64 }, large: { width: 120, height: 160 } };

const STACK = { alignItems: 'center', justifyContent: 'center', gap: space[2] } as const;

/**
 * A PDF's tile holds text, which grows with the phone's setting: the large tile grows with it. The
 * small one keeps its size, so its sign has the whole width and stops while it fits on one line.
 */
export const TILE = {
  small: { box: { ...STACK, ...BOX.small }, signGrowth: 1.3 },
  large: {
    box: { ...STACK, width: BOX.large.width, minHeight: BOX.large.height, padding: space[1] },
    signGrowth: undefined,
  },
};

export const pdfLabel = (name: string): string =>
  t.payments.mobile.pdfPicked.replace('{name}', name);
