import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell, type AppShellProps } from './AppShell';

vi.mock('@tanstack/react-router', () => ({
  Outlet: () => <p>page</p>,
  useChildMatches: () => [{}],
  useRouterState: () => '/teacher/students',
}));
vi.mock('@ab/web-kit/components/channel/presence/use-presence-self', () => ({
  usePresenceSelf: () => undefined,
}));
vi.mock('@/components/shell/nav/tab-title', () => ({ useTabTitle: () => undefined }));
vi.mock('./AdminLayout', () => ({
  AdminLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock('./FixedTopBarLayout', () => ({
  FixedTopBarLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock('./TopBarLayout', () => ({
  TopBarLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock('@ab/web-kit/push/WebPushBanner/WebPushBanner', () => ({
  WebPushBanner: () => <aside aria-label="push offer" />,
}));

const LAYOUTS: readonly [string, Pick<AppShellProps, 'nav' | 'topNav'>][] = [
  ['the admin sidebar', { nav: <nav /> }],
  ['the teacher top bar', { topNav: <nav /> }],
  ['the plain top bar', {}],
];

describe('AppShell asks for browser push (R-NOT-01)', () => {
  it.each(LAYOUTS)('%s: once, above the page', (_, layout) => {
    render(<AppShell title="t" home="/teacher" {...layout} />);
    const offer = screen.getByRole('complementary', { name: 'push offer' });
    expect(screen.getAllByRole('complementary')).toHaveLength(1);
    const [first, second] = [...screen.getByRole('main').children];
    expect(first?.contains(offer)).toBe(true);
    expect(second?.textContent).toBe('page');
  });
});
