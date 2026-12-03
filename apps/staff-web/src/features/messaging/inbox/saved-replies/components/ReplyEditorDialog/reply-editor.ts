import { t } from '@ab/web-kit';
import type { ReplyDraft } from '@/features/messaging/inbox/saved-replies/lib/reply-draft';

export const isBlankDraft = (draft: ReplyDraft): boolean =>
  !draft.title.trim() || !draft.body.trim();

/** A required field says so only after a save was tried with it blank. */
export const requiredError = (missing: boolean, value: string): string | undefined =>
  missing && !value.trim() ? t.common.required : undefined;

export const editorTitle = (editing: boolean): string =>
  editing ? t.savedReplies.editTitle : t.savedReplies.addTitle;
