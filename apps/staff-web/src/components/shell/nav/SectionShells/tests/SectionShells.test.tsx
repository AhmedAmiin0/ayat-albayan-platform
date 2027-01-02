import { USER_ROLES } from '@ab/catalog';
import { t } from '@ab/web-kit';
import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminShell, AssistantShell, PortalShell, SalesShell, SHELL_OF, TeacherShell } from '@/components/shell/nav/SectionShells/SectionShells';

const inboxRealtime = vi.hoisted(() => vi.fn<(enabled: boolean) => void>());
interface Shown {
  wide?: boolean;
  unread?: number;
  titles?: { to: string; label: string }[];
}
const appShell = vi.hoisted(() => vi.fn<(props: Shown) => null>(() => null));
vi.mock('@/components/shell/layout/AppShell', () => ({ AppShell: appShell }));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({ usePermissions: () => ({ permissions: [], can: () => true }) }));
vi.mock('@/features/sales/sales/use-sales-unread', () => ({ useSalesUnread: () => 7 }));
vi.mock('@/components/shell/nav/use-nav-counts', () => ({ useNavCounts: () => ({}) }));
// The calls provider (docs/28) has its own tests; here it only passes the shell through.
vi.mock('@/features/messaging/inbox', () => ({
  CallProvider: ({ children }: { children: ReactNode }) => children,
  useInboxRealtime: inboxRealtime,
}));
// The contacts and staff switches read the public settings; these tests are about the shells only.
vi.mock('@/features/messaging/contacts', () => ({
  contactsNavCan: (can: unknown) => can,
  useContactsOn: () => true,
}));
vi.mock('@/features/people/staff', () => ({
  hrNavCan: (can: unknown) => can,
  useHrPartOn: () => true,
}));

// R-ACC-01: /account opens inside the shell each base role normally gets.
describe('SHELL_OF', () => {
  it('maps every base role to its own shell', () => {
    expect(Object.keys(SHELL_OF).sort()).toEqual([...USER_ROLES].sort());
    expect(SHELL_OF).toEqual({
      admin: AdminShell,
      teacher: TeacherShell,
      sales: SalesShell,
      assistant: AssistantShell,
      guardian: PortalShell,
      student: PortalShell,
    });
  });
});

describe('the wide frame (owner 2026-10-20)', () => {
  it('the assistant (sales) shell gives every page the chat\'s full width; the teacher\'s keeps the cap', () => {
    render(<SalesShell />);
    expect(appShell.mock.lastCall?.[0].wide).toBe(true);
    render(<TeacherShell />);
    expect(appShell.mock.lastCall?.[0].wide).toBeFalsy();
  });
});

describe('the inbox over realtime (docs/12 §15)', () => {
  it('the admin and sales shells join it; the teacher, assistant and portal shells never do', () => {
    inboxRealtime.mockClear();
    render(<AdminShell />);
    render(<SalesShell />);
    expect(inboxRealtime.mock.calls).toEqual([[true], [true]]);
    for (const Shell of [TeacherShell, AssistantShell, PortalShell]) render(<Shell />);
    expect(inboxRealtime).toHaveBeenCalledTimes(2);
  });
});

describe('the tab title (docs/65 UX-9)', () => {
  it('the sales shell hands its unread count to the shell, which writes the tab title', () => {
    render(<SalesShell />);
    expect(appShell.mock.lastCall?.[0].unread).toBe(7);
    render(<AdminShell />);
    expect(appShell.mock.lastCall?.[0].unread).toBeUndefined();
  });

  it('the pages of the lessons in a leave have a title, though the menu has no row for them', () => {
    render(<AdminShell />);
    expect(appShell.mock.lastCall?.[0].titles).toContainEqual({
      to: '/admin/leave-lessons',
      label: t.hr.standIn.web.title,
    });
  });
});
