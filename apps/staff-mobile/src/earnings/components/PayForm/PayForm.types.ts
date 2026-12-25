import type { PaymentMethod } from '@ab/catalog';
import type { FilterPill } from '@ab/mobile-kit';
import type { TeacherEarningsBalanceView, TeacherEarningView } from '@ab/money';
import type { PayDraft } from '@/earnings/lib/pay-draft';

export interface PayFormProps {
  teacherId: string;
  selected: ReadonlyMap<string, TeacherEarningView>;
  /** What is outstanding in whole is paid when no session is ticked. */
  balance: Pick<TeacherEarningsBalanceView, 'paid' | 'outstanding'>;
  onDone: (replayed: boolean) => void;
}

/** '' = none picked yet: the receipt says which one, so none is preselected. */
export type MethodChoice = PaymentMethod | '';

export interface PayFormView {
  now: Date;
  /** What this pays: the ticked sessions, or everything owed. */
  summary: string;
  draft: PayDraft;
  errors: { amount?: string; method?: string };
  set: (patch: Partial<PayDraft>) => void;
  methods: FilterPill<MethodChoice>[];
  pickMethod: (method: MethodChoice) => void;
  submit: () => void;
  submitLabel: string;
  busy: boolean;
  /** The balance could not be read: a new payment waits until it is. */
  unread: boolean;
  readAgain: () => void;
  /** The lines above the button. */
  problems: string[];
}
