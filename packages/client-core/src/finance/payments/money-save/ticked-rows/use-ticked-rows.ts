import { useState } from 'react';

interface Ticks {
  /** What is paid by now, as the server says; undefined until it is read. */
  paid: number | undefined;
  /** The payment form is open. */
  held: boolean;
}

type Rows<TRow> = ReadonlyMap<string, TRow>;

interface TickedRows<TRow> {
  ticked: Rows<TRow>;
  setTicked: (next: (rows: Rows<TRow>) => Rows<TRow>) => void;
}

/**
 * The rows ticked for a payment, with what they owed when they were ticked. Once the paid sum has
 * moved that is old and the ticks go: a payment whose answer was lost would be offered again. An
 * open form keeps them, because it may have to send the same payment again.
 */
export function useTickedRows<TRow>({ paid, held }: Ticks): TickedRows<TRow> {
  const [at, setAt] = useState<{ rows: Rows<TRow>; paid: number | undefined }>(() => ({
    rows: new Map(),
    paid,
  }));
  if (!held && at.paid !== paid) setAt({ rows: at.paid === undefined ? at.rows : new Map(), paid });
  return {
    ticked: at.rows,
    setTicked: (next) => setAt((now) => ({ ...now, rows: next(now.rows) })),
  };
}
