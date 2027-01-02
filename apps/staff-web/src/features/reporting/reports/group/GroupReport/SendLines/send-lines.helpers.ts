/** The status line stays on the page while it is empty: a reader says only what changes in it. */
export const noticeClass = (notice: string): string =>
  notice ? 'rounded-md bg-ok-soft px-3 py-2.5 text-sm text-ink' : 'sr-only';
