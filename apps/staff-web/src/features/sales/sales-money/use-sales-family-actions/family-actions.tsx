import type { SalesFamilyStudent } from '@ab/shared';
import { t } from '@ab/web-kit';
import { SalesPrimaryAction } from '@/features/sales/sales-money/SalesPrimaryAction';
import { menuItem } from './menu-item';
import type { ActionSet, Choice, FamilyActionsInput } from './use-sales-family-actions.types';

const owesSomething = (s: SalesFamilyStudent) => s.open.length > 0;

/** One entry per action: an only child opens it at once; several are picked in a dialog. */
function choiceItems({ choices, state }: FamilyActionsInput, kind: Choice) {
  const { title, list, open } = choices[kind];
  const [only] = list;
  if (!only) return [];
  return [menuItem(kind, title, () => (list.length === 1 ? open(only) : state.setChoosing(kind)))];
}

export function familyActions(input: FamilyActionsInput): ActionSet {
  const { students, compact, state } = input;
  const subscribe = () => state.setOpened({ start: 'subscribe' });
  const due = students.filter((s) => s.renew_due);
  const single = due.length === 1 ? due[0] : undefined;
  const studentId = single ? { studentId: single.id } : {};
  const renew = () => state.setOpened({ start: 'subscribe', renew: true, ...studentId });
  const transfer = () => state.setOpened({ start: 'transfer' });
  const items = [
    ...(due.length > 0 ? [menuItem('subscribe', t.salesMoney.newSubscription, subscribe)] : []),
    ...(students.some(owesSomething)
      ? [menuItem('transfer', t.salesMoney.recordTransfer, transfer)]
      : []),
    ...choiceItems(input, 'course'),
    ...choiceItems(input, 'trial'),
  ];
  const primary =
    due.length > 0 ? (
      <SalesPrimaryAction compact={compact} icon="box" label={t.students.renew} onClick={renew} />
    ) : (
      <SalesPrimaryAction
        compact={compact}
        icon="plus"
        label={t.salesMoney.newSubscription}
        onClick={subscribe}
      />
    );
  return { primary, items };
}
