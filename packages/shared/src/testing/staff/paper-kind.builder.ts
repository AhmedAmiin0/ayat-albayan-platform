import type { PaperAudience, PaperKindKey, StaffPaperKind } from '../../people/staff';

type Seed = Pick<
  StaffPaperKind,
  'id' | 'name_ar' | 'name_en' | 'audience' | 'required' | 'remind_days' | 'keep_months'
>;

/** The values every academy starts with (docs/design/hr/SetPapers.dc.html). */
const SEEDS = {
  contract: {
    id: 'f3000000-0000-4000-8000-000000000001',
    name_ar: 'عقد العمل',
    name_en: 'Work contract',
    audience: 'everyone',
    required: true,
    remind_days: [60, 30],
    keep_months: 60,
  },
  identity: {
    id: 'f3000000-0000-4000-8000-000000000002',
    name_ar: 'الهوية',
    name_en: 'Identity document',
    audience: 'everyone',
    required: true,
    remind_days: [30, 7],
    keep_months: 12,
  },
  ijazah: {
    id: 'f3000000-0000-4000-8000-000000000003',
    name_ar: 'إجازة علمية أو سند',
    name_en: 'Ijazah or chain of transmission',
    audience: 'teachers',
    required: true,
    remind_days: [],
    keep_months: null,
  },
  health_certificate: {
    id: 'f3000000-0000-4000-8000-000000000004',
    name_ar: 'شهادة صحية',
    name_en: 'Health certificate',
    audience: 'teachers',
    required: false,
    remind_days: [30],
    keep_months: null,
  },
  residence: {
    id: 'f3000000-0000-4000-8000-000000000005',
    name_ar: 'إقامة',
    name_en: 'Residence permit',
    audience: 'abroad',
    required: false,
    remind_days: [90, 30, 7],
    keep_months: 12,
  },
} as const satisfies Record<PaperKindKey, unknown>;

interface PaperKindBuilder {
  named: (id: string, nameAr: string) => PaperKindBuilder;
  for: (audience: PaperAudience) => PaperKindBuilder;
  needed: () => PaperKindBuilder;
  optional: () => PaperKindBuilder;
  reminding: (...days: number[]) => PaperKindBuilder;
  off: () => PaperKindBuilder;
  build: () => StaffPaperKind;
}

function kindBuilder(row: StaffPaperKind): PaperKindBuilder {
  return {
    /** One the academy added itself: it has no key and no English name. */
    named: (id, name_ar) => kindBuilder({ ...row, id, name_ar, name_en: null, key: null }),
    for: (audience) => kindBuilder({ ...row, audience }),
    needed: () => kindBuilder({ ...row, required: true }),
    optional: () => kindBuilder({ ...row, required: false }),
    reminding: (...remind_days) => kindBuilder({ ...row, remind_days }),
    off: () => kindBuilder({ ...row, active: false }),
    build: () => row,
  };
}

/** A kind as it is seeded: `aPaperKind('residence').needed().build()`. */
export function aPaperKind(key: PaperKindKey = 'contract'): PaperKindBuilder {
  const seed: Seed = { ...SEEDS[key], remind_days: [...SEEDS[key].remind_days] };
  const position = Object.keys(SEEDS).indexOf(key) + 1;
  return kindBuilder({ ...seed, key, position, active: true });
}
