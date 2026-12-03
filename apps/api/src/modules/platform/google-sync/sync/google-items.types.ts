import type { GooglePlannedRequest, GoogleSkipReason, GoogleSyncKind, GoogleSyncState } from '@ab/catalog';

/** A claimed outbox row (google_sync_items). */
export interface SyncItem {
  id: string;
  kind: GoogleSyncKind;
  subject_id: string;
  lesson_id: string | null;
  report_id: string | null;
  student_id: string | null;
  google_id: string | null;
  google_parent_id: string | null;
  content_hash: string | null;
  state: GoogleSyncState;
  attempts: number;
  claim_token: string | null;
}

export interface SkippedResult {
  state: 'skipped';
  reason: GoogleSkipReason;
  planned?: GooglePlannedRequest | null;
  googleId?: string | null;
  parentId?: string | null;
}

/** How one item ends this pass. `retry` keeps it pending until `at`. */
export type ItemResult =
  | { state: 'synced'; googleId: string | null; parentId: string | null; hash: string | null }
  | { state: 'gone'; error: string }
  | SkippedResult
  | { state: 'failed'; error: string; attempts: number }
  | { state: 'retry'; error: string; attempts: number; at: Date };

export interface ClaimPatch {
  claimed_at: string | null;
  claim_token?: null;
}

export type ItemClaim = Pick<SyncItem, 'id' | 'claim_token'>;

export type SiblingItem = Pick<SyncItem, 'state' | 'google_id' | 'google_parent_id'> & {
  skip_reason: string | null;
};

export interface ItemCounts {
  counts: Record<GoogleSyncState, number>;
  skips: Partial<Record<GoogleSkipReason, number>>;
}
