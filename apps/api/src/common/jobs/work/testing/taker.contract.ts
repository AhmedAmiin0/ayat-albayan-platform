import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import type { WorkJob } from '@/common/jobs/work/work.types';
import type { TakerHarness, TakerHarnessFactory } from './taker.contract.types';

const jobOf = <P extends z.ZodObject>(h: TakerHarness<P>, attempt = 1): WorkJob<P> => ({
  item: 1,
  attempt,
  payload: h.payload,
  signal: new AbortController().signal,
});

/** What every taker must hold: a process may die at any point, and an item may come too late. */
export function takerContract<P extends z.ZodObject>(
  kind: string,
  make: TakerHarnessFactory<P>,
): void {
  describe(`WorkTaker contract: ${kind}`, () => {
    it('is the taker of this kind, and its payload fits its spec', () => {
      const { taker, payload } = make();
      expect(taker.spec.kind).toBe(kind);
      expect(taker.spec.payload.parse(payload)).toEqual(payload);
    });

    it('made twice: the second time changes nothing and tells nobody', async () => {
      const h = make();
      await expect(h.taker.take(jobOf(h))).resolves.toEqual({ state: 'done' });
      const once = h.seen();
      expect(once.state).toBe('made');
      await expect(h.taker.take(jobOf(h))).resolves.toEqual({ state: 'done' });
      expect(h.seen()).toEqual(once);
    });

    it.each(Object.keys(make().cuts))(
      'cut at «%s»: the next try makes it, and tells once',
      async (at) => {
        const whole = make();
        await whole.taker.take(jobOf(whole));
        const h = make();
        h.cuts[at]?.();
        await expect(h.taker.take(jobOf(h))).rejects.toThrow();
        expect(h.seen().state).toBe('waiting');
        await expect(h.taker.take(jobOf(h, 2))).resolves.toEqual({ state: 'done' });
        expect(h.seen()).toEqual(whole.seen());
      },
    );

    it('comes too late: ends quietly, nothing made, nobody told', async () => {
      const h = make();
      h.overtake();
      await expect(h.taker.take(jobOf(h))).resolves.toEqual({ state: 'done' });
      expect(h.seen()).toEqual({ state: 'waiting', told: 0 });
    });

    it('given up: a person sees it failed; a late try makes nothing and ends the same way', async () => {
      const h = make();
      await expect(h.taker.gaveUp(jobOf(h, 4), 'threw')).resolves.toBe(true);
      expect(h.seen()).toEqual({ state: 'failed', told: 0 });
      await expect(h.taker.take(jobOf(h, 4))).resolves.toEqual({ state: 'failed', code: 'threw' });
      expect(h.seen()).toEqual({ state: 'failed', told: 0 });
    });

    it('given up twice, for the end of the first was lost: a person is still told', async () => {
      const h = make();
      await h.taker.gaveUp(jobOf(h, 4), 'threw');
      await expect(h.taker.gaveUp(jobOf(h, 5), 'threw')).resolves.toBe(true);
      expect(h.seen()).toEqual({ state: 'failed', told: 0 });
    });

    it('given up when overtaken: the newer one is left alone', async () => {
      const h = make();
      h.overtake();
      await expect(h.taker.gaveUp(jobOf(h, 4), 'threw')).resolves.toBe(false);
      expect(h.seen().state).toBe('waiting');
    });

    it('given up after it was made: it stays made, and nothing was given up', async () => {
      const h = make();
      await h.taker.take(jobOf(h, 3));
      const made = h.seen();
      await expect(h.taker.gaveUp(jobOf(h, 4), 'stopped_midway')).resolves.toBe(false);
      expect(h.seen()).toEqual(made);
    });
  });
}
