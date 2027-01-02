import type { StaffMe, StaffPaper, StaffPapers } from '@ab/shared';
import { aPaper, aPaperKind } from '@ab/shared/testing';

/** The signed-in person's own staff page, their papers and the kinds they may send. */

export const IDENTITY = aPaperKind('identity').build();
export const RESIDENCE = aPaperKind('residence').build();
export const PAPER_ID = 'f2000000-0000-4000-8000-000000000001';

export const staffMe = (papers: StaffMe['papers']): StaffMe => ({
  id: 'f1000000-0000-4000-8000-000000000001',
  name: 'سلمى حسن',
  avatar_url: null,
  role: null,
  job_title: 'منسقة',
  department: null,
  leads: [],
  papers,
});

const kindOf = (
  { id, key, name_ar, name_en }: StaffPapers['kinds'][number] | typeof IDENTITY,
  missing: boolean,
): StaffPapers['kinds'][number] => ({ id, key, name_ar, name_en, missing });

/** `missing`: the ids of the kinds that are required and not there yet. */
export const myPapers = (papers: StaffPaper[], missing: string[] = []): StaffPapers => ({
  papers,
  kinds: [IDENTITY, RESIDENCE].map((kind) => kindOf(kind, missing.includes(kind.id))),
});

export const identityPaper = (): StaffPaper => aPaper().named(PAPER_ID).own().build();
