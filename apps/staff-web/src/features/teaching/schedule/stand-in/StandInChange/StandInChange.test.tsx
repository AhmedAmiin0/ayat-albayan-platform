import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  HUDA,
  MARYAM,
  STAND_INS,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal, renderLeave, type LeaveRender } from '@/test/leave-harness';
import { StandInChange } from '.';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.hr.standIn;
const OWN = { id: STAND_INS.items[0]?.id ?? '', display_name_ar: 'سارة حسن', tz: 'Asia/Riyadh' };
/** Maryam's lesson on 18 January, held by a stand-in for Sara. */
const HELD = { ...MARYAM.lesson, regular_teacher: OWN };
const MOVE = `/lessons/${HELD.id}/reschedule`;
const onDone = vi.fn();
const change = () => screen.queryByRole('button', { name: S.change.action });

const open = (lesson: typeof MARYAM.lesson = HELD, options: LeaveRender = {}) =>
  renderLeave(<StandInChange lesson={lesson} onDone={onDone} />, options);

async function pick(name: string) {
  fireEvent.click(change() ?? document.body);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(S.change.savesNow)).toBeTruthy();
  const use = `${S.web.picker.use} ${name}`;
  fireEvent.click(await within(dialog).findByRole('button', { name: use }));
}

beforeEach(() => {
  mockApi.reset();
  onDone.mockClear();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-10T09:00:00Z') });
  mockApi.answer('GET', `/lessons/${HELD.id}/stand-ins`, STAND_INS);
  mockApi.answer('GET', '/students/teacher-options', []);
  mockApi.answer('POST', MOVE, MARYAM.lesson);
});
afterEach(() => vi.useRealTimers());

describe('a stand-in can be changed or taken back from the lesson (docs/83 §5.3)', () => {
  it('says whose lesson it is, and nothing of a lesson its own teacher holds', () => {
    open();
    expect(screen.getByText(S.insteadOf.replace('{name}', 'سارة حسن'))).toBeTruthy();
    expect(change()).toBeTruthy();
  });

  it('a lesson its own teacher holds has no such line', () => {
    open(MARYAM.lesson);
    expect(screen.queryByText(/بدلًا من/)).toBeNull();
    expect(change()).toBeNull();
  });

  it('another stand-in: this lesson only, the same hour, no leave; then who was told', async () => {
    open();
    await pick(HUDA.name);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(`${S.change.done} ${S.toldChanged}`));
    const at = HELD.starts_at;
    expect(mockApi.writes()).toEqual([
      {
        method: 'POST',
        path: MOVE,
        body: { scope: 'one', startsAt: at, teacherId: HUDA.id, expectedStartsAt: at },
      },
    ]);
  });

  it('back to its own teacher', async () => {
    open();
    await pick('سارة حسن');
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(`${S.change.done} ${S.toldGivenBack}`));
  });

  it('a stand-in without an account is phoned', async () => {
    mockApi.answer('GET', `/lessons/${HELD.id}/stand-ins`, {
      ...STAND_INS,
      teacher_has_login: false,
    });
    open();
    await pick(HUDA.name);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(expect.stringContaining('هاتفيًا')));
  });

  it('a refusal is said here, and the drawer stays', async () => {
    mockApi.answer('POST', MOVE, refusal(409, { code: 'gender_rule' }));
    open();
    await pick(HUDA.name);
    expect((await screen.findByRole('alert')).textContent).toContain(S.errors.gender_rule);
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each<[string, Partial<typeof HELD>, LeaveRender]>([
    ['its hour has come', { starts_at: '2027-01-10T08:59:00.000Z' }, {}],
    ['it may not be moved any more', { allowed_events: [] }, {}],
    ['this person may only read lessons', {}, { keys: ['lessons.read'] }],
    ['the part is off', {}, { on: false }],
  ])('only the line stays when %s', (_why, patch, options) => {
    open({ ...HELD, ...patch }, options);
    expect(screen.getByText(/بدلًا من/)).toBeTruthy();
    expect(change()).toBeNull();
  });
});
