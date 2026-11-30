export const titleOf = (title: string | undefined, student: string): string =>
  [title, student].filter(Boolean).join(' · ');
