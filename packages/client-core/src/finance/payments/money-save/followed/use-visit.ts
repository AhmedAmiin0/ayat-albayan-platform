import { useState } from 'react';
import type { SentSave } from '../money-save.types';

type Saves = readonly SentSave<unknown, unknown>[];

interface Visit {
  target: string;
  /** Marks what is sent during this visit. */
  form: symbol;
  /** The marks of this and of the earlier visits: the form's own saves. */
  forms: readonly symbol[];
  /** The saves that were on their way when a visit began: a form closed too early left them. */
  found: readonly number[];
  /** Their ids, of this visit alone. */
  waited: readonly string[];
}

function visitOf(target: string, saves: Saves, before?: Visit): Visit {
  const form = Symbol('money form');
  const onTheWay = saves.filter(({ status }) => status === 'pending');
  return {
    target,
    form,
    forms: [...(before?.forms ?? []), form],
    found: [...(before?.found ?? []), ...onTheWay.map(({ id }) => id)],
    waited: onTheWay.map(({ mark }) => mark.clientRequestId),
  };
}

/**
 * The form's stay at one target. Picked again, a target may show a sum that counts the form's own
 * lost payment by then: what is entered now may be a second one, as in a form opened anew. The
 * form still follows all that it sent and found before.
 */
export function useVisit(target: string, saves: Saves): Visit {
  const [held, setHeld] = useState(() => visitOf(target, saves));
  if (held.target === target) return held;
  const next = visitOf(target, saves, held);
  setHeld(next);
  return next;
}
