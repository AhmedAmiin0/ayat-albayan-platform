import { ar, expect, test } from '../../support/core/fixtures';
import { library } from '../../support/teaching/books';
import { seedTypedBooks, TUHFA, typedReader } from '../../support/teaching/typed-books';

// docs/74 Phase 2: each typed book is seeded switched off, and the admin reads it in the lesson
// library before turning it on (no LiveKit needed).

test.describe('typed books in the library', () => {
  test('the admin reads the switched-off Tuhfat al-Atfal to its source line', async ({
    asRole,
  }) => {
    await seedTypedBooks();
    const admin = await asRole('admin');
    await admin.goto('/admin/lesson-books');
    const row = library(admin).row(TUHFA.title);
    await expect(row.getByText(ar.bookLibrary.typed.badge)).toBeVisible();
    await expect(library(admin).toggle(TUHFA.title)).not.toBeChecked();
    const reader = typedReader(admin, TUHFA.title);
    await reader.read.click();
    await expect(reader.dialog.getByTestId('typed-verse')).toHaveCount(61);
    await expect(reader.dialog.getByTestId('typed-source')).toContainText('https://');
  });
});
