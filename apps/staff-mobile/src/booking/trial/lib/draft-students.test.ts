import { studentsOf } from './draft-students';

const sara = { id: 's-2', name: 'سارة', code: null, guardianName: 'أم سارة', guardianPhone: '' };

test('the child typed in is asked for by the gender of the first step (R-OPEN)', () => {
  expect(studentsOf({ studentGender: 'female' }, null)).toEqual([{ gender: 'female' }]);
  expect(studentsOf({ studentGender: null }, { force: true })).toEqual([{ gender: null }]);
});

test('every other child of a group is asked for by its file', () => {
  const draft = { studentGender: 'male' as const, group: [sara] };
  expect(studentsOf(draft, null)).toEqual([{ gender: 'male' }, { id: 's-2' }]);
});

test('a child booked from its file is asked for by the file, not by what was typed', () => {
  const draft = { studentGender: null, group: [sara] };
  expect(studentsOf(draft, { existingId: 's-9' })).toEqual([{ id: 's-9' }, { id: 's-2' }]);
});
