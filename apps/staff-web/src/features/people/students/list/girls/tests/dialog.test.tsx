import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderGirlsPage } from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL } from '@/features/people/students/list/girls/testing/girls.data';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const W = t.genderRule;
const ON = { filters: { woman: 'needed' } } as const;
const LIST = { items: [GIRL], total: 1, page: 1, pageSize: 20, girls_with_man: 1 };

/** Her dialog, opened from the list, after the API refused to read her course. */
async function open(code: string) {
  mockApi.onRead(({ path }) => {
    if (path.startsWith('/students?')) return LIST;
    if (path.includes('/course-teacher')) throw new ApiError(409, { code });
    return [];
  });
  const page = renderGirlsPage(ON);
  const act = { name: W.chooseWomanFor.replace('{name}', GIRL.name) };
  fireEvent.click(await screen.findByRole('button', act));
  const dialog = within(screen.getByRole('dialog', { name: t.courseActions.teacher.title }));
  await dialog.findByRole('alert');
  return { ...page, dialog };
}

describe('the change of teacher opened from the girls (R-OPEN-02)', () => {
  beforeEach(() => mockApi.reset());

  it('says whose teacher it is', async () => {
    const { dialog } = await open('course_finished');
    expect(dialog.getByText(new RegExp(GIRL.name))).toBeTruthy();
    expect(dialog.getByText(GIRL.code ?? '')).toBeTruthy();
  });

  it.each(['course_finished', 'course_not_found', 'subscription_not_found'] as const)(
    '%s leads on to her file, where the teacher is chosen',
    async (code) => {
      const { dialog, onOpen } = await open(code);
      expect(dialog.getByRole('alert').textContent).toBe(t.courseActions.errors[code]);
      fireEvent.click(dialog.getByRole('button', { name: W.openFile }));
      expect(onOpen.mock.calls).toEqual([[GIRL.id]]);
    },
  );

  it('any other failure offers no way that does not help', async () => {
    const { dialog } = await open('not_your_student');
    expect(dialog.queryByRole('button', { name: W.openFile })).toBeNull();
  });
});
