import { recordingsName } from '@/student-file/screens/StudentRecordingsScreen/recordings-screen.helpers';

const own = [
  { id: 's1', name: 'Student one' },
  { id: 's2', name: 'Student two' },
];

test('recordingsName: the admin read wins', () => {
  expect(recordingsName('Read name', own, 's1')).toBe('Read name');
});

test('recordingsName: a teacher finds the student among her own', () => {
  expect(recordingsName(undefined, own, 's2')).toBe('Student two');
});

test('recordingsName: unknown until either answers or when not hers', () => {
  expect(recordingsName(undefined, undefined, 's1')).toBeUndefined();
  expect(recordingsName(undefined, own, 's9')).toBeUndefined();
});
