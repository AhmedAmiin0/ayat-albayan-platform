import type { BroadcastPerson, LeftOutReason } from '../../../messaging';

const AT = '2027-01-02T08:00:00.000Z';

const BASE: BroadcastPerson = {
  id: 'b7200000-0000-4000-8000-000000000001',
  contact_id: 'b7200000-0000-4000-8000-000000000002',
  name: 'عميل تجريبي',
  outcome: 'waiting',
  reason: null,
  error_code: null,
  sent_at: null,
  replied_at: null,
};

interface PersonBuilder {
  sent: () => PersonBuilder;
  failed: (code: string) => PersonBuilder;
  leftOut: (reason: LeftOutReason) => PersonBuilder;
  nameHidden: () => PersonBuilder;
  build: () => BroadcastPerson;
}

/** One row of a campaign's report: `aBroadcastPerson().leftOut('stopped').build()`. */
export function aBroadcastPerson(row: BroadcastPerson = BASE): PersonBuilder {
  const next = (over: Partial<BroadcastPerson>) => aBroadcastPerson({ ...row, ...over });
  return {
    sent: () => next({ outcome: 'sent', sent_at: AT }),
    failed: (code) => next({ outcome: 'failed', error_code: code, sent_at: AT }),
    leftOut: (reason) => next({ outcome: 'left_out', reason }),
    nameHidden: () => next({ name: null }),
    build: () => row,
  };
}
