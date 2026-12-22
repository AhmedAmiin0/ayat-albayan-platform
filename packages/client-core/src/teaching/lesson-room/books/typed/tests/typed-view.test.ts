import { describe, expect, it } from 'vitest';
import { aBookState, MARK_ID, OTHER_MARK_ID } from '../../testing/book-state.builder';
import { aTypedText } from '../../testing/lesson-book.builder';
import { sourceLine, typedPageView, wordMarksOf, wordSignature } from '../typed-view';

const at = { n: 1, h: 0 as const, w: 1 };

describe('typed book page view (docs/74 Phase 2)', () => {
  it('shows the verses of the page, its count, and closes the last page with the sources', () => {
    const view = typedPageView(aTypedText().book, 1);
    expect(view.count).toBe(1);
    expect(view.items.map((i) => i.k)).toEqual(['heading', 'verse', 'verse']);
    expect(view.last).toBe(true);
  });

  it('a page past the book shows nothing rather than failing', () => {
    expect(typedPageView(aTypedText().book, 9).items).toEqual([]);
  });

  it('writes the credit and the source line from the book itself', () => {
    const words = { credit: '«{title}» نظم {author} (تُوفِّي سنة {died} هـ).', source: 'المصدر: {sources}', sourceSeparator: '، ' };
    expect(sourceLine(aTypedText().book, words, String)).toEqual({
      credit: '«تحفة الأطفال» نظم سليمان الجمزوري (تُوفِّي سنة 1198 هـ).',
      source: 'المصدر: https://example.org/tuhfa',
    });
  });

  it("one word's marks: the whole word's kinds and each marked letter", () => {
    const state = aBookState()
      .typedOpened(1)
      .worded({ id: MARK_ID, p: 1, ...at, k: 'mistake' })
      .worded({ id: OTHER_MARK_ID, p: 1, ...at, l: 2, k: 'tajweed' })
      .build();
    const signature = wordSignature(state, at);
    expect(signature).toBe('mistake|2:tajweed');
    expect(wordMarksOf(signature)).toEqual({ kinds: ['mistake'], letters: [{ l: 2, k: 'tajweed' }] });
  });

  it('an unmarked word, or one on another page, has an empty signature', () => {
    const state = aBookState().typedOpened(2).worded({ id: MARK_ID, p: 1, ...at }).build();
    expect(wordSignature(state, at)).toBe('');
    expect(wordMarksOf('')).toEqual({ kinds: [], letters: [] });
  });
});
