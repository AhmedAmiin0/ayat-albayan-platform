import { aTypedText } from '@ab/client-core/books/testing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { TYPED_ID } from '../../testing/book-room.fixture';
import { teacherWithTyped } from '../../testing/typed-room.fixture';

const T = t.bookRoom.typed;
const STUDENTS = [{ id: 's-1', name: 'سارة' }];

// jest-expo's window reports fontScale 2: each test sets the scale it reads.
const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 780, scale: 3, fontScale: mockFontScale() }),
}));

beforeEach(async () => {
  mockFontScale.mockReturnValue(1);
  await AsyncStorage.clear();
});

describe('a typed book’s marks, source and sizes on the phone (docs/74 Phase 2)', () => {
  it('the last page ends with the credit and the source line', async () => {
    await teacherWithTyped();
    const { book } = aTypedText();
    expect(await screen.findByText(new RegExp(book.author))).toBeTruthy();
    expect(screen.getByText(new RegExp(book.source_urls[0] ?? 'none'))).toBeTruthy();
  });

  it('lists each word mark and saves it to the report with its locator', async () => {
    const onSaveMarks = jest.fn(async () => undefined);
    await teacherWithTyped({ onSaveMarks, students: STUDENTS });
    await fireEvent.press(await screen.findByTestId('typed-word-2-1-2'));
    const row = T.markRow
      .replace('{verse}', '٢')
      .replace('{half}', t.bookReport.halves.ajuz)
      .replace('{word}', '٣')
      .replace('{kind}', t.mushaf.kinds.mistake);
    expect(await screen.findByText(row)).toBeTruthy();
    expect(screen.getByText(t.bookRoom.marks.title.replace('{count}', '١'))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.mushaf.marks.save }));
    expect(onSaveMarks).toHaveBeenCalledWith(
      expect.objectContaining({
        studentId: 's-1',
        words: [expect.objectContaining({ b: TYPED_ID, p: 1, n: 2, h: 1, w: 2, l: null })],
      }),
    );
  });

  it('draws at font scale 1.3 with every word a 44 dp line', async () => {
    mockFontScale.mockReturnValue(1.3);
    await teacherWithTyped();
    const half = await screen.findByTestId('typed-half-1-0');
    const flat = StyleSheet.flatten(half.props.style);
    expect(flat.writingDirection).toBe('rtl');
    expect(flat.lineHeight).toBeGreaterThanOrEqual(44);
  });
});
