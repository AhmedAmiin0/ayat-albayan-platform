import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { refusal, renderLeave, type LeaveRender } from '@/test/leave-harness';
import {
  CAIRO,
  OFF,
  OFF_ID,
  TEACHER,
  touched,
} from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { TimeOffDialog } from '@/features/people/teachers/time-off/TimeOffDialog';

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
const TOUCHED = `/teachers/${TEACHER}/time-off/touched`;
const onClose = vi.fn();

function open(options: LeaveRender = {}, off = false) {
  const days = { teacherId: TEACHER, tz: CAIRO, ...(off && { off: OFF }) };
  renderLeave(<TimeOffDialog {...days} onClose={onClose} />, options);
}
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const pickDays = () => {
  type(A.startsAt, '2027-01-17');
  type(A.endsAt, '2027-01-19');
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  mockApi.reset();
  onClose.mockClear();
  mockApi.answer('GET', TOUCHED, touched(3, { later: 2, stand_ins: 1 }));
  mockApi.answer('POST', `/teachers/${TEACHER}/time-off`, OFF);
  mockApi.answer('PUT', `/teachers/${TEACHER}/time-off/${OFF_ID}`, OFF);
});

describe('adding days off with the part on (docs/81 §5.1)', () => {
  it('counts nothing until both days are there, then asks for the very days it will save', async () => {
    open();
    type(A.startsAt, '2027-01-17');
    expect(mockApi.requests()).toEqual([]);
    type(A.endsAt, '2027-01-19');
    const banner = await screen.findByRole('region', { name: W.touched.title });
    expect(await within(banner).findByText(counted(W.touched.booked, 3))).toBeTruthy();
    expect(within(banner).getByText(W.touched.zone.replace('{city}', 'القاهرة'))).toBeTruthy();
    const query = new URLSearchParams({ from: OFF.starts_at, to: OFF.ends_at });
    expect(mockApi.reads().map((r) => r.path)).toEqual([`${TOUCHED}?${query}`]);
    press(A.timeOffAdd);
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]?.body).toEqual({
      starts_at: OFF.starts_at,
      ends_at: OFF.ends_at,
      reason: null,
    });
  });

  it('waits for the count, also of days that were changed after a first one', async () => {
    open();
    pickDays();
    const save = screen.getByRole('button', { name: A.timeOffAdd });
    expect(await screen.findByText(W.touched.reading)).toBeTruthy();
    expect(save).toHaveProperty('disabled', true);
    await screen.findByText(counted(W.touched.booked, 3));
    expect(save).toHaveProperty('disabled', false);
    let finish: (value: unknown) => void = vi.fn();
    const counting = new Promise<unknown>((resolve) => (finish = resolve));
    mockApi.answer('GET', TOUCHED, counting);
    type(A.endsAt, '2027-01-20');
    expect(save).toHaveProperty('disabled', true);
    finish(touched(4));
    await screen.findByText(counted(W.touched.booked, 4));
    expect(save).toHaveProperty('disabled', false);
  });

  it('after the save it says no lesson moved and leads to the page of this leave', async () => {
    open();
    pickDays();
    await screen.findByText(counted(W.touched.booked, 3));
    press(A.timeOffAdd);
    const saved = await screen.findByRole('dialog', { name: W.saved.title });
    expect(within(saved).getByText(W.saved.body)).toBeTruthy();
    expect(within(saved).getByRole('link', { name: W.saved.open }).getAttribute('href')).toBe(
      `/admin/leave-lessons/${OFF_ID}`,
    );
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(within(saved).getByRole('button', { name: W.later }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('with no lesson in those days, or no right to decide, the save just closes', async () => {
    open({ keys: ['availability.read', 'availability.write'], role: 'teacher' });
    pickDays();
    await screen.findByText(counted(W.touched.booked, 3));
    press(A.timeOffAdd);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a count that fails says so and does not stop the save', async () => {
    mockApi.answer('GET', TOUCHED, refusal(503));
    open();
    pickDays();
    expect(await screen.findByText(W.touched.failed)).toBeTruthy();
    press(A.timeOffAdd);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('a save that fails stays open with what was typed', async () => {
    mockApi.answer('POST', `/teachers/${TEACHER}/time-off`, refusal(500));
    open();
    pickDays();
    await screen.findByText(counted(W.touched.booked, 3));
    press(A.timeOffAdd);
    expect(await screen.findByText(t.common.error)).toBeTruthy();
    expect(screen.getByLabelText(A.startsAt)).toHaveProperty('value', '2027-01-17');
    expect(onClose).not.toHaveBeenCalled();
  });
});
