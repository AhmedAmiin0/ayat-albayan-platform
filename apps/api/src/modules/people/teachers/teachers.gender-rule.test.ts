import { describe, expect, it, vi } from 'vitest';
import {
  aFit,
  aFitNobodyChose,
  aStudentFile,
  REFUSED,
  WOMAN,
} from './fit/testing/teacher-fit.fakes';
import { readerOf } from '@/common/settings/settings.fakes';
import type { StaffLoginRule } from '@/modules/people/staff';
import type { TeacherFit } from './fit';
import { TeacherEditRules } from './teacher-edit-rules';
import type { TeacherUsernames } from './teacher-username';
import { TeachersController } from './teachers.controller';
import type { TeachersRepo } from './teachers.repo';
import { TeachersSettings } from './teachers.settings';

const BODY = { gender: 'male' as const, username: 'new-name' };
const taught = { students: [aStudentFile({ teacher_id: WOMAN })] };

function setup(fit: TeacherFit) {
  const teacher = { id: WOMAN, profile_id: null };
  const repo = {
    get: vi.fn().mockResolvedValue(teacher),
    update: vi.fn().mockResolvedValue(teacher),
    photo: vi.fn().mockResolvedValue(null),
  };
  const usernames = { set: vi.fn(), of: vi.fn().mockResolvedValue(null) };
  const teachers = repo as unknown as TeachersRepo;
  const staffFiles = { assertMayLink: vi.fn() } as unknown as StaffLoginRule;
  const controller = new TeachersController(
    teachers,
    readerOf(TeachersSettings),
    usernames as unknown as TeacherUsernames,
    new TeacherEditRules(teachers, staffFiles, fit),
  );
  const save = () => controller.update({ params: { id: WOMAN }, body: BODY } as never, {} as never);
  return { repo, usernames, save };
}

describe('PATCH /teachers/:id with a gender (R-OPEN)', () => {
  it('refuses the word man for a teacher of girls, and saves nothing', async () => {
    const { repo, usernames, save } = setup(aFit(taught));
    await expect(save()).rejects.toMatchObject(REFUSED);
    expect(repo.update).not.toHaveBeenCalled();
    expect(usernames.set).not.toHaveBeenCalled();
  });

  it('saves it while nobody turned the rule on', async () => {
    const { repo, save } = setup(aFitNobodyChose(taught));
    await save();
    expect(repo.update).toHaveBeenCalledTimes(1);
  });
});
