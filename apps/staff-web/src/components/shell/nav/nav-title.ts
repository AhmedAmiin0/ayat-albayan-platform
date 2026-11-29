/** A nav link as the top bar's title needs it: where it goes and what it is called. */
export interface NavTitleItem {
  to: string;
  label: string;
}

const covers = (pathname: string, item: NavTitleItem) =>
  pathname === item.to || pathname.startsWith(`${item.to}/`);
const longer = (item: NavTitleItem, best: NavTitleItem | undefined) =>
  !best || item.to.length > best.to.length;

/**
 * The phone/tablet top bar's page title (one compact bar): the label of the nav
 * item whose path is the longest prefix of `pathname`; the section home (`home`) otherwise.
 */
export function titleFor(
  pathname: string | undefined,
  items: readonly NavTitleItem[],
  home: string,
): string {
  if (!pathname) return home;
  const best = items
    .filter((item) => covers(pathname, item))
    .reduce<NavTitleItem | undefined>((top, item) => (longer(item, top) ? item : top), undefined);
  return best?.label ?? home;
}
