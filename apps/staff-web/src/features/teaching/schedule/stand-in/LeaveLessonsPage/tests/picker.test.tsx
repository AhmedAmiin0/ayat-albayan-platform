import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  MARYAM,
  OMAR,
  STAND_INS,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal, type LeaveRender } from '@/test/leave-harness';
import { buttonIn, openLeave, rowOf, saveButton } from './page.testing';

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
const P = W.picker;
const TEACHERS = `/lessons/${MARYAM.lesson.id}/stand-ins`;
const NAMES = [{ id: OMAR.id, display_name_ar: OMAR.name, meeting_link: null }];

async function openPicker(options?: LeaveRender) {
  openLeave(mockApi, [MARYAM], options);
  fireEvent.click(buttonIn(await rowOf(MARYAM), W.changeTeacher));
  return screen.findByRole('dialog', { name: P.title.replace('{student}', 'مريم أحمد') });
}

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', TEACHERS, STAND_INS);
  mockApi.answer('GET', '/students/teacher-options', NAMES);
});

describe('choosing a stand-in (docs/83 §5.5)', () => {
  it('lists who fits, best first, each with a reason and the lessons of that day', async () => {
    const dialog = await openPicker();
    const [sara, huda] = await within(dialog).findAllByRole('listitem');
    expect(sara?.textContent).toContain('سارة حسن');
    expect(sara?.textContent).toContain(W.reasons.regular.female);
    expect(sara?.textContent).toContain(P.freeDay);
    expect(sara?.textContent).not.toContain(P.overMax);
    expect(huda?.textContent).toContain(W.reasons.before.female.replace('{student}', 'مريم أحمد'));
    expect(huda?.textContent).toContain(counted(P.thatDay, 2));
    expect(huda?.textContent).toContain(P.overMax);
  });

  it('the chosen one is in the row and nothing is sent yet', async () => {
    const dialog = await openPicker();
    fireEvent.click(await within(dialog).findByRole('button', { name: `${P.use} سارة حسن` }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(await rowOf(MARYAM)).getByText('سارة حسن')).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
    mockApi.answer('POST', `/lessons/${MARYAM.lesson.id}/reschedule`, MARYAM.lesson);
    fireEvent.click(saveButton());
    await waitFor(() =>
      expect(mockApi.writes()[0]?.body).toMatchObject({ teacherId: STAND_INS.items[0]?.id }),
    );
  });

  it('nobody fits: says so, and any name can still be chosen', async () => {
    mockApi.answer('GET', TEACHERS, { ...STAND_INS, items: [] });
    const dialog = await openPicker();
    expect(await within(dialog).findByText(W.nobody)).toBeTruthy();
    const select = await within(dialog).findByRole('combobox', { name: P.byName });
    await within(dialog).findByRole('option', { name: OMAR.name });
    fireEvent.change(select, { target: { value: OMAR.id } });
    fireEvent.click(within(dialog).getByRole('button', { name: P.use }));
    const row = await rowOf(MARYAM);
    expect(within(row).getByText(OMAR.name)).toBeTruthy();
    expect(within(row).getByText(W.reasons.byHand)).toBeTruthy();
  });

  it('the teacher who is away is not in the names', async () => {
    const { id, display_name_ar } = MARYAM.lesson.teacher;
    const away = { id, display_name_ar, meeting_link: null };
    mockApi.answer('GET', '/students/teacher-options', [away, ...NAMES]);
    const dialog = await openPicker();
    await within(dialog).findByRole('option', { name: OMAR.name });
    expect(within(dialog).queryByRole('option', { name: display_name_ar })).toBeNull();
  });

  it('asks the names for this student, so the rule for girls is kept in them (R-OPEN)', async () => {
    const dialog = await openPicker();
    await within(dialog).findByRole('option', { name: OMAR.name });
    const asked = mockApi.reads().map((r) => r.path);
    const [maryam] = MARYAM.lesson.students.map(({ id }) => id);
    expect(asked).toContain(`/students/teacher-options?studentId=${String(maryam)}`);
  });

  it('without the right to read the names there is only the list', async () => {
    const dialog = await openPicker({ keys: ['lessons.read', 'lessons.write'] });
    await within(dialog).findAllByRole('listitem');
    expect(within(dialog).queryByRole('combobox')).toBeNull();
    expect(mockApi.reads().map((r) => r.path)).not.toContain('/students/teacher-options');
  });

  it('her own teacher is still away: says to change the leave first, and offers nobody in vain', async () => {
    const sara = { id: STAND_INS.items[0]?.id ?? '', display_name_ar: 'سارة حسن' };
    const held = { ...MARYAM, lesson: { ...MARYAM.lesson, regular_teacher: { ...sara, tz: 'UTC' } } };
    const items = STAND_INS.items.slice(1);
    mockApi.answer('GET', TEACHERS, { ...STAND_INS, items, regular_on_leave: true });
    mockApi.answer('GET', '/students/teacher-options', [{ ...sara, meeting_link: null }, ...NAMES]);
    openLeave(mockApi, [held]);
    fireEvent.click(buttonIn(await rowOf(held), W.changeTeacher));
    const dialog = await screen.findByRole('dialog');
    const line = t.hr.standIn.change.regularAway.replace('{name}', 'سارة حسن');
    expect(await within(dialog).findByText(line)).toBeTruthy();
    await within(dialog).findByRole('option', { name: OMAR.name });
    expect(within(dialog).queryByRole('option', { name: 'سارة حسن' })).toBeNull();
  });

  it('a failed list can be tried again', async () => {
    mockApi.answer('GET', TEACHERS, refusal(500));
    const dialog = await openPicker();
    expect(await within(dialog).findByRole('button', { name: t.common.retry })).toBeTruthy();
  });
});
