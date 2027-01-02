import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { refusal, renderLeave } from '@/test/leave-harness';
import {
  CAIRO,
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
const shown = vi.fn();
beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', `/teachers/${TEACHER}/time-off/touched`, touched(3));
  mockApi.answer('POST', `/teachers/${TEACHER}/time-off`, refusal(500));
  Element.prototype.scrollIntoView = function scrolled(this: Element) {
    shown(this);
  };
});
afterEach(() => {
  shown.mockReset();
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});

const open = (on = true) =>
  renderLeave(<TimeOffDialog teacherId={TEACHER} tz={CAIRO} onClose={vi.fn()} />, { on });
const day = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const type = (label: string, value: string) => fireEvent.change(day(label), { target: { value } });
const save = () => screen.getByRole<HTMLButtonElement>('button', { name: A.timeOffAdd });
const press = () => {
  save().focus();
  fireEvent.click(save());
};
/** What is wrong, by the day it stands under. */
const wrong = () =>
  [A.startsAt, A.endsAt].map((label) => {
    const at = day(label);
    const line = document.getElementById(at.getAttribute('aria-describedby') ?? '');
    return at.getAttribute('aria-invalid') === 'true' ? line?.textContent : null;
  });

describe('days that cannot be saved', () => {
  it('ask at the first day that is missing, which takes the focus', async () => {
    open();
    press();
    expect(wrong()).toEqual([W.daysProblem.from, null]);
    await waitFor(() => expect(document.activeElement).toBe(day(A.startsAt)));
    type(A.startsAt, '2027-01-17');
    press();
    expect(wrong()).toEqual([null, W.daysProblem.to]);
    await waitFor(() => expect(document.activeElement).toBe(day(A.endsAt)));
    expect(mockApi.requests()).toEqual([]);
  });

  it('that run backwards are said at the last day, until it is right', async () => {
    open();
    type(A.startsAt, '2027-01-19');
    type(A.endsAt, '2027-01-17');
    expect(wrong()).toEqual([null, null]);
    press();
    expect(wrong()).toEqual([null, W.daysProblem.order]);
    type(A.endsAt, '2027-01-20');
    expect(wrong()).toEqual([null, null]);
    expect(screen.queryByRole('alert')).toBeNull();
    await screen.findByText(counted(W.touched.booked, 3));
  });

  it('are said in the words of any form while the part is off', () => {
    open(false);
    press();
    expect(wrong()).toEqual([t.common.required, null]);
    type(A.startsAt, '2027-01-19');
    type(A.endsAt, '2027-01-17');
    expect(wrong()).toEqual([null, t.common.endBeforeStart]);
  });
});

describe('a save that fails', () => {
  it('comes into sight each time, and gives the focus back to the button', async () => {
    open();
    type(A.startsAt, '2027-01-17');
    type(A.endsAt, '2027-01-19');
    await screen.findByText(counted(W.touched.booked, 3));
    press();
    const line = (await screen.findByText(t.common.error)).closest('[role="alert"]');
    await waitFor(() => expect(shown).toHaveBeenLastCalledWith(line));
    expect(document.activeElement).toBe(save());
    press();
    await waitFor(() => expect(shown).toHaveBeenCalledTimes(2));
  });
});
