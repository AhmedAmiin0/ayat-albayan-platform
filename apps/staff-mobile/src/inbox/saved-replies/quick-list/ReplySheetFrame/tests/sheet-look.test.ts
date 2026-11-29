import { t } from '@ab/mobile-kit';
import { sheetLook } from '@/inbox/saved-replies/quick-list/ReplySheetFrame/sheet-look';

test('the short sheet: saved replies, half the window', () => {
  expect(sheetLook(false)).toEqual({
    testID: 'saved-replies-sheet',
    close: t.savedReplies.sheetClose,
    ratio: 0.5,
  });
});

test('the tall sheet: the quote sheet, most of the window', () => {
  expect(sheetLook(true)).toEqual({
    testID: 'quote-sheet',
    close: t.inbox.quote.close,
    ratio: 0.85,
  });
});

test('a given name replaces the test id and the close label, not the height', () => {
  const name = { testID: 'fill-reply-sheet', close: 'close' };
  expect(sheetLook(true, name)).toEqual({ ...name, ratio: 0.85 });
});
