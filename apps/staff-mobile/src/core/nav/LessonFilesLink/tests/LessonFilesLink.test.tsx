import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { LessonFilesLink } from '@/core/nav/LessonFilesLink';

const mockPush = jest.fn();
let mockPath = '/teacher/reports/l1';
jest.mock('expo-router', () => ({
  router: { push: (href: string) => mockPush(href) },
  usePathname: () => mockPath,
}));

beforeEach(() => mockPush.mockClear());

async function press(admin: boolean) {
  await render(<LessonFilesLink lessonId="l 1" admin={admin} />);
  await fireEvent.press(screen.getByText(t.lessonFiles.title));
}

test.each([
  ['/teacher/reports/l1', '/teacher/reports/lesson-files/l%201'],
  ['/teacher/today/report/l1', '/teacher/today/lesson-files/l%201'],
  ['/teacher/students/report/l1', '/teacher/students/lesson-files/l%201'],
  ['/teacher/students/recordings/s1', '/teacher/students/lesson-files/l%201'],
])('a teacher at %s: the files open in that same stack (%s), so back returns there', async (at, href) => {
  mockPath = at;
  await press(false);
  expect(mockPush).toHaveBeenCalledWith(href);
});

test('a teacher elsewhere: the students stack', async () => {
  mockPath = '/teacher/schedule';
  await press(false);
  expect(mockPush).toHaveBeenCalledWith('/teacher/students/lesson-files/l%201');
});

test('the admin: the admin students stack', async () => {
  mockPath = '/students/s1';
  await press(true);
  expect(mockPush).toHaveBeenCalledWith('/students/lesson-files/l%201');
});
