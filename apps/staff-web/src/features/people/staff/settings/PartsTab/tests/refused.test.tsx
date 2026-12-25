import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { hrView, openSettings, switchOf } from '@/features/people/staff/testing/settings-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));

const W = t.hr.settingsPage;
const P = t.hr.parts;
interface Way {
  resolve: (view: unknown) => void;
  reject: (e: Error) => void;
}
const press = (name: string) => fireEvent.click(switchOf(name));
const switchesIn = (row: Element | null) =>
  [...(row?.querySelectorAll('[role="switch"]') ?? [])].map((s) => s.getAttribute('aria-label'));
/** Every reason on the page, after the switches that stand in the same row. */
const reasons = () =>
  screen
    .queryAllByRole('alert')
    .map((alert) => [...switchesIn(alert.parentElement), alert.textContent]);
/** Two switches pressed one after the other, each answer still on its way. */
async function pressTwo(): Promise<Way[]> {
  const ways: Way[] = [];
  mockApi.onWrite(() => new Promise((resolve, reject) => ways.push({ resolve, reject })));
  await openSettings(mockApi);
  press(P.module.name);
  press(P.leave_lessons.name);
  await waitFor(() => expect(ways).toHaveLength(2));
  return ways;
}

beforeEach(() => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
});
afterEach(() => mockApi.reset());

describe('a switch of a part that could not be saved', () => {
  it.each(['module', 'leave_lessons'] as const)(
    '%s goes back to what is stored, and its own row says why',
    async (part) => {
      mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
      await openSettings(mockApi);
      press(P[part].name);
      await waitFor(() => expect(reasons()).toEqual([[P[part].name, W.saveError]]));
      expect(switchOf(P[part].name).checked).toBe(false);
    },
  );

  it('pressed again and saved, the reason is gone', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
    await openSettings(mockApi);
    press(P.leave_lessons.name);
    await waitFor(() => expect(reasons()).toHaveLength(1));
    const stored = hrView({ hr_leave_lessons_enabled: true });
    mockApi.answer('GET', '/hr/settings', stored);
    mockApi.onWrite(() => stored);
    press(P.leave_lessons.name);
    await waitFor(() => expect(switchOf(P.leave_lessons.name).checked).toBe(true));
    expect(reasons()).toEqual([]);
  });

  it('it is said, also when another one was pressed meanwhile', async () => {
    const [first, second] = await pressTwo();
    await act(async () => first?.reject(new ApiError(500, {})));
    await waitFor(() => expect(reasons()).toEqual([[P.module.name, W.saveError]]));
    expect(switchOf(P.module.name).checked).toBe(false);
    expect(switchOf(P.leave_lessons.name).checked).toBe(true);
    await act(async () => second?.resolve(hrView({ hr_leave_lessons_enabled: true })));
    expect(reasons()).toEqual([[P.module.name, W.saveError]]);
  });

  it('two that are refused: each row says its own', async () => {
    const [first, second] = await pressTwo();
    await act(async () => first?.reject(new ApiError(500, {})));
    await act(async () => second?.reject(new ApiError(409, { code: 'hr_part_not_built' })));
    await waitFor(() =>
      expect(reasons()).toEqual([
        [P.module.name, W.saveError],
        [P.leave_lessons.name, W.notBuilt],
      ]),
    );
  });
});
