import type { RouteBody, RouteResult } from '@ab/core';
import type {
  PaperMime,
  PaperSeen,
  StaffPaper,
  StaffPaperAccept,
  StaffPaperCreate,
  staffPaperKindRoutes,
  StaffPaperOpen,
  staffPaperRoutes,
  StaffPaperUpload,
} from '@ab/shared';
import type { SignedUploadSpec } from '../../../core/http';
import type { StaleWrite } from '../../../core/query';

type Papers = typeof staffPaperRoutes;
type Kinds = typeof staffPaperKindRoutes;

/** One person's papers, whoever asks: the office (staff.papers) or the person. */
export interface PaperCalls {
  uploadUrl: (body: StaffPaperUpload) => Promise<RouteResult<Papers['uploadUrl']>>;
  /** Sent by the person, the server drops `replaces` and `contract_id`. */
  add: (body: StaffPaperCreate) => Promise<StaffPaper>;
  open: (paperId: string) => Promise<StaffPaperOpen>;
}

/** Only the office accepts or removes a paper. */
export interface StaffPaperCalls extends PaperCalls {
  accept: (paperId: string, body: StaffPaperAccept) => Promise<StaffPaper>;
  remove: (paperId: string, seen: PaperSeen) => Promise<void>;
}

/** What a person fills in, and the file they picked. */
export interface PaperDraft extends Omit<StaffPaperCreate, 'path'> {
  file: SignedUploadSpec['file'];
  mime: PaperMime;
  size: number;
}

export interface PaperMutations {
  /** Signs a slot, uploads the file, then registers the paper. */
  add: StaleWrite<PaperDraft, StaffPaper>;
  /** Asked again for each look: the address lives 60 seconds and every opening is logged. */
  open: StaleWrite<string, StaffPaperOpen>;
}

export interface StaffPaperMutations {
  accept: StaleWrite<{ paperId: string; body: StaffPaperAccept }, StaffPaper>;
  /** Takes the paper as the page shows it: accepted meanwhile, a waiting one stays (409). */
  remove: StaleWrite<Pick<StaffPaper, 'id' | 'state'>, void>;
}

export interface StaffPaperKindMutations {
  add: StaleWrite<RouteBody<Kinds['create']>, RouteResult<Kinds['create']>>;
  edit: StaleWrite<{ id: string; patch: RouteBody<Kinds['patch']> }, RouteResult<Kinds['patch']>>;
}
