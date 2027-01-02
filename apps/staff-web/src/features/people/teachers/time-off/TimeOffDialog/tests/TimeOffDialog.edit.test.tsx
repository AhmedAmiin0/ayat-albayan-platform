import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderLeave, type LeaveRender } from '@/test/leave-harness';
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

describe('shortening days off', () => {
  it('opens on the days of the entry, counts the new days and saves over the same entry', async () => {
    open({}, true);
    const dialog = screen.getByRole('dialog', { name: W.edit });
    expect(screen.getByLabelText(A.endsAt)).toHaveProperty('value', '2027-01-19');
    type(A.endsAt, '2027-01-18');
    const to = '2027-01-18T22:00:00.000Z';
    await waitFor(() =>
      expect(mockApi.reads().map(({ path }) => path)).toContain(
        `${TOUCHED}?${new URLSearchParams({ from: OFF.starts_at, to })}`,
      ),
    );
    await screen.findByText(counted(W.touched.booked, 3));
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(mockApi.writes()).toEqual([
        {
          method: 'PUT',
          path: `/teachers/${TEACHER}/time-off/${OFF_ID}`,
          body: { starts_at: OFF.starts_at, ends_at: to, reason: 'سفر' },
        },
      ]),
    );
  });
});

describe('the lessons that stay with a stand-in on the days that open again', () => {
  const RE = W.touched.reopened;
  const standIns = (inside: (from: string, to: string) => number) => {
    mockApi.reset();
    mockApi.onRead(({ path }) => {
      const asked = new URL(path, 'http://x').searchParams;
      const count = inside(asked.get('from') ?? '', asked.get('to') ?? '');
      return path.startsWith(TOUCHED) ? touched(0, { stand_ins: count }) : undefined;
    });
  };

  it('are said when days are cut off, and not for the days that stay', async () => {
    standIns((_from, to) => (to === OFF.ends_at ? 3 : 1));
    open({}, true);
    expect(screen.queryByText(counted(RE, 2))).toBeNull();
    type(A.endsAt, '2027-01-18');
    expect(await screen.findByText(counted(RE, 2))).toBeTruthy();
  });

  it('are all of them when the entry moves to other days', async () => {
    standIns((from) => (from === OFF.starts_at ? 2 : 0));
    open({}, true);
    type(A.endsAt, '2027-02-19');
    type(A.startsAt, '2027-02-17');
    expect(await screen.findByText(counted(RE, 2))).toBeTruthy();
  });

  it('are not spoken of when days are added', async () => {
    standIns(() => 2);
    open({}, true);
    type(A.endsAt, '2027-01-21');
    await screen.findByText(counted(W.touched.standIns, 2));
    expect(screen.queryByText(/ستُفتح من جديد/)).toBeNull();
  });
});

describe('with the part off the form is today’s form', () => {
  it('asks for nothing, says the days are in the zone of this device, and closes on save', async () => {
    open({ on: false });
    pickDays();
    expect(screen.getByText(A.timeOffTzHint)).toBeTruthy();
    expect(screen.queryByRole('region', { name: W.touched.title })).toBeNull();
    press(A.timeOffAdd);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockApi.reads()).toEqual([]);
    expect(mockApi.writes()[0]?.body).toMatchObject({
      starts_at: new Date(2027, 0, 17).toISOString(),
      ends_at: new Date(2027, 0, 20).toISOString(),
    });
  });
});
