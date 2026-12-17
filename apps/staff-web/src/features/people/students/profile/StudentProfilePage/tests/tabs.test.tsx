import { studentProfileFixture } from '@ab/shared/testing';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { StudentProfilePage } from '@/features/people/students/profile/StudentProfilePage';
import type { StudentTab } from '@/features/people/students/profile/StudentProfilePage';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
const can = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const stub = vi.hoisted(() => (name: string) => async () => {
  const { createElement } = await import('react');
  return { [name]: () => createElement('p', null, name) };
});
vi.mock('@/features/finance/subscriptions/balance/BalanceCard/BalanceCard', stub('BalanceCard'));
vi.mock('@/features/teaching/course-actions', stub('CourseCardPanel'));
vi.mock('@/features/people/students/profile/StudentPayments', stub('StudentPayments'));
vi.mock('@/features/people/students/profile/StudentInvoices', stub('StudentInvoices'));
vi.mock(
  '@/features/finance/price-versions/PricePlanSection/PricePlanSection',
  stub('PricePlanSection'),
);
vi.mock('@/features/people/students/recordings/StudentRecordings', stub('StudentRecordings'));
vi.mock(
  '@/features/people/students/profile/StudentProfileForm/StudentProfileForm',
  stub('StudentProfileForm'),
);
vi.mock('@/features/people/students/duplicates/SiblingMerge', stub('SiblingMerge'));
vi.mock('@/features/teaching/student-channel', stub('MonitorChannel'));
vi.mock('@/features/reporting/activity/EntityActivity', stub('EntityActivity'));

const tabs = t.students.tabs;
const SISTER = { id: 's2', code: 'AB-0002', name: 'مريم', status: 'trial' as const };
const STUDENT = studentProfileFixture({ id: 's1', teacher: null });

function renderTab(tab: StudentTab, over: Partial<typeof STUDENT> = {}) {
  routeFetch(apiFetch, [
    ['/students/s1/', []],
    ['/students/s1', { ...STUDENT, ...over }],
  ]);
  const onTab = vi.fn();
  renderWithClient(<StudentProfilePage studentId="s1" tab={tab} onTab={onTab} />);
  return onTab;
}

const tabNames = () => screen.getAllByRole('tab').map((b) => b.textContent);

beforeEach(() => {
  apiFetch.mockReset();
  can.mockReset().mockReturnValue(true);
});

describe('StudentProfilePage tabs (UX-R2-17)', () => {
  it('the course tab holds the course card and balance, not payments or the form', async () => {
    renderTab('course');
    expect(await screen.findByText('CourseCardPanel')).toBeTruthy();
    expect(screen.getByText('BalanceCard')).toBeTruthy();
    expect(screen.queryByText('StudentPayments')).toBeNull();
    expect(screen.queryByText('PricePlanSection')).toBeNull();
    expect(screen.queryByText('StudentProfileForm')).toBeNull();
  });

  it('the payments tab holds the price plan, payments and invoices only', async () => {
    renderTab('payments');
    expect(await screen.findByText('StudentPayments')).toBeTruthy();
    expect(screen.getByText('PricePlanSection')).toBeTruthy();
    expect(screen.getByText('StudentInvoices')).toBeTruthy();
    expect(screen.queryByText('CourseCardPanel')).toBeNull();
  });

  it('the data tab holds the form; the activity tab the log', async () => {
    renderTab('data');
    expect(await screen.findByText('StudentProfileForm')).toBeTruthy();
    expect(screen.queryByText('EntityActivity')).toBeNull();
  });

  it('a tab press asks the route for that tab', async () => {
    const onTab = renderTab('course');
    fireEvent.click(await screen.findByRole('tab', { name: tabs.recordings }));
    expect(onTab).toHaveBeenCalledWith('recordings');
  });

  it('the open tab owns the panel', async () => {
    renderTab('activity');
    const tab = await screen.findByRole('tab', { name: tabs.activity });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(tab.id);
    expect(screen.getByText('EntityActivity')).toBeTruthy();
  });
});

describe('StudentProfilePage tabs: who sees which (UX-R2-17)', () => {
  it('without monitor rights there is no chat tab, and ?tab=chat shows the course', async () => {
    can.mockImplementation((p: string) => p !== 'student_channels.monitor');
    renderTab('chat');
    expect(await screen.findByText('CourseCardPanel')).toBeTruthy();
    expect(tabNames()).not.toContain(tabs.chat);
    expect(screen.queryByText('MonitorChannel')).toBeNull();
  });

  it('with monitor rights the chat tab shows the channel', async () => {
    renderTab('chat');
    expect(await screen.findByText('MonitorChannel')).toBeTruthy();
    expect(tabNames()).toContain(tabs.chat);
  });

  it('the family tab shows the one sibling list', async () => {
    renderTab('family', { siblings: [SISTER] });
    expect(await screen.findByText('SiblingMerge')).toBeTruthy();
    expect(
      screen.queryByRole('link', { name: t.students.family.openStudent.replace('{name}', 'مريم') }),
    ).toBeNull();
  });

  it('no siblings and the guardian is the contact: the family tab says so', async () => {
    renderTab('family');
    expect(await screen.findByText(tabs.noFamily)).toBeTruthy();
  });
});
