// Test data only: the teacher's phone room with the typed book of the list shared.
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import type { FakePlatform } from '../../state/room-test-kit';
import type { BookRoomOptions } from '../room';
import { bookRoom, TYPED_TITLE } from './book-room.fixture';

/** The teacher opens Tuhfat al-Atfal from the books sheet and its first page shows. */
export async function teacherWithTyped(
  more: Omit<BookRoomOptions, 'enabled'> = {},
): Promise<FakePlatform> {
  const p = await bookRoom('teacher', true, more);
  await fireEvent.press(screen.getByRole('button', { name: t.bookRoom.button.start }));
  const sheet = await screen.findByTestId('books-sheet');
  await fireEvent.press(await within(sheet).findByRole('button', { name: TYPED_TITLE }));
  await screen.findByTestId('typed-page');
  return p;
}
