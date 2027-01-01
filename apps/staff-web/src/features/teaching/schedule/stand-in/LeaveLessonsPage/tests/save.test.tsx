import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  cover,
  HALA,
  HUDA,
  LEAVE,
  MARYAM,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal } from '@/test/leave-harness';
import { accept, acceptAllButton, choose, LIST, openLeave, pressedIn, rowOf, saveButton } from './page.testing';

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

const S = t.hr.standIn;
const W = S.web;
const pathOf = (row: typeof YUSUF, action: string) => `/lessons/${row.lesson.id}/${action}`;
const standInFor = ({ lesson: { starts_at: at } }: typeof YUSUF, teacherId: string) => ({
  scope: 'one',
  startsAt: at,
  teacherId,
  expectedStartsAt: at,
  timeOffId: LEAVE,
});
const refuse = (code: string, more: object = {}) => refusal(409, { code, ...more });
const save = async () => {
  await rowOf(YUSUF);
  fireEvent.click(saveButton());
};

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), YUSUF.lesson);
  mockApi.answer('POST', pathOf(MARYAM, 'reschedule'), MARYAM.lesson);
  mockApi.answer('POST', pathOf(HALA, 'cancel'), []);
  mockApi.answer('POST', pathOf(HALA, 'keep-in-leave'), undefined);
});

describe('saving the decisions, one after the other (docs/83 §5.3)', () => {
  it('sends each row as it was chosen, then reads the list again', async () => {
    openLeave(mockApi, [YUSUF, MARYAM, HALA]);
    await accept(YUSUF, MARYAM);
    await choose(HALA, 'keep');
    mockApi.answer('GET', LIST, cover());
    await save();
    expect(await screen.findByText(counted(W.savedCount, 3))).toBeTruthy();
    expect(mockApi.writes()).toEqual([
      expect.objectContaining({
        path: pathOf(YUSUF, 'reschedule'),
        body: standInFor(YUSUF, OMAR.id),
      }),
      expect.objectContaining({
        path: pathOf(MARYAM, 'reschedule'),
        body: standInFor(MARYAM, HUDA.id),
      }),
      expect.objectContaining({
        path: pathOf(HALA, 'keep-in-leave'),
        body: { time_off_id: LEAVE, expected_starts_at: HALA.lesson.starts_at },
      }),
    ]);
    expect(await screen.findByText(W.allDecided)).toBeTruthy();
  });

  it('a refused row stays with its reason; the others are saved', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), refuse('gender_missing'));
    await accept(YUSUF, MARYAM);
    mockApi.answer('GET', LIST, cover(YUSUF));
    await save();
    expect(await screen.findByText(counted(W.savedCount, 1))).toBeTruthy();
    const row = await rowOf(YUSUF);
    expect(within(row).getByRole('alert').textContent).toContain(S.errors.gender_missing);
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2));
    await choose(YUSUF, 'cancel');
    expect(within(row).queryByRole('alert')).toBeNull();
  });

  it('a refused row keeps the choice that was made for it', async () => {
    openLeave(mockApi, [YUSUF]);
    mockApi.answer('POST', pathOf(YUSUF, 'cancel'), refuse('lesson_started'));
    await choose(YUSUF, 'cancel');
    await save();
    const row = await rowOf(YUSUF);
    await within(row).findByRole('alert');
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
    expect(pressedIn(row)).toEqual([S.choices.cancel]);
  });

  it('a clash with another lesson says which one', async () => {
    openLeave(mockApi, [YUSUF]);
    const conflicts = [{ kind: 'teacher_busy', startsAt: YUSUF.lesson.starts_at }];
    mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), refuse('conflict', { conflicts }));
    await accept(YUSUF);
    await save();
    const alert = await within(await rowOf(YUSUF)).findByRole('alert');
    expect(alert.textContent).toContain('الأحد 17 يناير 6:00 م');
  });

  it('somebody else decided meanwhile: the row is gone and its answer is still read', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    mockApi.answer('POST', pathOf(YUSUF, 'reschedule'), refuse('invalid_transition'));
    await accept(YUSUF, MARYAM);
    mockApi.answer('GET', LIST, cover());
    await save();
    const said = await screen.findByText(/لم يُحفظ قرار حلقة يوسف أحمد/);
    expect(said.textContent).toContain(t.lessons.invalidTransition);
  });

  it('a stop in the middle loses nothing: what is left can be saved again', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    mockApi.answer('POST', pathOf(MARYAM, 'reschedule'), refusal(503));
    await accept(YUSUF, MARYAM);
    mockApi.answer('GET', LIST, cover(MARYAM));
    await save();
    const row = await rowOf(MARYAM);
    expect((await within(row).findByRole('alert')).textContent).toContain(W.unsure);
    mockApi.answer('POST', pathOf(MARYAM, 'reschedule'), MARYAM.lesson);
    mockApi.answer('GET', LIST, cover());
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
    fireEvent.click(saveButton());
    expect(await screen.findByText(W.allDecided)).toBeTruthy();
  });
});

describe('a proposal is never applied by itself (docs/83 §5.3)', () => {
  it('the save sends only what was decided by hand', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    await accept(MARYAM);
    await save();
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

  it('nothing is proposed, or all is decided: no such button', async () => {
    openLeave(mockApi, [YUSUF, HALA]);
    await rowOf(YUSUF);
    expect(acceptAllButton()).toBeTruthy();
    await choose(YUSUF, 'cancel');
    expect(acceptAllButton()).toBeNull();
  });
});
