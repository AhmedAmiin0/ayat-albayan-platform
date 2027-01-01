import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  ADAM,
  HALA,
  LAYAN,
  MARYAM,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { accept, buttonIn, choose, openLeave, rowOf, saveButton } from './page.testing';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
vi.mock('@ab/web-kit', async (orig) => ({
  ...(await orig<object>()),
  RouteLeaveGuard: ({ when }: { when: boolean }) => (
    <output aria-label="guard">{String(when)}</output>
  ),
}));

const S = t.hr.standIn;
const W = S.web;
const guard = () => screen.getByRole('status', { name: 'guard' }).textContent;

beforeEach(() => {
  mockApi.reset();
});

describe('choosing for each lesson', () => {
  it('cancel and «as usual» say who is told, and what becomes of the lesson', async () => {
    openLeave(mockApi, [YUSUF]);
    const row = await choose(YUSUF, 'cancel');
    expect(within(row).getByText(S.told.cancel)).toBeTruthy();
    expect(within(row).getByText(W.noLesson)).toBeTruthy();
    await choose(YUSUF, 'keep');
    expect(within(row).getByText(S.told.keep)).toBeTruthy();
    expect(row.textContent).toContain(`محمود علي ${W.staysWith}`);
    expect(within(row).queryByText(OMAR.name)).toBeNull();
  });

  it('another time is asked for in its own sheet and is not part of the save', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    await accept(YUSUF, MARYAM);
    expect(screen.getByText(counted(W.ready, 2))).toBeTruthy();
    const row = await choose(YUSUF, 'move');
    expect(within(row).getByText(S.told.move)).toBeTruthy();
    expect(buttonIn(row, W.pickTime)).toBeTruthy();
    expect(screen.getByText(counted(W.readyOf, 1).replace('{of}', '2'))).toBeTruthy();
  });

  it('nobody fits but a name can still be chosen', async () => {
    openLeave(mockApi, [HALA]);
    const row = await choose(HALA, 'stand_in');
    expect(within(row).getByText(W.nobody)).toBeTruthy();
    expect(buttonIn(row, W.pickTeacher)).toBeTruthy();
  });

  it('a stand-in waits until the family has its answer, and the asked time stays', async () => {
    openLeave(mockApi, [LAYAN]);
    const row = await choose(LAYAN, 'stand_in');
    expect(row.textContent).toContain(W.asked.replace('{when}', 'الأربعاء 20 يناير 7:00 م'));
    expect(within(row).queryByText(S.errors.proposal_pending)).toBeNull();
    expect(within(row).getByText(W.missing.answer)).toBeTruthy();
    expect(buttonIn(row, W.answerAsked)).toBeTruthy();
    expect(saveButton()).toHaveProperty('disabled', true);
  });

  it('nothing ready: the save waits and says what is missing', async () => {
    openLeave(mockApi, [HALA]);
    await rowOf(HALA);
    expect(saveButton()).toHaveProperty('disabled', true);
    expect(screen.getByText(W.noneReady)).toBeTruthy();
  });

  it('only a lesson that has begun is left: the bar asks for no choice its row lacks', async () => {
    openLeave(mockApi, [ADAM]);
    await rowOf(ADAM);
    const line = screen.getByText(/لا يوجد قرار جاهز للحفظ/).textContent;
    expect(line).not.toMatch(/بديل|موعد/);
  });

  it('reads out what the family will read', async () => {
    openLeave(mockApi, [YUSUF]);
    const note = await screen.findByText(/تصل إلى الأسرة/);
    expect(note.textContent).toContain(OMAR.name);
    await choose(YUSUF, 'keep');
    expect(screen.queryByText(/تصل إلى الأسرة/)).toBeNull();
  });

  it('asks before leaving only once something was changed', async () => {
    openLeave(mockApi, [YUSUF]);
    await rowOf(YUSUF);
    expect(guard()).toBe('false');
    await choose(YUSUF, 'cancel');
    expect(guard()).toBe('true');
  });
});
