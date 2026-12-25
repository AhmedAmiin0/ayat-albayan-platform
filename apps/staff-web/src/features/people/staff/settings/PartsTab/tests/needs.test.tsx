import { screen, waitFor, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  FILE_ON,
  hrView,
  openSettings,
  switchOf,
} from '@/features/people/staff/testing/settings-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
// The parts that are built on another one do not all exist yet: here every part does.
vi.mock('@ab/settings', async (orig) => ({ ...(await orig<object>()), hrPartBuilt: () => true }));

const W = t.hr.settingsPage;
const P = t.hr.parts;
const rowOf = (name: string) => {
  const row = switchOf(name).closest('li');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};

beforeEach(() => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
});
afterEach(() => mockApi.reset());

describe('a part that is built on another one (docs/81 §1)', () => {
  it('a part whose needed part is off cannot be switched on, and says which it needs', async () => {
    await openSettings(mockApi, { stored: { hr_enabled: true, hr_pay_run_enabled: true } });
    const needs = W.needs.replace('{part}', P.staff_file.name);
    expect(rowOf(P.leave_requests.name).getByText(needs)).toBeTruthy();
    expect(switchOf(P.leave_requests.name).disabled).toBe(true);
    // Left on from before: it waits for the same part, and it can still be switched off.
    const waits = W.waits.replace('{part}', P.staff_file.name);
    expect(rowOf(P.pay_run.name).getByText(waits)).toBeTruthy();
    expect(switchOf(P.pay_run.name).disabled).toBe(false);
  });

  it('the module counts its own parts that work, not the two that stand alone', async () => {
    const stored = { ...FILE_ON, hr_leave_requests_enabled: true, hr_adjustments_enabled: true };
    await openSettings(mockApi, { stored });
    expect(screen.getByText(W.partsOn.two)).toBeTruthy();
  });

  it('all three work: «all» is said', async () => {
    const stored = { ...FILE_ON, hr_leave_requests_enabled: true, hr_pay_run_enabled: true };
    await openSettings(mockApi, { stored });
    expect(screen.getByText(W.partsAll)).toBeTruthy();
  });

  it('two at once: somebody switched off the part it needs, so it is said and shown again', async () => {
    mockApi.onWrite(() => {
      mockApi.answer('GET', '/hr/settings', hrView({ hr_enabled: true }));
      return Promise.reject(new ApiError(409, { code: 'hr_part_needs' }));
    });
    await openSettings(mockApi, { stored: FILE_ON });
    fireEvent.click(switchOf(P.pay_run.name));
    expect(await screen.findByText(W.needsFirst)).toBeTruthy();
    await waitFor(() => expect(switchOf(P.staff_file.name).checked).toBe(false));
    expect(switchOf(P.pay_run.name).checked).toBe(false);
  });
});
