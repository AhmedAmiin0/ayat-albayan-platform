import { namedWithCode } from './student-line.helpers';

test('the name with the code; a student without a code is only named', () => {
  const listed = { name: 'ريم', openFile: jest.fn() };
  expect(namedWithCode({ ...listed, code: 'AB-0101' })).toBe('ريم · AB-0101');
  expect(namedWithCode({ ...listed, code: null })).toBe('ريم');
});
