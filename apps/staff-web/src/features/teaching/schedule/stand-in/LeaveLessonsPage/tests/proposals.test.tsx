import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  HALA,
  MARYAM,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { accept, acceptAllButton, choose, openLeave, rowOf, saveButton } from './page.testing';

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
const pathOf = (row: typeof YUSUF, action: string) => `/lessons/${row.lesson.id}/${action}`;
beforeEach(() => {
  mockApi.reset();
  mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), YUSUF.lesson);
  mockApi.answer('POST', pathOf(MARYAM, 'reschedule'), MARYAM.lesson);
});

describe('a proposal is never applied by itself (docs/83 §5.3)', () => {
  it('the save sends only what was decided by hand', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    await accept(MARYAM);
    fireEvent.click(saveButton());
    await screen.findByText(counted(W.savedCount, 1));
    expect(mockApi.writes().map(({ path }) => path)).toEqual([pathOf(MARYAM, 'reschedule')]);
  });

  it('«accept all» says how many families are told, and sends the proposals alone', async () => {
    const brother = { ...YUSUF, students: MARYAM.students };
    openLeave(mockApi, [brother, MARYAM, HALA]);
    await rowOf(HALA);
    expect(acceptAllButton()?.textContent).toBe(counted(W.acceptAll, 1));
    await choose(HALA, 'cancel');
    fireEvent.click(acceptAllButton() ?? document.body);
    await screen.findByText(counted(W.savedCount, 2));
    expect(mockApi.writes().map(({ path }) => path)).toEqual([
      pathOf(YUSUF, 'reschedule'),
      pathOf(MARYAM, 'reschedule'),
    ]);
  });

  it('a phone leaves its room to the lessons until a decision is ready', async () => {
    openLeave(mockApi, [YUSUF]);
    await rowOf(YUSUF);
    const example = () => screen.getByText(new RegExp(W.familyReads.split('{text}')[0] ?? ''));
    expect(example().className).toContain('max-sm:hidden');
    await accept(YUSUF);
    expect(example().className).not.toContain('max-sm:hidden');
  });

  it('nothing is proposed, or all is decided: no such button', async () => {
    openLeave(mockApi, [YUSUF, HALA]);
    await rowOf(YUSUF);
    expect(acceptAllButton()).toBeTruthy();
    await choose(YUSUF, 'cancel');
    expect(acceptAllButton()).toBeNull();
  });
});
