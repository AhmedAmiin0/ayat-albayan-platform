/** Rows the API returns (up to 200) are paged here, so the tab stays one screen. */
export const STUDENT_PAGE_SIZE = 20;

/** The page actually shown (a shorter list clamps it) and that page's rows. */
export function pageOf<T>(rows: readonly T[], page: number) {
  const last = Math.max(1, Math.ceil(rows.length / STUDENT_PAGE_SIZE));
  const shown = Math.min(Math.max(1, page), last);
  const start = (shown - 1) * STUDENT_PAGE_SIZE;
  return { shown, rows: rows.slice(start, start + STUDENT_PAGE_SIZE) };
}
