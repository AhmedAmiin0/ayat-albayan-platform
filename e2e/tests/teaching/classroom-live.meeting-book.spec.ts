import { ar, expect, test } from '../../support/core/fixtures';
import {
  expectConnected,
  LIVE,
  MEDIA_FLAGS,
  newMeeting,
  roomPage,
  shot,
} from '../../support/teaching/classroom-live';
import {
  BOOK_PAGES,
  bookRoom,
  expectBookPage,
  setBooksEnabled,
  tapBookPage,
  watchBookPages,
} from '../../support/teaching/books';
import { seedRenderedBook } from '../../support/teaching/books-seed';
import { closeAll } from '../../support/teaching/mushaf-room';

// docs/82 §3 and §4: whoever leads an internal meeting opens a book, a guest with only the link
// follows its pages, and one button hides it for everyone and shows it again on the same page.

const T = ar.bookRoom.toggle;

test.use({ launchOptions: { args: MEDIA_FLAGS } });

test.describe('a book in an internal meeting', () => {
  test.skip(!LIVE, 'needs a LiveKit server (LIVEKIT_URL)');
  test.beforeEach(() => setBooksEnabled(true));
  test.afterEach(() => setBooksEnabled(false));

  test('a guest follows page 1, then 2; the button hides it and shows page 2 again', async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const title = `كتاب الاجتماع ${Date.now() % 1e6}`;
    await seedRenderedBook(browser, { title, pages: BOOK_PAGES });
    const leader = await roomPage(browser, 'admin');
    const link = await newMeeting(leader, `اجتماع الكتاب ${Date.now() % 1e5}`);
    const guest = await roomPage(browser, null);
    await guest.goto(link);
    await guest.getByLabel(new RegExp(ar.classroom.guest.name)).fill('سهيلة');
    await guest.getByRole('button', { name: ar.classroom.guest.join }).click();
    await expectConnected(leader, 2);
    await expectConnected(guest, 2);
    watchBookPages(leader);
    watchBookPages(guest);
    const L = bookRoom(leader);
    const G = bookRoom(guest);

    await L.button.click();
    await shot(leader, 'meeting-books-sheet');
    await L.pick(title).click();
    for (const page of [leader, guest]) await expectBookPage(page, 1);
    for (const control of [G.button, G.toggle, L.saveMarks]) await expect(control).toHaveCount(0);
    await L.next.click();
    await expectBookPage(guest, 2);
    await tapBookPage(leader, { tool: 'mistake', x: 0.5, y: 0.4 });
    await expect(G.ring('mistake')).toHaveCount(1);
    await shot(leader, 'meeting-book-leader');

    await expect(L.toggle).toHaveText(T.hideBook);
    await L.toggle.click();
    for (const page of [L, G]) await expect(page.stage).toHaveCount(0);
    await expect(L.toggle).toHaveText(T.showBook);
    await L.toggle.click();
    for (const page of [leader, guest]) {
      await expectBookPage(page, 2);
      await expect(bookRoom(page).ring('mistake')).toHaveCount(1);
    }
    await closeAll([leader, guest]);
  });
});
