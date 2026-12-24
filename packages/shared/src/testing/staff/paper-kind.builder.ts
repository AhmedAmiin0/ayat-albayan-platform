import type { PaperAudience, PaperKindKey, StaffPaperKind } from '../../people/staff';

type Seed = Pick<StaffPaperKind, 'id' | 'name' | 'audience' | 'remind_days' | 'keep_months'>;

/** The values every academy starts with (docs/design/hr/SetPapers.dc.html). */
const SEEDS = {
  contract: {
    id: 'f3000000-0000-4000-8000-000000000001',
    name: 'عقد العمل',
    audience: 'everyone',
    remind_days: [60, 30],
    keep_months: 60,
  },
  identity: {
    id: 'f3000000-0000-4000-8000-000000000002',
    name: 'الهوية',
    audience: 'everyone',
    remind_days: [30, 7],
    keep_months: 12,
  },
  ijazah: {
    id: 'f3000000-0000-4000-8000-000000000003',
    name: 'إجازة علمية أو سند',
    audience: 'teachers',
    remind_days: [],
    keep_months: null,
  },
  health_certificate: {
    id: 'f3000000-0000-4000-8000-000000000004',
    name: 'شهادة صحية',
    audience: 'teachers',
    remind_days: [30],
    keep_months: null,
  },
  residence: {
    id: 'f3000000-0000-4000-8000-000000000005',
    name: 'إقامة',
    audience: 'abroad',
    remind_days: [90, 30, 7],
    keep_months: 12,
  },
} as const satisfies Record<PaperKindKey, unknown>;

interface PaperKindBuilder {
  named: (id: string, name: string) => PaperKindBuilder;
  for: (audience: PaperAudience) => PaperKindBuilder;
  optional: () => PaperKindBuilder;
  reminding: (...days: number[]) => PaperKindBuilder;
  off: () => PaperKindBuilder;
  build: () => StaffPaperKind;
}

function kindBuilder(row: StaffPaperKind): PaperKindBuilder {
  return {
    /** One the academy added itself: it has no key. */
    named: (id, name) => kindBuilder({ ...row, id, name, key: null }),
    for: (audience) => kindBuilder({ ...row, audience }),
    optional: () => kindBuilder({ ...row, required: false }),
    reminding: (...remind_days) => kindBuilder({ ...row, remind_days }),
    off: () => kindBuilder({ ...row, active: false }),
    build: () => row,
  };
}

/** A required kind as it is seeded: `aPaperKind('residence').optional().build()`. */
export function aPaperKind(key: PaperKindKey = 'contract'): PaperKindBuilder {
  const seed: Seed = { ...SEEDS[key], remind_days: [...SEEDS[key].remind_days] };
  const position = Object.keys(SEEDS).indexOf(key);
  return kindBuilder({ ...seed, key, required: true, position, active: true });
}
