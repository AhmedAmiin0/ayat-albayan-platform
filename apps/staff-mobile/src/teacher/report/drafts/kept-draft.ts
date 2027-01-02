import type { DraftSave } from '@ab/client-core';

/** A save that failed loses nothing here: the phone keeps the text and sends it later. */
export const keptDraft = ({ changed }: DraftSave) => ({ changed, failed: false });
