import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { CompactLessonRow } from '@/calendar/compact/CompactLessonRow';
import { renderWithQuery } from '@/test/query';
import { lesson, yusuf } from '@/today/testing/fixtures';

const ONE = lesson({ id: 'l1' });
const own = { label: 'بقي تقرير: يوسف', tone: 'act', glyph: 'half' } as const;
const opened = t.lessons.sheet.openRow.replace('{names}', yusuf.name);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-09-20T10:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('the viewer’s own word stands for the status, on the row and in what is heard', async () => {
  const onOpen = jest.fn();
  await renderWithQuery(<CompactLessonRow lesson={ONE} onOpen={onOpen} word={() => own} />);
  expect(screen.getByText('بقي تقرير: يوسف')).toBeTruthy();
  const row = screen.getByRole('button', { name: opened });
  expect(row.props.accessibilityHint).toContain('بقي تقرير: يوسف');
  await fireEvent.press(row);
  expect(onOpen).toHaveBeenCalledWith(ONE);
});

test('without a word of their own the row keeps the status', async () => {
  await renderWithQuery(<CompactLessonRow lesson={ONE} onOpen={jest.fn()} word={() => null} />);
  expect(screen.queryByText('بقي تقرير: يوسف')).toBeNull();
  expect(screen.getByRole('button', { name: opened })).toBeTruthy();
});

test('a dated row says its day and time in its name; a row that opens nothing is no button', async () => {
  await renderWithQuery(<CompactLessonRow lesson={ONE} onOpen={jest.fn()} dated />);
  const { accessibilityLabel } = screen.getByRole('button').props;
  expect(accessibilityLabel.startsWith(`${opened} · `)).toBe(true);
  await renderWithQuery(<CompactLessonRow lesson={ONE} />);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});
