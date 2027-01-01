import { t } from '@ab/mobile-kit';

const literally = (text: string) => text.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);

const startOf = (text: string, amount: string): RegExp => {
  const [start = ''] = text.split('. ');
  return new RegExp(`^${literally(start.replace('{amount}', amount))}`);
};

/** The start of what a form says of an earlier payment, whether or not it names the rest yet. */
export const earlierLine = (amount: string): RegExp => startOf(t.payments.bookedEarlier, amount);

/** And of one with the amount that was entered: it may be this very payment. */
export const sameLine = (amount: string): RegExp => startOf(t.payments.bookedSame, amount);

const before = (text: string): string => literally(text.split('{amount}')[0] ?? text);

/** Either of them, of any amount. */
export const namesEarlier = new RegExp(
  `${before(t.payments.bookedEarlier)}|${before(t.payments.bookedSame)}`,
);
