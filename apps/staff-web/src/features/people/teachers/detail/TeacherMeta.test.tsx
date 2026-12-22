import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { teacherFixture } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { type Me, meQuery } from '@/features/people/auth';
import { TeacherMeta } from './TeacherMeta';

vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const PHONE = '+966500000009';
const TEACHER = teacherFixture({ id: 't1', display_name_ar: 'أ. معلمة', phone_e164: PHONE });
const CHAT = t.inbox.openThread.replace('{name}', 'أ. معلمة');

function show(teacher = TEACHER, permissions: Me['permissions'] = ['inbox.read']) {
  const client = new QueryClient();
  const me: Me = { id: 'u1', email: null, role: 'admin', permissions };
  client.setQueryData(meQuery.queryKey, me);
  render(
    <QueryClientProvider client={client}>
      <TeacherMeta teacher={teacher} />
    </QueryClientProvider>,
  );
}

describe('TeacherMeta', () => {
  it('«فتح المحادثة» beside the phone opens the teacher’s chat in the platform', () => {
    show();
    const link = screen.getByRole('link', { name: CHAT });
    expect(link.textContent).toBe(t.inbox.share.openChat);
    expect(link.getAttribute('href')).toBe(
      `/admin/inbox?page=1&phone=${encodeURIComponent(PHONE)}`,
    );
  });

  it('without inbox.read the phone stays and the link goes', () => {
    show(TEACHER, []);
    expect(screen.queryByRole('link', { name: CHAT })).toBeNull();
  });

  it('no phone: no link', () => {
    show({ ...TEACHER, phone_e164: null });
    expect(screen.queryByRole('link', { name: CHAT })).toBeNull();
  });
});
