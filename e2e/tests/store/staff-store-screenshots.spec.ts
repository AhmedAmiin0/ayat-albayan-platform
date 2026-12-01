import { expect, test } from '../../support/core/fixtures';
import { authFile } from '../../support/core/users';
import { seedStoreFamily } from '../../support/store/store-family';
import { shoot, storePage, toDark } from '../../support/store/store-shots';
import type { Shot } from '../../support/store/store.types';

// The Google Play phone screenshots of the staff app («Ayat Al-Bayan Team»), taken from the staff
// web's teacher pages (the same screens) as the demo family's teacher, on demo data:
// .github/workflows/store-screenshots.yml runs it with STORE_SHOTS=1. Every other e2e run skips it.
// The chat pages stay out: their teacher switches are off by default.

const SCREENS: ReadonlyArray<readonly [string, Shot]> = [
  ['/teacher', 'staff-01-board'],
  ['/teacher/calendar', 'staff-02-calendar'],
  ['/teacher/availability', 'staff-03-availability'],
];

test.describe('staff store screenshots', () => {
  test.skip(process.env.STORE_SHOTS !== '1', 'store screenshots only: STORE_SHOTS=1');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one run: the phone is its own context');
  });

  test('the teacher screens on a phone', async ({ browser }) => {
    test.setTimeout(180_000);
    const family = await seedStoreFamily();
    const page = await storePage(browser, family.frozenAt, authFile('teacher'));
    for (const [path, name] of SCREENS) {
      await page.goto(path);
      await expect(page.getByRole('main')).toBeVisible();
      await shoot(page, name);
    }
    await page.goto('/teacher');
    await toDark(page);
    await expect(page.getByRole('main')).toBeVisible();
    await shoot(page, 'staff-04-board-dark');
  });
});
