import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderLeave } from '@/test/leave-harness';
import {
  CAIRO,
  HOURS,
  leaves,
  OFF,
  OFF_ID,
  RIYADH_DAYS,
  TEACHER,
  touched,
} from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { TimeOffList } from '@/features/people/teachers/time-off/TimeOffList';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const A = t.availability;
const W = t.hr.standIn.web;
const ROWS = `/teachers/${TEACHER}/time-off`;
const DAYS = W.zoneHint.replace('{city}', t.tz[CAIRO]);
const HOURS_NOTE = t.schedule.zoneNote.replace('{city}', t.tz['Asia/Riyadh']);

/** The person reads in Riyadh; this browser is in UTC. */
async function show(span: typeof HOURS, on = true) {
  mockApi.answer('GET', ROWS, [{ ...OFF, ...span }]);
  renderLeave(<TimeOffList teacherId={TEACHER} tz={CAIRO} />, { on });
  const [row] = await screen.findAllByRole('listitem');
  if (!row) throw new Error('no row');
  return row;
}

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/lessons/in-leave', leaves(0));
  mockApi.answer('GET', `${ROWS}/touched`, touched(0));
  mockApi.answer('PUT', `${ROWS}/${OFF_ID}`, OFF);
});

describe('an entry that is not whole days for the teacher (docs/81 §5)', () => {
  it('hours read in the zone of the reader, and the list says whose they are', async () => {
    const row = await show(HOURS);
    expect(row.textContent).toMatch(/24 يناير.*10:00 ص – .*2:00 م/);
    expect(screen.getByText(DAYS)).toBeTruthy();
    expect(screen.getByText(HOURS_NOTE)).toBeTruthy();
  });

  it('whole days need no word about hours', async () => {
    await show(OFF);
    expect(screen.queryByText(HOURS_NOTE)).toBeNull();
  });

  it('days typed in an office elsewhere read as those days, and the form opens on them', async () => {
    const row = await show(RIYADH_DAYS);
    expect(row.textContent).toMatch(/17.*19 يناير/);
    expect(row.textContent).not.toMatch(/:00/);
    fireEvent.click(within(row).getByRole('button', { name: new RegExp(W.edit) }));
    expect(screen.getByLabelText(A.startsAt)).toHaveProperty('value', '2027-01-17');
    expect(screen.getByLabelText(A.endsAt)).toHaveProperty('value', '2027-01-19');
  });

  it('a new reason alone leaves those days as they were saved', async () => {
    const row = await show(RIYADH_DAYS);
    fireEvent.click(within(row).getByRole('button', { name: new RegExp(W.edit) }));
    fireEvent.change(screen.getByLabelText(A.reason), { target: { value: 'سفر عائلي' } });
    const save = screen.getByRole('button', { name: t.common.save });
    await waitFor(() => expect(save).toHaveProperty('disabled', false));
    fireEvent.click(save);
    await waitFor(() =>
      expect(mockApi.writes()[0]?.body).toEqual({ ...RIYADH_DAYS, reason: 'سفر عائلي' }),
    );
  });
});

describe('with the part off every entry reads as before', () => {
  it.each([
    ['hours', HOURS, 'الأحد، 24 يناير، 7:00 ص – الأحد، 24 يناير، 11:00 ص'],
    ['days', RIYADH_DAYS, 'السبت، 16 يناير، 9:00 م – الثلاثاء، 19 يناير، 9:00 م'],
  ])('%s are in the zone of this device', async (_, span, text) => {
    const row = await show(span, false);
    expect(within(row).getByText(text)).toBeTruthy();
    expect(screen.getByText(A.timeOffTzHint)).toBeTruthy();
    expect(screen.queryByText(HOURS_NOTE)).toBeNull();
  });
});
