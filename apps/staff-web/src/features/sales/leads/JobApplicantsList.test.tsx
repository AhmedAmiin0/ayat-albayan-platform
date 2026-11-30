import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { JobApplicantsList } from './JobApplicantsList';
import type { JobApplicantView } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { parseResponse } from '@ab/client-core';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));

const row = (over: Partial<JobApplicantView>): JobApplicantView => ({
  id: 'a1',
  phone_e164: '+201001234567',
  name: 'أ. منى',
  status: 'new',
  cv_url: 'https://example.com/cv.pdf',
  recitation_url: null,
  notes: null,
  from_lead_id: null,
  created_by: null,
  created_at: '2026-09-28T10:00:00+00:00',
  updated_at: '2026-09-28T10:00:00+00:00',
  ...over,
});

const noRetry = { defaultOptions: { queries: { retry: false } } };

function renderList(items: unknown[]) {
  mockApi.onRead(() => ({ items, total: items.length, page: 1, pageSize: 25 }));
  render(
    <QueryClientProvider client={new QueryClient(noRetry)}>
      <JobApplicantsList search={{ page: 1, sort: {}, filters: {} }} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
}

afterEach(() => mockApi.reset('read'));

describe('JobApplicantsList (R-LEAD-04)', () => {
  it('lists applicants with status label and CV link', async () => {
    renderList([row({})]);
    expect(await screen.findByText('أ. منى')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: t.jobApplicants.title })).toBeTruthy();
    expect(screen.getByText(t.jobApplicants.count.replace('{n}', '1'))).toBeTruthy();
    expect(screen.getByText('+20 10 0123 4567').getAttribute('dir')).toBe('ltr');
    // A new applicant is not the admin's turn: neutral, never saffron (docs/07 §6).
    const chip = within(screen.getByRole('table'))
      .getByText(t.enums.jobApplicantStatus.new)
      .closest('[data-tone]');
    expect(chip?.getAttribute('data-tone')).toBe('neutral');
    expect(screen.getByRole('link', { name: t.jobApplicants.cv }).getAttribute('href')).toBe(
      'https://example.com/cv.pdf',
    );
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/job-applicants?page=1&pageSize=25',
    });
  });

  // The answer is parsed strictly (docs/62 Decisions): a status outside the pipeline is refused.
  it('shows the error for a status outside the pipeline', async () => {
    renderList([{ ...row({}), status: 'not_a_status' }]);
    expect((await screen.findByRole('alert')).textContent).toBe(t.common.error);
  });

  it('shows the Arabic empty state', async () => {
    renderList([]);
    expect(await screen.findByRole('heading', { name: t.jobApplicants.empty })).toBeTruthy();
  });
});
