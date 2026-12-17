import { Outlet, useChildMatches, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Cartouche, WebPushBanner } from '@ab/web-kit';
import { usePresenceSelf } from '@/features/platform/presence';
import { RouteFade } from './RouteFade';
import { AdminLayout } from './AdminLayout';
import { FixedTopBarLayout } from './FixedTopBarLayout';
import { titleFor, type NavTitleItem } from '@/components/shell/nav/nav-title';
import { useTabTitle } from '@/components/shell/nav/tab-title';
import { TopBarLayout, type SectionHome } from './TopBarLayout';

export interface AppShellProps {
  /** Cartouche title of the section home (/admin, /teacher, /portal). */
  title: string;
  /** Where the logo mark of the compact bar links. */
  home: SectionHome;
  /** The fihris; when given, the admin sidebar layout, otherwise the teacher/guardian top bar. */
  nav?: ReactNode;
  /** Links under the top bar (the teacher's own pages); top-bar layout only. */
  topNav?: ReactNode;
  /** The section's pages (nav items and a few deeper pages): the compact bar's page title. */
  titles?: readonly NavTitleItem[];
  /** Top-bar layout only: every page gets the chat's full width and frame (the assistant's shell). */
  wide?: boolean;
  /** What the section home shows instead of the title cartouche (the family portal's one page). */
  homePage?: ReactNode;
  /** Unread chats, put before the page in the tab title (the sales shell). */
  unread?: number;
}

/** Only the page content scrolls (docs/07 §7); every signed-in user is tracked online (docs/33). */
export function AppShell(props: AppShellProps) {
  const { title, home, nav, topNav, titles = [], wide, homePage } = props;
  usePresenceSelf();
  const isHome = useChildMatches().length === 0;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const bar = { home, title: isHome ? title : titleFor(pathname, titles, title) };
  useTabTitle(bar.title, props.unread);
  // The banner sits outside RouteFade so «later» survives navigation; the wrapper collapses
  // while the banner renders nothing, leaving no gap above the page.
  const content = (
    <>
      <div className="shrink-0 pb-3 empty:hidden">
        <WebPushBanner />
      </div>
      <RouteFade>{isHome ? (homePage ?? <Cartouche>{title}</Cartouche>) : <Outlet />}</RouteFade>
    </>
  );
  if (nav)
    return (
      <AdminLayout nav={nav} title={bar.title}>
        {content}
      </AdminLayout>
    );
  if (topNav)
    return (
      <FixedTopBarLayout topNav={topNav} bar={bar} wide={wide}>
        {content}
      </FixedTopBarLayout>
    );
  return <TopBarLayout bar={bar}>{content}</TopBarLayout>;
}
