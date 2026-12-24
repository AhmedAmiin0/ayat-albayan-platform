import { vi } from 'vitest';
import { z } from 'zod';
import type { WorkEnd } from '@/common/jobs/work/work.schemas';
import type { WorkSpec, WorkTaker } from '@/common/jobs/work/work.types';

// Test helper (not a test): kinds that exist only in the delivery contract.

const payload = z.strictObject({ n: z.int() });
type Payload = typeof payload;
export type ProbeTaker = WorkTaker<Payload>;

export const PROBE_KIND = 'probe.first';
export const PROBE_LIMIT_MS = 200;

const probeSpec = (kind: string): WorkSpec<Payload> => ({
  kind,
  lane: 'paper',
  reaches: 'inside',
  payload,
  subject: (p) => String(p.n),
  key: (p) => String(p.n),
  pausesMs: [10_000, 60_000],
  limitMs: PROBE_LIMIT_MS,
});

export const DONE: WorkEnd = { state: 'done' };

/** A taker whose calls the test counts; it ends every item as done unless told otherwise. */
export function probeTaker(
  take: ProbeTaker['take'] = () => Promise.resolve(DONE),
  kind = PROBE_KIND,
) {
  return {
    spec: probeSpec(kind),
    take: vi.fn(take),
    gaveUp: vi.fn<ProbeTaker['gaveUp']>(() => Promise.resolve()),
    idle: vi.fn(() => Promise.resolve()),
  };
}

/** Opens when the test says so. */
export function gate() {
  let open = (): void => undefined;
  const opened = new Promise<void>((resolve) => (open = resolve));
  return { opened, open: () => open() };
}
