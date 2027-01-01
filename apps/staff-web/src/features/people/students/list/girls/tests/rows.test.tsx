import { mockCall } from '@ab/testing/mock-call';
import type { StudentListItem } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  answerList,
  asked,
  renderGirlsPage,
} from '@/features/people/students/list/girls/testing/girls-page';
import {
  GIRL,
  JOUD,
  LONG,
  LONG_MAN,
} from '@/features/people/students/list/girls/testing/girls.data';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const granted = vi.hoisted(() => new Set<string>());
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: (key: string) => granted.has(key) }),
}));

const W = t.genderRule;
const ON = { filters: { woman: 'needed' } } as const;
const show = (items: StudentListItem[], girls: number | null = items.length) =>
  answerList(mockApi, () => ({ items, girls }));
const rowOf = async (name: string) => {
  const row = (await screen.findByRole('button', { name })).closest('tr');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};
const act = (name: string) => ({ name: W.chooseWomanFor.replace('{name}', name) });
const now = (man: string) => W.hersNow.replace('{name}', man);

describe('a girl’s row while the filter is on (R-OPEN-02)', () => {
  beforeEach(() => {
    mockApi.reset();
    granted.clear();
    granted.add('students.change_teacher');
  });

  it('her teacher now stands under her name, and the act in the teacher’s place', async () => {
    show([GIRL]);
    renderGirlsPage(ON);
    const row = await rowOf('سهيلة');
    expect(row.getByText(now('عمر'))).toBeTruthy();
    expect(row.getByRole('button', act('سهيلة')).textContent).toBe(W.chooseWoman);
    expect(row.queryByText('أ. عمر')).toBeNull();
    expect(row.getByText('بقيت 5 حلقات')).toBeTruthy();
  });

  it('with a package the act opens the change of teacher, and not her file', async () => {
    show([GIRL]);
    const { onOpen } = renderGirlsPage(ON);
    fireEvent.click((await rowOf('سهيلة')).getByRole('button', act('سهيلة')));
    expect(await screen.findByRole('dialog', { name: t.courseActions.teacher.title })).toBeTruthy();
    expect(asked(mockApi, '/students/s1/course-teacher/change')).toHaveLength(1);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('a package with nothing left is still a package', async () => {
    show([{ ...GIRL, package_remaining: 0 }]);
    renderGirlsPage(ON);
    const row = await rowOf('سهيلة');
    expect(row.getByText(t.courseCard.left.zero)).toBeTruthy();
    fireEvent.click(row.getByRole('button', act('سهيلة')));
    expect(await screen.findByRole('dialog', { name: t.courseActions.teacher.title })).toBeTruthy();
  });

  it('without a package it opens her file once, and no number of lessons is said', async () => {
    show([JOUD]);
    const { onOpen } = renderGirlsPage(ON);
    const row = await rowOf('جود');
    expect(row.queryByText(/بقي/)).toBeNull();
    fireEvent.click(row.getByRole('button', act('جود')));
    expect(onOpen.mock.calls).toEqual([['s2']]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('long names stay whole', async () => {
    show([{ ...GIRL, name: LONG, man_name: LONG_MAN }]);
    renderGirlsPage(ON);
    const row = await rowOf(LONG);
    expect(row.getByText(now(LONG_MAN))).toBeTruthy();
    expect(row.getByRole('button', act(LONG))).toBeTruthy();
  });

  it('who may not change a teacher reads the row, without an act', async () => {
    granted.clear();
    show([GIRL]);
    renderGirlsPage(ON);
    const row = await rowOf('سهيلة');
    expect(row.getByText(now('عمر'))).toBeTruthy();
    expect(row.getByText('أ. عمر')).toBeTruthy();
    expect(row.queryByRole('button', act('سهيلة'))).toBeNull();
  });

  it('a girl whose file names nobody is taught all the same: no «needs a teacher» beside him', async () => {
    show([{ ...GIRL, teacher_name: null, status: 'active' }]);
    renderGirlsPage(ON);
    const row = await rowOf('سهيلة');
    expect(row.getByText(now('عمر'))).toBeTruthy();
    expect(row.queryByText(t.alerts.needsTeacher)).toBeNull();
  });

  it('without the filter the same girl has her usual row', async () => {
    show([GIRL], 1);
    renderGirlsPage();
    const row = await rowOf('سهيلة');
    expect(row.getByText('أ. عمر')).toBeTruthy();
    expect(row.queryByText(now('عمر'))).toBeNull();
    expect(row.queryByRole('button', act('سهيلة'))).toBeNull();
  });

  it('the rule is off under a kept filter: usual rows, with «تعيين» where nobody teaches', async () => {
    show(
      [
        { ...GIRL, man_name: null },
        { ...JOUD, man_name: null, teacher_name: null },
      ],
      null,
    );
    renderGirlsPage(ON);
    expect((await rowOf('سهيلة')).getByText('أ. عمر')).toBeTruthy();
    expect((await rowOf('جود')).getByRole('button', { name: t.students.assign })).toBeTruthy();
    expect(screen.queryByText(W.chooseWoman)).toBeNull();
  });
});
