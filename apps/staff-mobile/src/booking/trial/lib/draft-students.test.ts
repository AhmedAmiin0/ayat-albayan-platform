import { studentsOf } from './draft-students';

const sara = { id: 's-2', name: 'سارة', code: null, guardianName: 'أم سارة', guardianPhone: '' };

test('the child typed in is asked for by the gender of the first step (R-OPEN)', () => {
  expect(studentsOf({ studentGender: 'female' })).toEqual([{ gender: 'female' }]);
  expect(studentsOf({ studentGender: null })).toEqual([{ gender: null }]);
});

test('every other child of a group is asked for by its file', () => {
  const draft = { studentGender: 'male' as const, group: [sara] };
  expect(studentsOf(draft)).toEqual([{ gender: 'male' }, { id: 's-2' }]);
});
