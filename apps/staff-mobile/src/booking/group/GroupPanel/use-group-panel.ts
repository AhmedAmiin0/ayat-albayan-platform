import { t } from '@ab/mobile-kit';
import type { InvoiceDraft } from '@/booking/shared/contract';
import { useBookingMode } from '@/booking/shared/booking-mode';
import {
  addMember,
  familyInvoiceOf,
  familyPhone,
  otherFamilies,
  removeMember,
  setFamilyInvoice,
} from '@/booking/group/group';
import {
  familyInvoiceMissing,
  groupOpen,
  groupStateOf,
  refusedFamily,
} from '@/booking/group/group-body';
import type { GroupMember, GroupState } from '@/booking/group/group.types';
import type { GroupPanelProps } from './GroupPanel.types';

export function useGroupPanel(props: GroupPanelProps) {
  const { draft, update, choice, failure } = props;
  const sales = useBookingMode() === 'sales';
  const state = groupStateOf(draft);
  const families = otherFamilies(state.group);
  const missing = familyInvoiceMissing(draft, choice);
  const refused = refusedFamily(failure, state.group);
  const isRefused = (phone: string) => refused?.phone === phone;
  const onLatest = (change: (s: GroupState) => Partial<GroupState>) =>
    update((latest) => change(groupStateOf(latest)));
  return {
    open: groupOpen({ sales, choice, failure }),
    chatPhone: familyPhone(draft.phone),
    members: state.group,
    families,
    withInvoices: draft.kind !== 'trial' && families.length > 0,
    error: missing ? t.booking.error.invoice_family_missing : null,
    add: (member: GroupMember) => onLatest((s) => addMember(s, member)),
    remove: (id: string) => onLatest((s) => removeMember(s, id)),
    invoiceOf: (phone: string) => familyInvoiceOf(state, phone),
    refusedOf: (phone: string) => (isRefused(phone) ? (refused?.text ?? null) : null),
    setInvoice: (phone: string, invoice: InvoiceDraft | null) => {
      onLatest((s) => ({ familyInvoices: setFamilyInvoice(s, phone, invoice).familyInvoices }));
      if (isRefused(phone)) props.clearFailure();
    },
  };
}
