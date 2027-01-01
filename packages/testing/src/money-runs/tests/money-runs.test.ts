import { describe, expect, it } from 'vitest';
import { type Answer, type FormDriver, type FormLine, holdsInEveryRun, type Told } from '..';

interface Flaws {
  /** Makes an id for every press. */
  newIds?: boolean;
  /** Says of every answer that it is this payment. */
  deaf?: boolean;
  /** Says of an answer on a sum that moved that it is an earlier payment. */
  guesses?: boolean;
  /** Says nothing of its answers. */
  silent?: boolean;
  /** Can be pressed again until it is closed. */
  staysOn?: boolean;
}

/** A form without a screen: one id until the server answers, and what the server says of it. */
const plainForm =
  ({ newIds, deaf, guesses, silent, staysOn }: Flaws) =>
  (line: FormLine): FormDriver => {
    const app = { id: 0, made: 0, sending: false };
    const form = { amount: 0, done: false, told: [] as Told[] };
    const id = () => {
      if (app.id === 0 || newIds) app.id = app.made += 1;
      return `r${app.id}`;
    };
    const tell = (said: Told['said'], of: string) => {
      form.done = said === 'recorded' && !staysOn;
      if (!silent) form.told.push({ said, id: of });
    };
    const isOff = () => app.sending || form.done || (app.id === 0 && !line.isFresh());
    const judge = (sent: number, answer: Answer, movedBy: number): Told['said'] => {
      const another = !deaf && answer.replayed && answer.amount !== sent;
      const guessed = guesses === true && movedBy !== sent;
      return another || guessed ? 'earlier' : 'recorded';
    };
    const press = async () => {
      if (isOff()) return;
      const [sent, of, before] = [form.amount, id(), line.paid()];
      app.sending = true;
      const answer = await line.send(of, sent).catch(() => null);
      app.sending = false;
      if (answer === null) return;
      app.id = 0;
      tell(judge(sent, answer, line.paid() - before), of);
    };
    return {
      open: async () => {
        form.done = false;
        return true;
      },
      close: async () => undefined,
      enter: async (amount) => {
        if (!app.sending) form.amount = amount;
      },
      press: () => void press(),
      settle: () => new Promise((done) => setTimeout(done, 0)),
      anHour: async () => undefined,
      told: () => form.told.splice(0),
    };
  };

describe('holdsInEveryRun', () => {
  it('passes a form that keeps its id and repeats what the server says', async () => {
    await holdsInEveryRun(plainForm({}), { runs: 60 });
  });

  it.each<[string, Flaws]>([
    ['makes an id for every press', { newIds: true }],
    ['calls another amount recorded', { deaf: true }],
    ['guesses from the sum', { guesses: true }],
    ['says nothing', { silent: true }],
    ['can be pressed after it is done', { staysOn: true }],
  ])('fails a form that %s', async (_what, flaws) => {
    await expect(holdsInEveryRun(plainForm(flaws), { runs: 60 })).rejects.toThrow(
      'Property failed',
    );
  });
});
