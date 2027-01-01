import { formInHand } from './form-in-hand';
import type { FormDriver, FormLine, Step } from './money-runs.types';
import { moneyServer } from './money-server';
import type { MoneyServer } from './money-server.types';

/** More answers than a run can ask for: a form that never stops sending is broken. */
const LAST_ANSWERS = 30;

/** Plays one run on a form, and then lets every request that is left arrive. */
export async function play(
  formOn: (line: FormLine) => FormDriver,
  run: readonly Step[],
): Promise<MoneyServer> {
  const server = moneyServer();
  const form = formInHand(formOn, server);
  const does: Record<Step['kind'], (amount: number) => unknown> = {
    press: () => form.press(1),
    pressTwice: () => form.press(2),
    answered: form.answer,
    answeredAndPressed: async () => {
      form.answer();
      form.touch();
      await Promise.resolve();
      form.touch();
    },
    lost: server.loseAnswer,
    neverArrives: server.dropRequest,
    arrivesLater: server.delayRequest,
    lateOnesArrive: server.lateOnesArrive,
    close: form.close,
    open: form.open,
    enter: form.enter,
    colleague: server.sums.colleaguePays,
    readsFail: () => server.sums.readable(false),
    read: () => {
      server.sums.readable(true);
      server.sums.readAgain();
    },
    anHour: form.anHour,
  };
  const happens = async ({ kind, amount = 0 }: Step): Promise<void> => {
    await does[kind](amount);
    await form.settle();
  };
  await happens({ kind: 'open' });
  for (const step of run) await happens(step);
  for (let i = 0; i < LAST_ANSWERS && server.waiting() > 0; i += 1)
    await happens({ kind: 'answered' });
  await happens({ kind: 'lateOnesArrive' });
  form.done();
  await happens({ kind: 'close' });
  return server;
}
