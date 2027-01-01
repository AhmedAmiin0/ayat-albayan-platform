import type { StudentProfile } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forGirl, LIST, MAN, onFile, teacherLists, WOMAN } from './gender-switch.data';
import { choose, field, offered, save, showForm, teacher } from './gender-switch.fixture';

const updateStudent = vi.hoisted(() => vi.fn());
vi.mock('@/features/people/students/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  updateStudent,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const G = t.genderRule;
function open(student: StudentProfile, byId: object[]) {
  mockApi.onRead(teacherLists(byId));
  showForm(student);
}
const asked = () => mockApi.reads().map(({ path }) => path);

describe('StudentProfileForm: the teachers follow the gender just chosen (R-OPEN-01)', () => {
  beforeEach(() => {
    mockApi.reset();
    updateStudent.mockReset().mockResolvedValue({});
  });

  describe('a boy on file whose teacher is a man, set to girl', () => {
    const boy = onFile({ gender: 'male', teacher_id: MAN.id });

    it('offers women only, says why, and shows him as picked no more', async () => {
      open(boy, [MAN, WOMAN]);
      await waitFor(() => expect(offered()).toEqual(['', MAN.id, WOMAN.id]));
      choose(field(t.students.gender), 'female');
      await waitFor(() => expect(offered()).toEqual(['', WOMAN.id]));
      expect(teacher().value).toBe('');
      expect(teacher().options[0]?.textContent).toBe(G.chooseWoman);
      expect(screen.getByText(G.listNote)).toBeTruthy();
      expect(asked()).toEqual([`${LIST}?studentId=s1`, `${LIST}?studentGender=female`]);
    });

    it('saved without a pick it never takes him off the file by itself: the refusal guides', async () => {
      updateStudent.mockRejectedValue(new ApiError(409, { code: 'gender_rule', man_in: 'file' }));
      open(boy, [MAN, WOMAN]);
      choose(field(t.students.gender), 'female');
      await waitFor(() => expect(offered()).toEqual(['', WOMAN.id]));
      save();
      expect((await screen.findByRole('alert')).textContent).toBe(G.genderRefused);
      expect(updateStudent).toHaveBeenCalledWith('s1', { gender: 'female' });
    });

    it('says where to move the lessons he still has with her', async () => {
      const refusal = { code: 'gender_rule', man_in: 'lessons' };
      updateStudent.mockRejectedValue(new ApiError(409, refusal));
      open(boy, [MAN, WOMAN]);
      choose(field(t.students.gender), 'female');
      save();
      expect((await screen.findByRole('alert')).textContent).toBe(G.genderRefusedLessons);
    });

    it('a woman picked for her goes out with the gender', async () => {
      open(boy, [MAN, WOMAN]);
      choose(field(t.students.gender), 'female');
      await waitFor(() => expect(offered()).toEqual(['', WOMAN.id]));
      choose(teacher(), WOMAN.id);
      save();
      await waitFor(() =>
        expect(updateStudent).toHaveBeenCalledWith('s1', {
          gender: 'female',
          teacher_id: WOMAN.id,
        }),
      );
    });

    it('set back to boy, his teacher is there again', async () => {
      open(boy, [MAN, WOMAN]);
      choose(field(t.students.gender), 'female');
      await waitFor(() => expect(teacher().value).toBe(''));
      choose(field(t.students.gender), 'male');
      await waitFor(() => expect(teacher().value).toBe(MAN.id));
      expect(offered()).toEqual(['', MAN.id, WOMAN.id]);
    });
  });

  it('a file without a gender set to girl: the man who teaches her today stays, and is named', async () => {
    const hers = { ...forGirl(MAN), current_man: true };
    open(onFile({ gender: null, teacher_id: MAN.id }), [hers, forGirl(WOMAN)]);
    choose(field(t.students.gender), 'female');
    await waitFor(() => expect(offered()).toEqual(['', MAN.id, WOMAN.id]));
    expect(teacher().value).toBe(MAN.id);
    expect(screen.getByText(`${G.listNote} ${G.hersNote}`)).toBeTruthy();
    expect(asked().at(-1)).toBe(`${LIST}?studentId=s1&studentGender=female`);
    save();
    await waitFor(() => expect(updateStudent).toHaveBeenCalledWith('s1', { gender: 'female' }));
  });

  it('a girl on file set to boy: every teacher is offered and hers stays picked', async () => {
    open(onFile({ gender: 'female', teacher_id: WOMAN.id }), [forGirl(WOMAN)]);
    await waitFor(() => expect(offered()).toEqual(['', WOMAN.id]));
    choose(field(t.students.gender), 'male');
    await waitFor(() => expect(offered()).toEqual(['', MAN.id, WOMAN.id]));
    expect(teacher().value).toBe(WOMAN.id);
    expect(screen.queryByText(G.listNote)).toBeNull();
    save();
    await waitFor(() => expect(updateStudent).toHaveBeenCalledWith('s1', { gender: 'male' }));
  });

  it('her gender left alone: her man today can be picked again after another choice', async () => {
    const hers = { ...forGirl(MAN), current_man: true };
    open(onFile({ gender: 'female', teacher_id: MAN.id }), [hers, forGirl(WOMAN)]);
    await waitFor(() => expect(offered()).toEqual(['', MAN.id, WOMAN.id]));
    choose(teacher(), WOMAN.id);
    choose(teacher(), MAN.id);
    expect(teacher().value).toBe(MAN.id);
    expect(asked()).toEqual([`${LIST}?studentId=s1`]);
  });

  it('a man just picked for a boy gives way to the woman on file once she is a girl', async () => {
    open(onFile({ gender: 'male', teacher_id: WOMAN.id }), [MAN, WOMAN]);
    await waitFor(() => expect(offered()).toHaveLength(3));
    choose(teacher(), MAN.id);
    choose(field(t.students.gender), 'female');
    await waitFor(() => expect(teacher().value).toBe(WOMAN.id));
    save();
    await waitFor(() => expect(updateStudent).toHaveBeenCalledWith('s1', { gender: 'female' }));
  });

  it('«no teacher» chosen by a person is sent as such', async () => {
    open(onFile({ gender: 'male', teacher_id: MAN.id }), [MAN, WOMAN]);
    await waitFor(() => expect(offered()).toHaveLength(3));
    choose(teacher(), '');
    save();
    await waitFor(() => expect(updateStudent).toHaveBeenCalledWith('s1', { teacher_id: null }));
  });
});
