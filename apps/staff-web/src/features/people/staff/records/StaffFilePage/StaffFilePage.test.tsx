import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { hrRequests, renderHr } from '@/features/people/staff/testing/hr-harness';
import { StaffFilePage } from '.';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset());

const ID = 'f4000000-0000-4000-8000-000000000001';
const title = () => screen.queryByRole('heading', { level: 1, name: t.hr.parts.staff_file.name });

describe('the page of one person', () => {
  it.each([['staff.read'], ['staff.papers']] as const)('opens with %s alone', (key) => {
    renderHr(<StaffFilePage id={ID} />, { keys: [key] });
    expect(title()).toBeTruthy();
  });

  it('off, or without a right: not found, and nothing is asked', () => {
    renderHr(<StaffFilePage id={ID} />, { on: false });
    renderHr(<StaffFilePage id={ID} />, { keys: ['users.read'] });
    expect(screen.getAllByText(t.common.notFound)).toHaveLength(2);
    expect(title()).toBeNull();
    expect(hrRequests(mockApi)).toEqual([]);
  });
});
