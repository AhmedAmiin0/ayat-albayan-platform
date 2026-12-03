import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { StudentProfilePage } from '@/features/people/students/profile/StudentProfilePage';
import { t } from '@ab/web-kit';
import { respond, STUDENT_ID } from './wizard-fixture';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    search,
    children,
    className,
  }: {
    to: string;
    search: Record<string, string>;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={`${to}?${new URLSearchParams(search)}`} className={className}>
      {children}
    </a>
  ),
}));

describe('booking entry on the student profile (R-SCH-06)', () => {
  it('«احجز حلقات» opens the wizard for this student, as a secondary next to the status', async () => {
    mockApi.onRead(byPath(respond));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <StudentProfilePage studentId={STUDENT_ID} tab="course" onTab={vi.fn()} />
      </QueryClientProvider>,
    );
    const link = await screen.findByRole('link', { name: t.booking.open });
    expect(link.getAttribute('href')).toBe(`/admin/book?studentId=${STUDENT_ID}`);
    expect(link.className).toContain('bg-secondary');
  });
});
