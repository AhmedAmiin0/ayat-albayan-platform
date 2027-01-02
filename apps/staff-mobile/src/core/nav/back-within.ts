import { type Href, router } from 'expo-router';
import { isChatHref, isThreadHref } from './chat-groups';

/**
 * Back inside the current stack when a screen sits beneath (canDismiss), else `fallback`. Never
 * router.canGoBack(): it is also true through the tabs' history, whose back (backBehavior
 * "initialRoute") lands on Today from any lone detail screen.
 */
export function backOr(fallback: () => void): void {
  const go = router.canDismiss() ? () => router.back() : fallback;
  go();
}

/** Back inside the stack, else replace with the tab's own list (`list`). */
export const backWithin = (list: Href): void => backOr(() => router.replace(list));

/**
 * A push into another tab's stack with that tab's list (its initialRouteName, tabStackSettings)
 * loaded beneath, so back shows the list and not Today.
 */
export const pushInTab = (href: Href): void => router.push(href, { withAnchor: true });

/**
 * A chat in front is not laid over itself. The course wizard is always pushed: its student is a
 * query parameter, so navigate would hand an open form to another student.
 */
const openInGroup = (href: string): void =>
  isChatHref(href) ? router.navigate(href) : router.push(href);

/**
 * A tapped push's or bell row's screen: a chat group's as is (the group has no list to anchor, so
 * an anchor would put its first route, «book», beneath), a tab's screen with its list.
 */
export const openPushed = (href: string): void =>
  isThreadHref(href) ? openInGroup(href) : pushInTab(href);
