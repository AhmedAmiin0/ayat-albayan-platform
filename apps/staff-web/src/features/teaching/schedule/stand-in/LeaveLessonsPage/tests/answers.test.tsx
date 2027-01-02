import { counted } from '@ab/core';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  cover,
  MARYAM,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { noAnswer, refusal } from '@/test/leave-harness';
import { accept, LIST, openLeave, rowOf, saveButton } from './page.testing';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useBlocker: () => ({ status: 'idle' }),
}));

const W = t.hr.standIn.web;
const pathOf = (row: typeof YUSUF) => `/lessons/${row.lesson.id}/reschedule`;
const scrolled = vi.fn<(this: Element) => void>();
const saveAll = async () => {
  await rowOf(YUSUF);
  for (const row of [YUSUF, MARYAM]) if (screen.queryByText(row.students[0]?.name ?? '')) await accept(row);
  fireEvent.click(saveButton());
};
const reread = async (client: ReturnType<typeof openLeave>) =>
  act(async () => client.invalidateQueries({ queryKey: ['lessons'] }));

beforeEach(() => {
  mockApi.reset();
  scrolled.mockReset();
  Element.prototype.scrollIntoView = scrolled;
});

describe('an answer that never came', () => {
  beforeEach(() => {
    mockApi.answer('POST', pathOf(YUSUF), noAnswer());
  });

  it('the lesson left the list: it is not known whether it was saved, never «not saved»', async () => {
    openLeave(mockApi, [YUSUF]);
    await rowOf(YUSUF);
    mockApi.answer('GET', LIST, cover());
    await saveAll();
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('يوسف أحمد');
    expect(alert.textContent).toContain(W.unsure);
    expect(alert.textContent).not.toContain('لم يُحفظ');
  });

  it('the lesson is still there: the row and the bar say so, and it can be sent again', async () => {
    openLeave(mockApi, [YUSUF]);
    await saveAll();
    const alert = await within(await rowOf(YUSUF)).findByRole('alert');
    expect(alert.textContent).toContain(W.unsure);
    expect(await screen.findByText(counted(W.unsureCount, 1))).toBeTruthy();
    expect(screen.queryByText(/لم يُحفظ/)).toBeNull();
    expect(mockApi.reads().filter(({ path }) => path === LIST)).toHaveLength(2);
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
  });
});

describe('refused rows that stay', () => {
  it('the bar says how many, and the first one comes into sight', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    const no = refusal(409, { code: 'gender_missing' });
    mockApi.answer('POST', pathOf(YUSUF), no);
    mockApi.answer('POST', pathOf(MARYAM), no);
    await saveAll();
    expect(await screen.findByText(counted(W.refusedCount, 2))).toBeTruthy();
    await waitFor(() => expect(scrolled).toHaveBeenCalledTimes(1));
    const [first] = scrolled.mock.contexts;
    expect((await rowOf(YUSUF)).contains(first ?? null)).toBe(true);
  });

  it('nothing refused, nothing scrolls', async () => {
    openLeave(mockApi, [YUSUF]);
    mockApi.answer('POST', pathOf(YUSUF), YUSUF.lesson);
    await rowOf(YUSUF);
    mockApi.answer('GET', LIST, cover());
    await saveAll();
    await screen.findByText(W.allDecided);
    expect(scrolled).not.toHaveBeenCalled();
  });
});

describe('a leave that is gone while its page is open', () => {
  it('has no save any more, and the way back to all leaves', async () => {
    const client = openLeave(mockApi, [YUSUF]);
    await rowOf(YUSUF);
    mockApi.answer('GET', LIST, refusal(404));
    await reread(client);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByRole('button', { name: W.save })).toBeNull();
    const back = screen.getByRole('link', { name: W.allLeaves });
    expect(back.getAttribute('href')).toBe('/admin/leave-lessons');
  });

  it('the part went off: no save, and the settings are read again', async () => {
    const client = openLeave(mockApi, [YUSUF]);
    await rowOf(YUSUF);
    const off = { ...PUBLIC_SETTING_DEFAULTS, hr_leave_lessons_enabled: false, custom: {} };
    mockApi.answer('GET', '/settings/public', off);
    mockApi.answer('GET', LIST, refusal(404, { code: 'hr_part_off' }));
    await reread(client);
    await waitFor(() => expect(screen.queryByRole('button', { name: W.save })).toBeNull());
    await waitFor(() =>
      expect(mockApi.reads().map(({ path }) => path)).toContain('/settings/public'),
    );
    await waitFor(() => expect(screen.queryByRole('link', { name: W.allLeaves })).toBeNull());
  });
});
