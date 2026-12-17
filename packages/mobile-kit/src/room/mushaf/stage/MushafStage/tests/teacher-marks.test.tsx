import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import {
  clearStages,
  labelOf,
  LEAD,
  openStage,
  word,
} from '../../../testing/mushaf-stage.fixture';

afterEach(clearStages);

const tool = (name: string) => screen.getByRole('radio', { name });

describe('the teacher marks the shared page with a finger', () => {
  it('draws the page: surah heading, words by key, ayah ends with Arabic digits, the credit', async () => {
    await openStage({ me: LEAD });
    expect(await screen.findByRole('header', { name: 'سورة الفاتحة' })).toBeTruthy();
    expect(labelOf(await word('1:1:1'))).toContain('بِسْمِ');
    expect(screen.getByTestId('mushaf-ayah-end-1:3')).toHaveTextContent('\u06DD٣');
    expect(screen.getByText(t.mushaf.credit)).toBeTruthy();
    expect(screen.getByTestId('mushaf-where')).toHaveTextContent('الجزء ١ · الصفحة ١ من ٦٠٤');
  });

  it('marks a word with the picked tool, lists it, and a second tap clears it', async () => {
    const { sent } = await openStage({ me: LEAD });
    expect(tool(t.mushaf.tools.mistake).props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(await word('1:2:2'));
    expect(labelOf(await word('1:2:2'))).toContain(t.mushaf.kinds.mistake);
    expect(sent).toContainEqual({ t: 'mark', w: '1:2:2', k: 'mistake' });
    const list = screen.getByTestId('mushaf-marks');
    expect(within(list).getByText('لِلَّهِ')).toBeTruthy();
    expect(screen.getByText(t.mushaf.marks.title.replace('{count}', '١'))).toBeTruthy();
    await fireEvent.press(await word('1:2:2'));
    expect(labelOf(await word('1:2:2'))).not.toContain(t.mushaf.kinds.mistake);
    expect(within(list).queryByText('لِلَّهِ')).toBeNull();
  });

  it('another tool replaces the kind; the eraser clears it; an ayah end shades the verse', async () => {
    await openStage({ me: LEAD });
    await fireEvent.press(await word('1:1:2'));
    await fireEvent.press(tool(t.mushaf.tools.tajweed));
    await fireEvent.press(await word('1:1:2'));
    expect(labelOf(await word('1:1:2'))).toContain(t.mushaf.kinds.tajweed);
    await fireEvent.press(tool(t.mushaf.tools.erase));
    await fireEvent.press(await word('1:1:2'));
    expect(labelOf(await word('1:1:2'))).toBe('ٱللَّهِ، الآية ١');
    await fireEvent.press(screen.getByTestId('mushaf-ayah-end-1:2'));
    expect(labelOf(await word('1:2:1'))).toContain(t.mushaf.shaded);
  });

  it('turns everyone’s page and sets the students’ permissions', async () => {
    const { sent } = await openStage({ me: LEAD });
    await word('1:1:1');
    await fireEvent.press(screen.getByRole('button', { name: t.mushaf.next }));
    expect(sent).toContainEqual({ t: 'goto', p: 2 });
    expect(await screen.findByRole('header', { name: 'سورة البقرة' })).toBeTruthy();
    await fireEvent(screen.getByLabelText(t.mushaf.perms.student), 'valueChange', true);
    expect(sent).toContainEqual({ t: 'perm', student: true });
    await fireEvent(screen.getByLabelText(t.mushaf.perms.follow), 'valueChange', true);
    expect(sent).toContainEqual({ t: 'follow', on: true });
  });
});
