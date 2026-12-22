import type { useTagDraft } from './use-tag-draft';

export type TagDraft = ReturnType<typeof useTagDraft>;

/** What a write shows on its form: busy, and its last attempt's refusal. */
export interface WriteState {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  submittedAt: number;
}
