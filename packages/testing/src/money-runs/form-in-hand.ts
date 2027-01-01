import { type Aim, aimedAt } from './aim';
import type { FormDriver, FormLine } from './money-runs.types';
import type { MoneyServer } from './money-server.types';
import { type Rules, rulesOf } from './rules';

interface FormInHand {
  open: () => Promise<void>;
  close: () => Promise<void>;
  enter: (amount: number) => Promise<void>;
  press: (times: number) => Promise<void>;
  /** A touch at once, on the form as it is drawn. */
  touch: () => unknown;
  answer: () => void;
  anHour: () => Promise<void>;
  /** All that was under way is drawn, and the person has read it. */
  settle: () => Promise<void>;
  done: () => void;
}

interface Reading {
  form: FormDriver;
  rules: Rules;
  aim: Aim;
  /** `waits`: an answer came, which the form has to tell. */
  at: { waits: boolean };
  close: () => Promise<void>;
}

/** Draws the form and reads what it tells: a payment that is done with is wanted no more. */
const readerOf =
  ({ form, rules, aim, at, close }: Reading) =>
  async (): Promise<void> => {
    await form.settle();
    const said = form.told();
    if (at.waits) rules.heard(said);
    at.waits = false;
    for (const told of said) {
      rules.told(told);
      // The window closes a moment after the answer, and a finger may be quicker.
      if (told.said === 'recorded') form.press();
      await form.settle();
      aim.another();
      if (told.said === 'recorded') await close();
    }
    aim.seesTheSum();
  };

/** The form with the person who uses it, and wants one payment at a time. */
export function formInHand(
  formOn: (line: FormLine) => FormDriver,
  server: MoneyServer,
): FormInHand {
  const form = formOn(server.line);
  const rules = rulesOf(server);
  const aim = aimedAt(server);
  const at = { open: false, waits: false, old: false };
  const close = async (): Promise<void> => {
    if (at.open) await form.close();
    // A lost payment of over an hour ago was known to this form alone.
    if (at.old) aim.missedSome();
    Object.assign(at, { open: false, old: false });
  };
  const settle = readerOf({ form, rules, aim, at, close });
  return {
    close,
    settle,
    open: async () => {
      if (at.open) return;
      server.now.form += 1;
      server.sums.readAgain();
      aim.seesTheSum();
      at.open = await form.open();
      if (at.open) await form.enter(aim.amount());
    },
    enter: async (amount) => {
      aim.change(amount);
      if (at.open) await form.enter(amount);
    },
    press: async (times) => {
      if (!at.open) return;
      await form.enter(aim.amount());
      for (let i = 0; i < times; i += 1) form.press();
    },
    touch: () => at.open && form.press(),
    answer: () => {
      if (!server.answer()) return;
      at.waits = at.open;
      if (!at.open) aim.missedSome();
    },
    anHour: async () => {
      server.dropAll();
      await settle();
      await form.anHour();
      if (at.open) at.old = true;
      else aim.missedSome();
    },
    done: rules.done,
  };
}
