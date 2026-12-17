import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { clearStages, GUARDIAN, openStage, word } from '../../../testing/mushaf-stage.fixture';

afterEach(clearStages);

const W = t.mushaf.watch;

describe('the guardian watches only', () => {
  it('no tools, no page turns, no follow banner; words cannot be tapped', async () => {
    const { sent } = await openStage({ me: GUARDIAN });
    const w = await word('1:1:1');
    await fireEvent.press(w);
    expect(sent).toEqual([]);
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(screen.queryByRole('button', { name: t.mushaf.follow.following })).toBeNull();
    expect(screen.getByText(W.note)).toBeTruthy();
    expect(screen.getByLabelText(W.legend)).toBeTruthy();
  });

  it('reads the teacher’s latest mark in a polite status line', async () => {
    const { fromLead } = await openStage({ me: GUARDIAN });
    await word('1:1:1');
    expect(screen.getByTestId('mushaf-watch-status')).toHaveTextContent('');
    await fromLead({ t: 'mark', w: '1:2:2', k: 'mistake' });
    const line = W.status.replace('{kind}', W.kinds.mistake).replace('{word}', 'لِلَّهِ');
    expect(screen.getByTestId('mushaf-watch-status')).toHaveTextContent(line);
  });
});
