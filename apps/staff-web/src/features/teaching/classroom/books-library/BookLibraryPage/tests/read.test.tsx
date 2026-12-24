import { fireEvent, screen, within } from '@testing-library/react';
import { aLibraryBook } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { libraryApi, showLibrary } from './library.fixture';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => libraryApi.call(request),
}));

const w = t.bookLibrary;
const ID = 'a7b10000-0000-4000-8000-000000000001';
const TUHFA = aLibraryBook({ id: ID, title: 'تحفة الأطفال', kind: 'text' })
  .ready(8)
  .disabled()
  .build();
const NOUR = aLibraryBook({ id: 'b1000000-0000-4000-8000-000000000001', title: 'نور البيان' })
  .ready(40)
  .build();
const TEXT = {
  book_id: ID,
  version: TUHFA.version,
  book: {
    title: 'تحفة الأطفال والغلمان في تجويد القرآن',
    author: 'سليمان بن حسين الجمزوري',
    died_hijri: 1198,
    source_urls: ['https://example.org/tuhfa'],
    chapters: [{ title: 'المقدمة', verses: [{ n: 1, sadr: 'يَقُولُ رَاجِي', ajuz: 'دَوْمًا سُلَيْمَانُ' }] }],
  },
};

describe('the library reads a typed book before it is on (docs/74 Phase 2)', () => {
  it('a typed book says so and has a read action; a PDF book has none', async () => {
    showLibrary([TUHFA, NOUR]);
    const list = await screen.findByRole('list', { name: w.listLabel });
    const typedRow = within(within(list).getByText('تحفة الأطفال').closest('li') ?? list);
    expect(typedRow.getByText(w.typed.badge)).toBeTruthy();
    expect(
      typedRow.getByRole('button', { name: w.typed.read.replace('{title}', 'تحفة الأطفال') }),
    ).toBeTruthy();
    const pdfRow = within(within(list).getByText('نور البيان').closest('li') ?? list);
    expect(pdfRow.queryByText(w.typed.readShort)).toBeNull();
  });

  it('opens the whole text of a switched-off typed book, with its source line', async () => {
    libraryApi.answer('GET', `/books/${ID}/text`, TEXT);
    showLibrary([TUHFA]);
    fireEvent.click(
      await screen.findByRole('button', { name: w.typed.read.replace('{title}', 'تحفة الأطفال') }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('المقدمة')).toBeTruthy();
    expect(within(dialog).getByTestId('typed-verse').textContent).toContain('سُلَيْمَانُ');
    expect(within(dialog).getByTestId('typed-source').textContent).toContain(
      'https://example.org/tuhfa',
    );
    expect(within(dialog).getByText(w.typed.proofread)).toBeTruthy();
  });
});
