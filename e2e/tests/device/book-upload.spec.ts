import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';
import { dumpUi, flows, PACKAGE, saveLogs, seedDeviceFamily, shell } from '../../support/device';
import { grantRoom } from '../../support/device/share-voice';
import { bookPdf, bookVersion } from '../../support/teaching/book-pdf';
import { bookByTitle, finishRender } from '../../support/teaching/books-seed';

// A teacher uploads a PDF from the phone during a lesson (DEVICE_APP=staff): Android's own picker,
// the hash and the upload of a file near the 15 MB limit, then the book opens in the room.

const TITLE = 'devicebook';
const PAGES = 3;
const PADDING = 14 * 1024 * 1024;

/** Puts the file into the phone's Downloads and indexes it, as a real download would be. */
function onPhone(bytes: Buffer): void {
  const local = join(mkdtempSync(join(tmpdir(), 'book-')), `${TITLE}.pdf`);
  writeFileSync(local, bytes);
  execFileSync('adb', ['push', local, `/sdcard/Download/${TITLE}.pdf`], { timeout: 120_000 });
  shell('content call --uri content://media --method scan_volume --arg external_primary');
}

test.describe('a teacher uploads a book on the phone', () => {
  test.skip(process.env.DEVICE_APP !== 'staff', 'android-device.yml only (DEVICE_APP=staff)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('picks a 14 MB PDF in the lesson, then opens it', async ({ browser }) => {
    test.setTimeout(25 * 60_000);
    const family = await seedDeviceFamily(false);
    const pdf = Buffer.concat([bookPdf({ pages: PAGES, label: 'phone' }), Buffer.alloc(PADDING, 32)]);
    onPhone(pdf);
    const { email, password } = USERS.teacher;
    const failed = flows([
      ['staff/sign-in', { WHO: 'teacher', EMAIL: email, PASSWORD: password }],
      () => grantRoom(PACKAGE.staff),
      ['teacher/book-upload', { LESSON: family.lessonId, FILE: TITLE }],
      () => dumpUi('book-after-upload'),
    ]);
    saveLogs('book-upload');
    expect(failed).toEqual([]);
    const queued = await bookByTitle(TITLE);
    expect(queued).toMatchObject({ audience: 'owner', version: bookVersion(pdf) });
    expect(queued.render_queued_at).not.toBeNull();
    await finishRender(browser, { title: TITLE, pages: PAGES });
    failed.push(...flows([['teacher/book-open', { TITLE }]]));
    dumpUi('book-open');
    saveLogs('book-open');
    expect(failed).toEqual([]);
  });
});
