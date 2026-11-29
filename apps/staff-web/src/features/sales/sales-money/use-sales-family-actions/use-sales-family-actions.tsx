import type { SalesFamilyStudent, ThreadView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { RegistrationCheckTrigger } from '@/features/sales/sales';
import { useInboxMode, useMaySend } from '@/features/messaging/inbox';
import { salesFamilyQuery } from '@/features/sales/sales-money/api';
import { familyActions } from './family-actions';
import { familyChoices } from './family-choices';
import { leadActions } from './lead-actions';
import { SalesFamilyDialogs } from './SalesFamilyDialogs';
import type { SalesFamilyActions, SalesFamilyActionsInput } from './use-sales-family-actions.types';
import { useSalesFamilyState } from './use-sales-family-state';

const NO_ACTIONS: SalesFamilyActions = { primary: null, items: [], dialogs: null };

const isSalesFamily = (mode: string, thread: ThreadView) =>
  mode === 'sales' && Boolean(thread.guardian_id);

const familyStudents = (sales: boolean, list: SalesFamilyStudent[] | undefined) =>
  sales ? (list ?? []) : [];

/** No child is named on any action. */
export function useSalesFamilyActions(input: SalesFamilyActionsInput): SalesFamilyActions {
  const { thread, compact = false } = input;
  const mode = useInboxMode();
  const sales = isSalesFamily(mode, thread);
  const family = useQuery({ ...salesFamilyQuery(thread.phone_e164), enabled: sales });
  // A payment link's text goes into the box wherever a text goes.
  const canSend = useMaySend(thread);
  const { can } = usePermissions();
  const check = can('students.check_registration');
  const state = useSalesFamilyState();
  if (mode !== 'sales') return NO_ACTIONS;
  const students = familyStudents(sales, family.data?.students);
  const choices = familyChoices(students, state);
  const chosen = state.choosing ? choices[state.choosing] : null;
  const checkItem = check
    ? [<RegistrationCheckTrigger key="check" onClick={() => state.setChecking(true)} />]
    : [];
  const dialogs = <SalesFamilyDialogs {...{ state, thread, students, canSend, chosen }} />;
  const mayLink = can('leads.link_family') && check;
  const actions =
    students.length === 0
      ? leadActions({ thread, compact, mayLink, state })
      : familyActions({ students, compact, choices, state });
  return { primary: actions.primary, items: [...checkItem, ...actions.items], dialogs };
}
