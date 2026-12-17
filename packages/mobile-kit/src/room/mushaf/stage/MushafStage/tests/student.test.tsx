import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import {
  clearStages,
  labelOf,
  openStage,
  PUPIL,
  word,
} from '../../../testing/mushaf-stage.fixture';

afterEach(clearStages);

const F = t.mushaf.follow;

describe('the student on the phone', () => {
  it('while refused: no tools, a tapped word does nothing and sends nothing', async () => {
    const { sent } = await openStage({ me: PUPIL });
    const w = await word('1:1:1');
    expect(w.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(w);
    expect(screen.queryByTestId('mushaf-student-tools')).toBeNull();
    expect(screen.queryByRole('radio', { name: t.mushaf.tools.mistake })).toBeNull();
    expect(sent).toEqual([]);
  });

  it('once allowed: points and shades; marking stays the teacher’s, shown locked', async () => {
    const { sent, fromLead } = await openStage({ me: PUPIL });
    await word('1:1:1');
    await fromLead({ t: 'perm', student: true });
    expect(screen.getByText(t.mushaf.studentHint)).toBeTruthy();
    const locked = screen.getByRole('radio', { name: t.mushaf.tools.mistake });
    expect(locked.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(await word('1:2:3'));
    expect(sent).toEqual([{ t: 'point', w: '1:2:3' }]);
    expect(labelOf(await word('1:2:3'))).toContain(t.mushaf.pointer.me);
    await fireEvent.press(screen.getByRole('radio', { name: t.mushaf.tools.shade }));
    await fireEvent.press(await word('1:3:1'));
    expect(sent).toContainEqual({ t: 'shade', a: '1:3', on: true });
  });

  it('a permission taken back removes the tools again', async () => {
    const { fromLead } = await openStage({ me: PUPIL });
    await word('1:1:1');
    await fromLead({ t: 'perm', student: true });
    await fromLead({ t: 'perm', student: false });
    expect(screen.queryByTestId('mushaf-student-tools')).toBeNull();
  });

  it('follows the teacher, browses alone with the banner, and comes back', async () => {
    const { fromLead } = await openStage({ me: PUPIL });
    await word('1:1:1');
    await fireEvent.press(screen.getByRole('button', { name: F.following }));
    await fromLead({ t: 'goto', p: 2 });
    expect(screen.getByTestId('mushaf-where')).toHaveTextContent('سورة الفاتحة · الصفحة ١');
    await fireEvent.press(screen.getByRole('button', { name: F.browsing }));
    expect(await screen.findByRole('header', { name: 'سورة البقرة' })).toBeTruthy();
  });
});
