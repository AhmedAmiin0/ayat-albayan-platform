import { LOCALE_STORAGE_KEY } from '@ab/core';

/** An init script that opens the page in English (the staff app reads the saved locale first). */
export const inEnglish = `localStorage.setItem(${JSON.stringify(LOCALE_STORAGE_KEY)}, 'en')`;
