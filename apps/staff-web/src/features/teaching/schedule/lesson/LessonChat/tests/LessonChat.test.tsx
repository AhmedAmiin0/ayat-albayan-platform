import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { studentProfileFixture, teacherFixture } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { type Me, meQuery } from '@/features/people/auth';
import { LessonChat } from '@/features/teaching/schedule/lesson/LessonChat/LessonChat';
import type { LessonChatProps } from '@/features/teaching/schedule/lesson/LessonChat/LessonChat.types';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const FAMILY = '+966500000010';
const TEACHER = '+966500000011';
const base = studentProfileFixture({ id: 's1' });
const ROUTES: Record<string, unknown> = {
  '/students/s1': { ...base, guardian: { ...base.guardian, phone_e164: FAMILY } },
  '/teachers/t1': teacherFixture({ id: 't1', phone_e164: TEACHER }),
  '/teachers/t2': teacherFixture({ id: 't2', phone_e164: null }),
};
const ADMIN: Me = { id: 'u1', email: null, role: 'admin', permissions: ['inbox.read'] };
const inbox = (phone: string) => `/admin/inbox?page=1&phone=${encodeURIComponent(phone)}`;
const reads = () => mockApi.reads().map((r) => r.path);

function show(props: LessonChatProps, me: Me = ADMIN) {
  mockApi.reset();
  mockApi.onRead(async ({ path }) => ROUTES[path]);
  const client = new QueryClient();
  client.setQueryData(meQuery.queryKey, me);
  render(
    <QueryClientProvider client={client}>
      <LessonChat {...props} />
    </QueryClientProvider>,
  );
}

describe('LessonChat (the admin lesson drawer)', () => {
  it('a student: the family’s chat in the platform', async () => {
    show({ who: 'student', id: 's1', name: 'سهيلة' });
    const name = `${t.students.family.openChat} — سهيلة`;
    const link = await screen.findByRole('link', { name });
    expect(link.textContent).toBe(t.students.family.openChat);
    expect(link.getAttribute('href')).toBe(inbox(FAMILY));
  });

  it('the teacher: her chat in the platform', async () => {
    show({ who: 'teacher', id: 't1', name: 'أبرار' });
    const link = await screen.findByRole('link', {
      name: t.inbox.openThread.replace('{name}', 'أبرار'),
    });
    expect(link.getAttribute('href')).toBe(inbox(TEACHER));
  });

  it('a teacher without a phone: no link', async () => {
    show({ who: 'teacher', id: 't2', name: 'أبرار' });
    await waitFor(() => expect(reads()).toContain('/teachers/t2'));
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('without inbox.read: no link and no read', () => {
    show({ who: 'student', id: 's1', name: 'سهيلة' }, { ...ADMIN, permissions: [] });
    expect(screen.queryByRole('link')).toBeNull();
    expect(reads()).toEqual([]);
  });

  it('a teacher viewer: no link and no read, even holding inbox.read', () => {
    show({ who: 'student', id: 's1', name: 'سهيلة' }, { ...ADMIN, role: 'teacher' });
    expect(screen.queryByRole('link')).toBeNull();
    expect(reads()).toEqual([]);
  });
});
