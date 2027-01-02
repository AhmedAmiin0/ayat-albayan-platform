import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { HALA, LAYAN } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { buttonIn, openLeave, rowOf } from './page.testing';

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
const RULE = 'f7000000-0000-4000-8000-0000000000a1';
const SLOTS = { teacher_tz: 'Africa/Cairo', step_min: 45, slots: [] };

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/booking/slots', SLOTS);
});

describe('the move sheet of a leave', () => {
  it('says which lesson it moves and when that is now, for the reader', async () => {
    openLeave(mockApi, [HALA]);
    fireEvent.click(buttonIn(await rowOf(HALA), W.pickTime));
    const name = 'حلا ناصر، الثلاثاء 19 يناير 4:00 م';
    expect(screen.getByRole('dialog', { name })).toBeTruthy();
  });

  it('goes back to the leave, not «to the lesson»', async () => {
    openLeave(mockApi, [HALA]);
    fireEvent.click(buttonIn(await rowOf(HALA), W.pickTime));
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.queryByRole('button', { name: t.lessons.back })).toBeNull();
    fireEvent.click(sheet.getByRole('button', { name: t.common.back }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await rowOf(HALA)).toBeTruthy();
  });

  it('moves this lesson alone: «this or the later ones» is not asked there', async () => {
    const weekly = { ...HALA, lesson: { ...HALA.lesson, rule_id: RULE } };
    openLeave(mockApi, [weekly]);
    fireEvent.click(buttonIn(await rowOf(weekly), W.pickTime));
    expect(screen.getByRole('region', { name: t.lessons.rescheduleTitle })).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toEqual([]);
  });

  it('a request of the family is answered under the same name and time', async () => {
    openLeave(mockApi, [LAYAN]);
    fireEvent.click(buttonIn(await rowOf(LAYAN), W.answerAsked));
    const name = 'ليان محمد، الثلاثاء 19 يناير 7:00 م';
    expect(screen.getByRole('dialog', { name })).toBeTruthy();
  });
});
