import { mushafKeys } from '@ab/client-core/mushaf';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { mushafNumber } from '../../../look';
import { failingFiles } from '../../../testing/mushaf-pages.fixture';
import { clearStages, LEAD, openStage, word } from '../../../testing/mushaf-stage.fixture';

afterEach(clearStages);

describe('the page files in memory on the phone', () => {
  it('keeps only the open page and the pages beside it (docs/73 «page ± 1»)', async () => {
    const { client } = await openStage({ me: LEAD });
    await word('1:1:1');
    for (const page of [2, 3, 4, 5]) {
      await fireEvent.press(screen.getByRole('button', { name: t.mushaf.next }));
      await screen.findByText(`الجزء ١ · الصفحة ${mushafNumber(page)} من ٦٠٤`);
    }
    const cached = () =>
      client
        .getQueryCache()
        .findAll({ queryKey: mushafKeys.pages() })
        .map((q) => q.queryKey[3]);
    await waitFor(() => expect(cached().sort()).toEqual([4, 5, 6]));
  });

  it('a page file that cannot be read offers a retry', async () => {
    await openStage({ me: LEAD, files: failingFiles() });
    expect(await screen.findByText(t.mushaf.failed)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.mushaf.retry })).toBeTruthy();
  });
});
