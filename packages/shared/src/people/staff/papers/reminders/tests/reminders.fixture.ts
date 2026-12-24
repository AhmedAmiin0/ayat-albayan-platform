import type { HeldPaper } from '../../paper-state';
import { kind } from '../../tests/kind.fixture';
import type { RemindInput } from '../reminders-due.types';

export const ID = { identity: 'identity', contract: 'contract' } as const;

/** Nine in the morning in Riyadh of this day. */
export const on = (day: string) => ({ now: new Date(`${day}T06:00:00Z`), tz: 'Asia/Riyadh' });

export const paper = (id: string, patch: Partial<HeldPaper> = {}): HeldPaper & { id: string } => ({
  id,
  kind_id: ID.identity,
  contract_id: null,
  valid_until: null,
  accepted_at: '2026-01-04T08:00:00.000Z',
  ...patch,
});

type Given = Partial<Omit<RemindInput, 'owner'>> & { ended_on?: string };

export const inputOf = ({ ended_on, ...given }: Given): RemindInput => ({
  kinds: [kind(ID.identity)],
  papers: [],
  contracts: [],
  owner: { ended_on: ended_on ?? null },
  ...given,
});
