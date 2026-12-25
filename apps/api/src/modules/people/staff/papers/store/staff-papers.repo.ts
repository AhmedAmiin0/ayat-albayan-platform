import { STORAGE_PROVIDERS, storedPath, type PaperSeen, type StaffPaperAccept } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one, rows } from '@/common/db/errors';
import { ACCEPT_ERRORS, ADD_ERRORS } from './paper.errors';
import { staffPaperRowSchema, type StaffPaperRow } from './rows';
import type { AddedPaper, SentPaper, StaffPaperRef } from './store.types';

const PAPER = `id, kind_id, contract_id, title, path, mime, size, valid_until, accepted_at,
  removing_at, created_at, kind:staff_paper_kinds(id, key, name_ar, name_en, remind_days, keep_months),
  contract:staff_contracts(id, until_day)`;
const PAPERS_MAX = 200;
const paperRows = z.array(staffPaperRowSchema);
const paperRow = staffPaperRowSchema.nullable();

/** One file has one key in either store, whichever of the two spellings a client sends. */
const spellings = (path: string): string[] =>
  STORAGE_PROVIDERS.map((provider) => storedPath({ provider, key: path }));

/** staff_papers: every read and write names the member, so a foreign id finds nothing. */
@Injectable()
export class StaffPapersRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Neither the deleted nor the replaced ones, newest first. */
  async ofMember(memberId: string): Promise<StaffPaperRow[]> {
    return paperRows.parse(rows(await this.kept(memberId).is('replaced_by', null)));
  }

  /** Those a newer paper took the place of, newest first. */
  async replacedOf(memberId: string): Promise<StaffPaperRow[]> {
    return paperRows.parse(rows(await this.kept(memberId).not('replaced_by', 'is', null)));
  }

  async one({ memberId, id }: StaffPaperRef): Promise<StaffPaperRow | null> {
    const res = await this.db
      .from('staff_papers')
      .select(PAPER)
      .eq('id', id)
      .eq('member_id', memberId)
      .is('deleted_at', null)
      .maybeSingle();
    return paperRow.parse(maybe(res));
  }

  /** Whether any paper, of anybody and even a deleted one, was written for this file. */
  async holdsFile(path: string): Promise<boolean> {
    const res = await this.db
      .from('staff_papers')
      .select('id')
      .in('path', spellings(path))
      .limit(1);
    return rows(res).length > 0;
  }

  /** From the person themselves: it waits for the office. */
  async send(memberId: string, paper: SentPaper, actorId: string): Promise<string> {
    const { file, ...said } = paper;
    const row = { ...said, ...file, member_id: memberId, created_by: actorId };
    const res = await this.db.from('staff_papers').insert(row).select('id').single();
    return one(res, ADD_ERRORS).id;
  }

  /** From the office: accepted at once, and in the place of `replaces` in the same call. */
  async add(memberId: string, paper: AddedPaper, actorId: string): Promise<string> {
    const { file } = paper;
    const res = await this.db.rpc('staff_paper_add', {
      ...{ p_member: memberId, p_kind: paper.kind_id, p_contract: paper.contract_id ?? null },
      ...{ p_path: file.path, p_mime: file.mime, p_size: file.size },
      ...{ p_title: paper.title ?? null, p_day: paper.valid_until ?? null },
      ...{ p_replaces: paper.replaces ?? null, p_actor: actorId },
    });
    return one(res, ADD_ERRORS);
  }

  /** False when it no longer waits: somebody accepted or deleted it first. */
  async accept(ref: StaffPaperRef, body: StaffPaperAccept, actorId: string): Promise<boolean> {
    const res = await this.db.rpc('staff_paper_accept', {
      ...{ p_member: ref.memberId, p_paper: ref.id, p_replaces: body.replaces ?? null },
      ...{ p_actor: actorId, p_set_day: body.valid_until !== undefined },
      p_day: body.valid_until ?? null,
    });
    return maybe(res, ACCEPT_ERRORS);
  }

  /** From here nobody accepts it. False: it is gone, or accepted though seen as waiting. */
  async claim({ memberId, id }: StaffPaperRef, seen: PaperSeen): Promise<boolean> {
    const asked = { p_member: memberId, p_paper: id, p_waiting: seen === 'waiting' };
    return maybe(await this.db.rpc('staff_paper_claim', asked));
  }

  /**
   * The row stays and says that a paper was here, and the paper it had replaced has its place back.
   * The file must be gone before this.
   */
  async hide({ memberId, id }: StaffPaperRef): Promise<void> {
    done(await this.db.rpc('staff_paper_hide', { p_member: memberId, p_paper: id }));
  }

  private kept(memberId: string) {
    return this.db
      .from('staff_papers')
      .select(PAPER)
      .eq('member_id', memberId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(PAPERS_MAX);
  }
}
