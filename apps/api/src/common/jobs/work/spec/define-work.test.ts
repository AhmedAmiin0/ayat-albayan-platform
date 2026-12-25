import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineWork, requestOf } from './define-work';

const slip = defineWork({
  kind: 'probe.slip',
  lane: 'paper',
  reaches: 'inside',
  payload: z.strictObject({ id: z.string(), version: z.int() }),
  subject: (p) => p.id,
  key: (p) => `${p.id}:${String(p.version)}`,
  pausesMs: [1_000],
  limitMs: 1_000,
});

describe('requestOf: a payload as the row enqueue_work writes', () => {
  it('subject and key come from the spec', () => {
    expect(requestOf(slip, { id: 'a', version: 2 })).toEqual({
      kind: 'probe.slip',
      subject: 'a',
      key: 'a:2',
      payload: { id: 'a', version: 2 },
    });
  });

  it('a payload the spec does not know never becomes a row', () => {
    const stray = { id: 'a', version: 2, name: 'x' };
    expect(() => requestOf(slip, stray)).toThrow();
  });
});
