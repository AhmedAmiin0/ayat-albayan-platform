import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as WordHook from '../use-page-word';
import { t } from '../../../../../lib/i18n/i18n';
import { clearStages, LEAD, openStage, word } from '../../../testing/mushaf-stage.fixture';

// docs/73 «A mark re-renders only its word», on the phone: each render of a word runs its own
// hook once, so counting the hook's calls per word key counts the word's renders.
const mockRenders = new Map<string, number>();

jest.mock('../use-page-word', () => {
  const real = jest.requireActual<typeof WordHook>('../use-page-word');
  return {
    usePageWord: (props: Parameters<typeof real.usePageWord>[0]) => {
      mockRenders.set(props.word, (mockRenders.get(props.word) ?? 0) + 1);
      return real.usePageWord(props);
    },
  };
});

afterEach(clearStages);

describe('a mark re-renders only its word (the real phone page word)', () => {
  it('marking, pointing and picking a tool leave the other words alone', async () => {
    const { mushaf } = await openStage({ me: LEAD });
    await word('1:1:1');
    mockRenders.clear();
    await fireEvent.press(await word('1:2:2'));
    expect([...mockRenders]).toEqual([['1:2:2', 1]]);
    mockRenders.clear();
    await fireEvent.press(screen.getByRole('radio', { name: t.mushaf.tools.note }));
    await act(async () => mushaf.setFollow(true));
    expect(mockRenders.size).toBe(0);
    await act(async () => mushaf.point('1:1:1'));
    expect([...mockRenders]).toEqual([['1:1:1', 1]]);
  });
});
