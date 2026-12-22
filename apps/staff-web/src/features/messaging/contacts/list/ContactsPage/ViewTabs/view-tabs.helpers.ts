import {
  CRM_CONTACT_VIEWS,
  crmContactViewSchema,
  type CrmContactCounts,
  type CrmSavedView,
} from '@ab/shared';
import { t } from '@ab/web-kit';

const W = t.crm.contacts.web.list;

/** The four built-in views with their counts, then the person's own saved views. */
export const viewTabs = (counts: CrmContactCounts | undefined, saved: readonly CrmSavedView[]) => [
  ...CRM_CONTACT_VIEWS.map((view) => ({
    value: view,
    label: W.views[view],
    count: counts?.[view],
  })),
  ...saved.map((view) => ({ value: view.id, label: view.name })),
];

/** The filters and saved view a tab shows; a built-in view starts with no other filter. */
export function viewPick(value: string, views: readonly CrmSavedView[]) {
  const builtIn = crmContactViewSchema.safeParse(value);
  if (builtIn.success) return { filters: { view: builtIn.data }, savedId: null };
  const saved = views.find((view) => view.id === value);
  return saved === undefined
    ? { filters: { view: 'all' as const }, savedId: null }
    : { filters: saved.filters, savedId: saved.id };
}

/** The active saved view (one's own) with its menu and delete words, or none. */
export function activeView(views: readonly CrmSavedView[], savedId: string | null) {
  const active = views.find((view) => view.id === savedId) ?? null;
  const name = active?.name ?? '';
  return {
    active,
    menuLabel: W.viewActions.replace('{name}', name),
    deleteText: W.deleteViewConfirm.replace('{name}', name),
  };
}

/** The active saved view's menu: rename it, or delete it after a confirm. */
export const viewMenu = (open: { rename: () => void; remove: () => void }) => [
  { id: 'rename', label: W.renameViewTitle, onSelect: open.rename },
  { id: 'delete', label: W.deleteView, onSelect: open.remove, danger: true },
];
