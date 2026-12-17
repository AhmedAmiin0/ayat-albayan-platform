import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import {
  clearStages,
  GUARDIAN,
  LEAD,
  openStage,
  PUPIL,
  word,
} from '../../../testing/mushaf-stage.fixture';

afterEach(clearStages);

describe('what the phone page shows beyond colour', () => {
  it('a marked word carries its kind sign, a pointed word the pointer name', async () => {
    const { fromLead } = await openStage({ me: GUARDIAN });
    await word('1:1:1');
    await fromLead({ t: 'mark', w: '1:2:2', k: 'mistake' });
    await fromLead({ t: 'mark', w: '1:2:3', k: 'tajweed' });
    await fromLead({ t: 'point', w: '1:3:1' });
    expect(screen.getByTestId('mushaf-sign-1:2:2')).toHaveTextContent('×');
    expect(screen.getByTestId('mushaf-sign-1:2:3')).toHaveTextContent('≈');
    expect(screen.getByTestId('mushaf-tag-1:3:1')).toHaveTextContent(t.mushaf.pointer.teacher);
    expect(screen.queryByTestId('mushaf-sign-1:1:1')).toBeNull();
  });

  it('a screen reader hears the page marks and pointers in one live line', async () => {
    const { fromLead } = await openStage({ me: GUARDIAN });
    await word('1:1:1');
    const notes = () => screen.getByTestId('mushaf-page-notes');
    expect(notes()).toHaveTextContent(t.mushaf.notes.empty);
    expect(notes().props.accessibilityLiveRegion).toBe('polite');
    await fromLead({ t: 'mark', w: '1:2:2', k: 'mistake' });
    const line = t.mushaf.notes.title.replace('{list}', `لِلَّهِ · ${t.mushaf.kinds.mistake}`);
    expect(notes()).toHaveTextContent(line);
  });
});

describe('the font of the phone page', () => {
  it('a font that cannot be loaded shows a notice, never the text in the system face', async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    await openStage({ me: LEAD, font: { load } });
    expect(await screen.findByText(t.mushaf.fontFailed)).toBeTruthy();
    expect(screen.queryByTestId('mushaf-word-1:1:1')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t.mushaf.retry }));
    expect(await word('1:1:1')).toBeTruthy();
  });
});

describe('the layout of the phone page', () => {
  it('pins the teacher tool picker under the scrolling page, switches stay in the scroll', async () => {
    await openStage({ me: LEAD });
    await word('1:1:1');
    const pinned = within(screen.getByTestId('mushaf-pinned'));
    expect(pinned.getByRole('radio', { name: t.mushaf.tools.mistake })).toBeTruthy();
    expect(pinned.queryByLabelText(t.mushaf.perms.student)).toBeNull();
    expect(screen.getByLabelText(t.mushaf.perms.student)).toBeTruthy();
  });

  it('pins the guardian status line under the page', async () => {
    await openStage({ me: GUARDIAN });
    await word('1:1:1');
    const pinned = within(screen.getByTestId('mushaf-pinned'));
    expect(pinned.getByTestId('mushaf-watch-status')).toBeTruthy();
  });

  it('the follow banner dot tells following from reading alone', async () => {
    await openStage({ me: PUPIL });
    await word('1:1:1');
    expect(screen.getByTestId('mushaf-follow-dot-following')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.mushaf.follow.following }));
    expect(screen.getByTestId('mushaf-follow-dot-alone')).toBeTruthy();
  });
});

describe('the surah picker', () => {
  it('turns everyone to the page a picked surah starts on, and names it in the header', async () => {
    const { sent } = await openStage({ me: LEAD });
    await word('1:1:1');
    await fireEvent.press(screen.getByRole('button', { name: t.mushaf.pickSurah }));
    const sheet = within(screen.getByTestId('mushaf-surah-sheet'));
    await fireEvent.press(sheet.getByText('سورة يس'));
    expect(sent).toContainEqual({ t: 'goto', p: 440 });
    await waitFor(() =>
      expect(screen.getByTestId('mushaf-where')).toHaveTextContent('سورة يس · الصفحة ٤٤٠'),
    );
  });

  it('a guardian, who only watches, has no picker', async () => {
    await openStage({ me: GUARDIAN });
    await word('1:1:1');
    expect(screen.getByTestId('mushaf-where')).toHaveTextContent('سورة الفاتحة · الصفحة ١');
    expect(screen.queryByRole('button', { name: t.mushaf.pickSurah })).toBeNull();
  });
});
