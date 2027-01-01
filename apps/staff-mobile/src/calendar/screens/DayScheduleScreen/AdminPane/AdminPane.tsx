import { ADMIN_PANES } from './admin-panes';
import type { AdminPaneProps } from './AdminPane.types';
import { useAdminPane } from './use-admin-pane';

/** The admin's period: the detailed or compact day, the week or the month calendar. */
export function AdminPane(props: AdminPaneProps) {
  const d = useAdminPane(props);
  return ADMIN_PANES[props.s.pane](props, d);
}
