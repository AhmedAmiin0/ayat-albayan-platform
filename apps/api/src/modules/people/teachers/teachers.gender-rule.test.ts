import { describe, expect, it, vi } from 'vitest';
import { aFit, aStudentFile, REFUSED, WOMAN } from './fit/testing/teacher-fit.fakes';
import type { TeacherUsernames } from './teacher-username';
import { TeachersController } from './teachers.controller';
import type { TeachersRepo } from './teachers.repo';
import type { TeachersSettings } from './teachers.settings';

describe('PATCH /teachers/:id with a gender (R-OPEN)', () => {
  it('refuses the word man for a teacher of girls, and saves nothing', async () => {
    const repo = { get: vi.fn(), update: vi.fn() };
    const usernames = { set: vi.fn() };
    const controller = new TeachersController(
      repo as unknown as TeachersRepo,
      {} as TeachersSettings,
      usernames as unknown as TeacherUsernames,
      aFit({ students: [aStudentFile({ teacher_id: WOMAN })] }),
    );
    const body = { gender: 'male' as const, username: 'new-name' };
    const save = controller.update({ params: { id: WOMAN }, body } as never);
    await expect(save).rejects.toMatchObject(REFUSED);
    expect(repo.update).not.toHaveBeenCalled();
    expect(usernames.set).not.toHaveBeenCalled();
  });
});
