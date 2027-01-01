// A stand-in for the lock (age) that a test can open again: a marker, then the letters shifted by
// thirteen, so plain text on the disk shows as plain text.
const MARK = 'locked:';

export const LOCK = `printf '${MARK}'; tr 'A-Za-z' 'N-ZA-Mn-za-m'`;

const shift = (letter: string): string => {
  const base = letter <= 'Z' ? 65 : 97;
  return String.fromCodePoint((((letter.codePointAt(0) ?? base) - base + 13) % 26) + base);
};

/** What went into the lock, or undefined when the content never went through it. */
export const opened = (content = ''): string | undefined =>
  content.startsWith(MARK) ? content.slice(MARK.length).replace(/[A-Za-z]/g, shift) : undefined;
