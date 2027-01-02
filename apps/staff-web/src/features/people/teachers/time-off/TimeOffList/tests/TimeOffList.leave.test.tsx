import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { locale, t } from '@ab/web-kit';
import { renderLeave, type LeaveRender } from '@/test/leave-harness';
import {
  CAIRO,
  leaves,
  OFF,
  OFF_ID,
  TEACHER,
  touched,
} from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { formatTimeOff } from '@/features/people/teachers/time-off/time-off';
import { TimeOffList } from '@/features/people/teachers/time-off/TimeOffList';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const A = t.availability;
const W = t.hr.standIn.web;
const ROWS = `/teachers/${TEACHER}/time-off`;
const SPAN = formatTimeOff(OFF.starts_at, OFF.ends_at, { cycle: '12', locale, tz: CAIRO });
const linkName = `${counted(W.toDecideCount, 4)}${t.common.listSeparator}${SPAN}`;

const show = (options?: LeaveRender) =>
  renderLeave(<TimeOffList teacherId={TEACHER} tz={CAIRO} />, options);
const paths = () => mockApi.reads().map((r) => r.path.split('?')[0]);

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', ROWS, [OFF]);
  mockApi.answer('GET', `${ROWS}/touched`, touched(4));
  mockApi.answer('GET', '/lessons/in-leave', leaves(4));
  mockApi.answer('DELETE', `${ROWS}/${OFF_ID}`, undefined);
});

describe('the days off of a teacher with the leave part on', () => {
  it('shows the days of the teacher, and the way to the lessons that wait in them', async () => {
    show();
    expect(await screen.findByText(SPAN)).toBeTruthy();
    const link = await screen.findByRole('link', { name: linkName });
    expect(link.getAttribute('href')).toBe(`/admin/leave-lessons/${OFF_ID}`);
    expect(screen.getByText(W.zoneHint.replace('{city}', 'القاهرة'))).toBeTruthy();
  });

  it('a leave with nothing to decide has no link', async () => {
    mockApi.answer('GET', '/lessons/in-leave', leaves(0));
    show();
    await screen.findByText(SPAN);
    await waitFor(() => expect(paths()).toContain('/lessons/in-leave'));
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('somebody who may not decide is shown no link, and nothing is asked for them', async () => {
    show({ role: 'teacher', keys: ['availability.read', 'availability.write'] });
    await screen.findByText(SPAN);
    expect(screen.queryByRole('link')).toBeNull();
    expect(paths()).toEqual([ROWS]);
  });

  it('a delete says which lessons are in those days, then reads the open lessons again', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: `${A.timeOffDelete} ${SPAN}` }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText(counted(W.touched.booked, 4))).toBeTruthy();
    expect(within(dialog).getByText(W.touched.zone.replace('{city}', 'القاهرة'))).toBeTruthy();
    expect(within(dialog).getByText(W.touched.deleting)).toBeTruthy();
    mockApi.clear();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    expect(mockApi.writes()).toEqual([{ method: 'DELETE', path: `${ROWS}/${OFF_ID}` }]);
    expect(paths()).toEqual(expect.arrayContaining([ROWS, '/lessons/in-leave']));
  });

  it('a delete waits until its lessons are counted', async () => {
    let finish: (value: unknown) => void = vi.fn();
    const counting = new Promise<unknown>((resolve) => (finish = resolve));
    mockApi.answer('GET', `${ROWS}/touched`, counting);
    show();
    fireEvent.click(await screen.findByRole('button', { name: `${A.timeOffDelete} ${SPAN}` }));
    const yes = within(await screen.findByRole('dialog')).getByRole('button', {
      name: A.timeOffDeleteYes,
    });
    expect(yes).toHaveProperty('disabled', true);
    finish(touched(4));
    await waitFor(() => expect(yes).toHaveProperty('disabled', false));
  });

  it('the edit button opens the same form on those days', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: `${W.edit} ${SPAN}` }));
    const dialog = await screen.findByRole('dialog', { name: W.edit });
    expect(within(dialog).getByLabelText(A.endsAt)).toHaveProperty('value', '2027-01-19');
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('with the part off', () => {
  it('the list is as before: no edit, no link, no count, and only the list is read', async () => {
    show({ on: false });
    const device = formatTimeOff(OFF.starts_at, OFF.ends_at, { cycle: '12', locale });
    fireEvent.click(await screen.findByRole('button', { name: `${A.timeOffDelete} ${device}` }));
    await screen.findByRole('dialog');
    expect(screen.queryByRole('button', { name: `${W.edit} ${device}` })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(A.timeOffTzHint)).toBeTruthy();
    expect(paths()).toEqual([ROWS]);
  });
});
