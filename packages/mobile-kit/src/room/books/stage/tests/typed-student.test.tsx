import { VERSION } from '@ab/client-core/books/testing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { bookFromTeacher, bookRoom, bookSent, TYPED_ID } from '../../testing/book-room.fixture';
import { teacherWithTyped } from '../../testing/typed-room.fixture';

const open = { t: 'open', b: TYPED_ID, v: VERSION, p: 1, k: 'text' } as const;
const word = (at: string) => screen.findByTestId(`typed-word-${at}`);
const tool = (name: string) => screen.getByRole('radio', { name });
const chosen = () => screen.queryAllByRole('radio', { checked: true });

beforeEach(() => AsyncStorage.clear());

describe('the tool a typed book works with on the phone (docs/82 §5)', () => {
  it('an allowed student’s tap marks nothing until they pick a tool, and none shows', async () => {
    const p = await bookRoom('guest');
    await bookFromTeacher(p, open);
    await bookFromTeacher(p, { t: 'perm', student: true });
    await fireEvent.press(await word('1-0-0'));
    expect(chosen()).toHaveLength(0);
    expect(bookSent(p)).not.toContainEqual(expect.objectContaining({ t: 'wmark' }));
    expect(screen.getByText(t.bookRoom.typed.studentHint)).toBeTruthy();
    await fireEvent.press(tool(t.bookRoom.tools.mistake));
    expect(chosen()).toHaveLength(1);
    await fireEvent.press(await word('1-0-0'));
    expect(bookSent(p)).toContainEqual(expect.objectContaining({ t: 'wmark', k: 'mistake' }));
  });

  it('a teacher who picked none marks a mistake, and it shows as chosen', async () => {
    const p = await teacherWithTyped();
    expect(tool(t.bookRoom.tools.mistake)).toBeChecked();
    await fireEvent.press(await word('1-0-0'));
    expect(bookSent(p)).toContainEqual(expect.objectContaining({ t: 'wmark', k: 'mistake' }));
  });
});
