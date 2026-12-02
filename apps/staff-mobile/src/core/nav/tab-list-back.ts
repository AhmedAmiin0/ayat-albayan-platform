/**
 * Lists reachable from a row but not drawn as tabs (TabItem.under, TeacherTabs): back opens the
 * list they are opened from, not Today.
 */
export const UNDER_TAB_OWNER = new Map<string, string>([
  ['/teacher/reports', '/teacher/students'],
  ['/teacher/chats', '/teacher/more'],
]);

/** What Android's back needs to decide on a tab's stack (useTabListBack). */
export interface TabBackState {
  /** The focused path, e.g. '/sales/students/12'. */
  pathname: string;
  /** The tab's route name (its folder), e.g. 'students'. */
  tab: string;
  /** This tab is the focused one. */
  focused: boolean;
  /** The focused stack holds a screen beneath (router.canDismiss). */
  canDismiss: boolean;
}

/** The tab's own list in a path: '/sales/students/12' in tab 'students' → '/sales/students'. */
export function tabListOf(pathname: string, tab: string): string | null {
  const parts = pathname.split('/');
  const at = parts.indexOf(tab, 1);
  return at < 0 ? null : parts.slice(0, at + 1).join('/');
}

const isAlone = (s: TabBackState): boolean => s.focused && !s.canDismiss;

const isLoneDetail = (s: TabBackState, list: string | null): list is string =>
  isAlone(s) && list !== null && list !== s.pathname;

const underOwner = (s: TabBackState): string | null =>
  isAlone(s) ? (UNDER_TAB_OWNER.get(s.pathname) ?? null) : null;

/**
 * The list to replace a lone detail screen with on Android's back (an under list: its owner's), or
 * null to leave back to the navigators (a screen beneath: pop; a tab's own list: Today).
 */
export function tabListBack(s: TabBackState): string | null {
  const list = tabListOf(s.pathname, s.tab);
  return isLoneDetail(s, list) ? list : underOwner(s);
}
