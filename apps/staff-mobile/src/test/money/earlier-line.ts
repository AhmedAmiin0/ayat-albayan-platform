import { t } from '@ab/mobile-kit';

const literally = (text: string) => text.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);

/** The start of what a form says of an earlier payment, whether or not it names the rest yet. */
export const earlierLine = (amount: string): RegExp => {
  const [start = ''] = t.payments.bookedEarlier.split('. ');
  return new RegExp(`^${literally(start.replace('{amount}', amount))}`);
};
