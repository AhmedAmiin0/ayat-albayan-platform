import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { ar } from '../core/fixtures';
import { withSql } from '../core/schedule';

// The typed books of docs/74 Phase 2: the seeded books (migration 20261229000210) and the room's
// typed page, so a renamed hook changes here only.

/** Tuhfat al-Atfal as 20261229000210 seeds it: switched off, open to all teachers once on. */
export const TUHFA = { id: 'a7b10000-0000-4000-8000-000000000001', title: 'تحفة الأطفال' };

const MIGRATIONS = join(import.meta.dirname, '../../../packages/db/supabase/migrations');

/** The seed migration's own text: the books come back exactly as it writes them. */
export const TYPED_SEED = readFileSync(
  join(MIGRATIONS, '20261229000210_seed_typed_books.sql'),
  'utf8',
);

/**
 * resetDb empties every public table, the migration's seed included, so a spec that needs the
 * typed books runs the seed again (idempotent: on conflict do nothing).
 */
export async function seedTypedBooks(): Promise<void> {
  await withSql((sql) => sql.begin((tx) => tx.unsafe(TYPED_SEED)));
}

/** The typed page in the room: its verses, one word by `n:h:w`, and the letter choice. */
export function typedRoom(page: Page) {
  const word = (at: string): Locator => page.locator(`[data-testid="typed-word"][data-at="${at}"]`);
  return {
    page: page.getByTestId('typed-page'),
    verses: page.getByTestId('typed-verse'),
    word,
    letters: page.getByTestId('typed-letters-switch'),
    letter: (n: number): Locator => page.getByTestId('typed-letter').nth(n),
    source: page.getByTestId('typed-source'),
  };
}

/** The library's read action of a typed book and the dialog it opens. */
export function typedReader(page: Page, title: string) {
  const T = ar.bookLibrary.typed;
  return {
    read: page.getByRole('button', { name: T.read.replace('{title}', title) }),
    dialog: page.getByRole('dialog', { name: T.readTitle.replace('{title}', title) }),
  };
}
