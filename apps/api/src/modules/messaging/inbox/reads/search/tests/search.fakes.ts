// Test fixtures for the two searches (test-only, excluded from the build by *.fakes.ts).

/** Someone else's number, as a person types it into a message. */
export const TYPED = '055 999 9999';
/** Its digits as a teacher could ask for them: whole, a part, on another keyboard. */
export const DIGITS = [TYPED, '055', '9999', '٠٥٥ ٩٩٩ ٩٩٩٩'];

/** The number starts 35 characters after the word: a snippet of 40 cuts it after five digits. */
export const AT_THE_EDGE = `الواجب${' كتاب'.repeat(7)}0559999999`;

/** An old file's body is only its storage link, whose folder is a long number. */
export const OLD_FILE = {
  body: 'https://crm.test/storage/v1/object/public/chat-media/1759392000000/b.pdf',
  direction: 'inbound' as const,
  media_mime: 'application/pdf',
};
