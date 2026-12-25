import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import {
  ask,
  claim,
  committedLate,
  endHold,
  finish,
  held,
  offered,
  SECOND,
} from '../../support/platform/work-items';

// Who may be taken now (migration work_items). Two functions answer: due_work offers and claim_work
// hands out, so each case asks both.

const LATER = '2099-01-01T00:00:00Z';

interface Case {
  title: string;
  arrange: (tx: Tx) => Promise<unknown>;
  may: string[];
}

/** a:2 is in hand, and a:1, asked for before it, is committed only now. */
async function newerInHand(tx: Tx): Promise<string> {
  await ask(tx, { subject: 'a', key: 'a:1' });
  await ask(tx, { subject: 'a', key: 'a:2' });
  const [newer] = await claim(tx);
  await committedLate(tx, 'a:1');
  return newer?.id ?? '';
}

/** a:1 has ended, and the time of its hold is over, too. */
const over = (state: string) => async (tx: Tx) => {
  const item = await held(tx);
  await finish(tx, item, { state });
  await endHold(tx, item.id);
};

const CASES: Case[] = [
  {
    title: 'one that was replaced is over, and nobody waits for it',
    arrange: async (tx) => {
      for (const key of ['a:1', 'a:2']) await ask(tx, { subject: 'a', key });
    },
    may: ['a:2'],
  },
  {
    title: 'one that is done is over, also when its hold has passed',
    arrange: over('done'),
    may: [],
  },
  { title: 'so is one that has failed', arrange: over('failed'), may: [] },
  {
    title: 'of two that are open for one subject only the older one',
    arrange: async (tx) => {
      for (const key of ['a:1', 'a:2']) await ask(tx, { subject: 'a', key });
      await committedLate(tx, 'a:1');
    },
    may: ['a:1'],
  },
  {
    title: 'the older one, too, while the newer one is for later',
    arrange: async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      await ask(tx, { subject: 'a', key: 'a:2', dueAt: LATER });
      await committedLate(tx, 'a:1');
    },
    may: ['a:1'],
  },
  {
    title: 'not the one behind an older one in hand',
    arrange: async (tx) => {
      await held(tx);
      await ask(tx, { subject: 'a', key: 'a:2' });
    },
    may: [],
  },
  { title: 'not the older one while a newer one is in hand', arrange: newerInHand, may: [] },
  {
    title: 'the older one once the hold of the newer one is over',
    arrange: async (tx) => endHold(tx, await newerInHand(tx)),
    may: ['a:1'],
  },
  {
    title: 'one whose subject has an older item of another kind',
    arrange: async (tx) => {
      await ask(tx, { subject: 'a', key: 'other', kind: SECOND });
      await ask(tx, { subject: 'a', key: 'a:1' });
    },
    may: ['a:1'],
  },
  {
    title: 'one beside another subject in hand',
    arrange: async (tx) => {
      await held(tx, 'b');
      await ask(tx, { subject: 'a', key: 'a:1' });
    },
    may: ['a:1'],
  },
  {
    title: 'not one that is due later',
    arrange: (tx) => ask(tx, { subject: 'a', key: 'a:1', dueAt: LATER }),
    may: [],
  },
  {
    title: 'not one that is no longer of use',
    arrange: async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      await tx`update public.work_items set useful_until = now() where key = 'a:1'`;
    },
    may: [],
  },
];

test.describe('work items: who may be taken now (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const { title, arrange, may } of CASES) {
    test(title, async () => {
      await rolledBack(async (tx) => {
        await arrange(tx);
        expect(await offered(tx)).toEqual(may);
        expect((await claim(tx, { atOnce: 9, take: 9 })).map((i) => i.key)).toEqual(may);
      });
    });
  }
});
