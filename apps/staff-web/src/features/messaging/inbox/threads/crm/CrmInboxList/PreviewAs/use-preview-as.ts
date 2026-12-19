import type { StaffTree } from '@ab/client-core';
import { crmInboxPreviewRoleSchema } from '@ab/shared';
import type { SegmentOption } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import { useCrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';

/** The admin's own view first, then the roles a preview shows (the board's order). */
const VIEWS: readonly StaffTree[] = ['admin', 'sales', 'teacher'];

const OPTIONS: SegmentOption<StaffTree>[] = VIEWS.map((value) => ({
  value,
  label: t.crm.inbox.screen.roles[value],
}));

/** The admin's own view, or another role's (sales, teacher) read with `as`. */
export function usePreviewAs() {
  const { preview, setPreview } = useCrmScope();
  const view: StaffTree = preview ?? 'admin';
  return {
    options: OPTIONS,
    view,
    preview,
    pick: (next: StaffTree) => setPreview(crmInboxPreviewRoleSchema.safeParse(next).data),
  };
}
