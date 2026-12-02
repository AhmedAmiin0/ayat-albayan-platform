import type { SalesFamilyStudent } from '@ab/shared';
import { t } from '@ab/web-kit';
import type {
  StepParts,
  StepPartsInput,
  StepView,
  StepViewInput,
  StartCheck,
  SubmitButtonInput,
} from './SalesSubscribeStep.types';

const SAVE_LABELS = { idle: t.salesMoney.saveSubscription, busy: t.salesMoney.saving };
const LINK_LABELS = { idle: t.paymentLinks.create, busy: t.paymentLinks.creating };

/** The start fields' problem shown under them, none when they pass. */
export const startError = (checked: StartCheck): string | null =>
  checked.ok ? null : t.salesMoney.error[checked.code];

/** Online payment is for her own children only, and only when card payments are on. */
export const canPayOnline = (stripe: boolean, child: SalesFamilyStudent | undefined): boolean =>
  stripe && child !== undefined && child.mine !== false;

const blocked = (b: SubmitButtonInput): boolean => (b.online ? !b.linkReady : b.savePending);
const pending = (b: SubmitButtonInput): boolean => (b.online ? b.linkPending : b.savePending);

export const submitDisabled = (b: SubmitButtonInput): boolean => b.studentId === '' || blocked(b);

export function submitLabel(b: SubmitButtonInput): string {
  const labels = b.online ? LINK_LABELS : SAVE_LABELS;
  return pending(b) ? labels.busy : labels.idle;
}

/** The form parts shown: the quote or the card link once a student is picked, by pay method. */
export function stepParts(v: StepPartsInput): StepParts {
  const picked = v.studentId !== '';
  return {
    methods: v.canOnline,
    quote: picked && !v.online,
    link: picked && v.online,
    teacher: picked,
    saveError: !v.online && v.saveError,
    linkError: v.online && v.linkError,
  };
}

/** What the dialog shows for the step's current state. */
export function stepView(v: StepViewInput): StepView {
  const { studentId, online, save, pay } = v;
  const button = {
    studentId,
    online,
    savePending: save.isPending,
    linkReady: pay.ready,
    linkPending: pay.create.isPending,
  };
  const errors = { saveError: save.isError, linkError: pay.create.isError };
  return {
    parts: stepParts({ studentId, online, canOnline: v.canOnline, ...errors }),
    disabled: submitDisabled(button),
    label: submitLabel(button),
    childName: v.child?.name ?? '',
  };
}
