import type { QuotedPrice } from '@ab/client-core';
import { parseAmount } from '@ab/money';
import { useState } from 'react';
import { t } from '@ab/web-kit';

/** Off sends the default body. */
export interface CustomPriceBody { customPrice?: number }

interface Typed { key: string; text: string }

interface Opts {
  quote: QuotedPrice | undefined;
  /** false while the form has no student (or pays online): never a field, never a key. */
  active: boolean;
}

const keyOf = (q: QuotedPrice | undefined): string => (q ? `${q.afterDiscount} ${q.currency}` : '');
const quotedText = (q: QuotedPrice | undefined): string => (q ? String(q.afterDiscount) : '');
const textOf = (typed: Typed | null, q: QuotedPrice | undefined): string =>
  typed?.key === keyOf(q) ? typed.text : quotedText(q);

/** The price typed for a quote; another quote starts it anew. */
function useTypedPrice(quote: QuotedPrice | undefined) {
  const [typed, setTyped] = useState<Typed | null>(null);
  // Typed before any quote: the first one that comes is of the same package.
  if (typed?.key === '' && quote) setTyped({ ...typed, key: keyOf(quote) });
  return {
    text: textOf(typed, quote),
    setText: (text: string) => setTyped({ key: keyOf(quote), text }),
    clear: () => setTyped(null),
  };
}

/** Off uses the quote; on sends the typed `customPrice`, restarted by a new quote. */
export function useCustomPrice({ quote, active }: Opts) {
  const [on, setOn] = useState(false);
  const { text, setText, clear } = useTypedPrice(quote);
  const [tried, setTried] = useState(false);
  const shown = active && on;
  const value = parseAmount(text);
  const invalid = tried && value === null;
  const typedBody = value === null ? null : { customPrice: value };
  return {
    on: shown,
    quote,
    text,
    error: invalid ? t.subscriptions.customPrice.invalid : null,
    toggle: {
      on,
      onChange: (next: boolean) => {
        setOn(next);
        clear();
        setTried(false);
      },
    },
    setText,
    /** The body's extra, or null while the typed price is not an amount. */
    body: shown ? typedBody : ({} satisfies CustomPriceBody),
    /** Shows the error of a typed price that is not an amount. */
    check: () => setTried(shown),
  };
}

export type CustomPrice = ReturnType<typeof useCustomPrice>;
