import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { HOURS, RIYADH_DAYS } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import {
  cover,
  HALA,
  HUDA,
  LAYAN,
  leaveList,
  MARYAM,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal } from '@/test/leave-harness';
import {
  answerLeave,
  buttonIn,
  LEAVES,
  LIST,
  openLeave,
  pressedIn,
  renderPage,
  rowOf,
} from './page.testing';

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

beforeEach(() => {
  mockApi.reset();
});

describe('the lessons of one leave (docs/83 §5.3)', () => {
  it('heads the page with the teacher, the days of the teacher and how many are left', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    const name = W.leaveOf.replace('{name}', 'محمود علي');
    const head = (await screen.findByRole('heading', { level: 2, name })).closest('section');
    await waitFor(() => expect(head?.textContent).toMatch(/17.*19 يناير · 3 أيام/));
    expect(head?.textContent).toContain(`${W.toDecide} 2`);
  });

  it.each([
    ['hours read in the zone the page names, uncounted', HOURS, /10:00 ص – .*2:00 م(?! ·)/],
    ['days typed in an office elsewhere read as those days', RIYADH_DAYS, /17.*19 يناير · 3 أيام/],
  ])('heads the page of a leave whose %s', async (_, span, text) => {
    answerLeave(mockApi, [YUSUF]);
    mockApi.answer('GET', LEAVES, leaveList(1, span));
    renderPage();
    const name = W.leaveOf.replace('{name}', 'محمود علي');
    const head = (await screen.findByRole('heading', { level: 2, name })).closest('section');
    await waitFor(() => expect(head?.textContent).toMatch(text));
  });

  it('shows who is proposed, why, and who is told; and sends nothing by itself', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    const first = await rowOf(YUSUF);
    expect(first.textContent).toContain('الأحد 17 يناير');
    expect(first.textContent).toContain('6:00 م');
    expect(within(first).getByText(OMAR.name)).toBeTruthy();
    expect(within(first).getByText(W.reasons.free.male)).toBeTruthy();
    expect(within(first).getByText(W.proposalOnly)).toBeTruthy();
    expect(within(first).queryAllByRole('button', { pressed: true })).toEqual([]);
    expect(within(first).getByText(S.told.stand_in)).toBeTruthy();
    const second = await rowOf(MARYAM);
    expect(within(second).getByText(HUDA.name)).toBeTruthy();
    const why = W.reasons.before.female.replace('{student}', 'مريم أحمد');
    expect(second.textContent).toContain(why);
    expect(mockApi.writes()).toEqual([]);
  });

  it('nobody fits: says so and offers another time', async () => {
    openLeave(mockApi, [HALA]);
    const row = await rowOf(HALA);
    expect(within(row).getByText(W.nobody)).toBeTruthy();
    expect(pressedIn(row)).toEqual([S.choices.move]);
    expect(buttonIn(row, W.pickTime)).toBeTruthy();
  });

  it('a family that asked for a time: the row says when and asks for the answer', async () => {
    openLeave(mockApi, [LAYAN]);
    const row = await rowOf(LAYAN);
    expect(row.textContent).toContain(W.asked.replace('{when}', 'الأربعاء 20 يناير 7:00 م'));
    expect(buttonIn(row, W.answerAsked)).toBeTruthy();
    expect(within(row).queryByText(W.nobody)).toBeNull();
  });
});

describe('a leave with nothing to show', () => {
  it('all decided: says so, with the way to the other leaves', async () => {
    openLeave(mockApi, []);
    expect(await screen.findByText(W.allDecided)).toBeTruthy();
    const all = screen.getByRole('link', { name: W.allLeaves });
    expect(all.getAttribute('href')).toBe('/admin/leave-lessons');
    expect(screen.queryByRole('button', { name: W.save })).toBeNull();
  });

  it('a leave of nobody: not found, with nothing to try again', async () => {
    mockApi.answer('GET', LEAVES, leaveList(0));
    mockApi.answer('GET', LIST, refusal(404));
    renderPage();
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
  });

  it('a failed read can be tried again', async () => {
    mockApi.answer('GET', LEAVES, leaveList(1));
    mockApi.answer('GET', LIST, refusal(500));
    renderPage();
    const retry = await screen.findByRole('button', { name: t.common.retry });
    mockApi.answer('GET', LIST, cover(YUSUF));
    fireEvent.click(retry);
    expect(await rowOf(YUSUF)).toBeTruthy();
  });

  it('the days are left out when only they cannot be read', async () => {
    answerLeave(mockApi, [YUSUF]);
    mockApi.answer('GET', LEAVES, refusal(500));
    renderPage();
    await rowOf(YUSUF);
    const name = W.leaveOf.replace('{name}', 'محمود علي');
    expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy();
    expect(screen.queryByText(new RegExp(counted(W.days, 3)))).toBeNull();
  });

  it('with the part off the page is not there and asks nothing', () => {
    openLeave(mockApi, [YUSUF], { on: false });
    expect(screen.getByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });
});
