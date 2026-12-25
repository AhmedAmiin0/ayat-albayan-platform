import {
  hasLeft,
  isPastKeep,
  isSentByPeople,
  storageKeyOf,
  type AcademyClock,
  type StaffPaper,
  type StaffPapers,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { BUCKETS } from '@/common/storage/storage.paths';
import { DriveBackupCopies } from '@/modules/platform/drive-backup';
import {
  foundPaper,
  StaffPapersRepo,
  type StaffPaperRef,
  type StaffPaperRow,
} from '@/modules/people/staff/papers/store';
import { StaffClock, StaffKindsRepo, type StaffPersonRow } from '@/modules/people/staff/records';
import { askedKinds, officePaper, shownPaper } from './staff-paper.mapper';

/** A person's papers as the office reads them and as they read their own (docs/81-hr.md §6). */
@Injectable()
export class StaffPapersView {
  constructor(
    private readonly papers: StaffPapersRepo,
    private readonly kinds: StaffKindsRepo,
    private readonly clock: StaffClock,
    private readonly copies: DriveBackupCopies,
  ) {}

  /**
   * With `backed_up`: deleting a paper leaves the copy that stands on Google Drive. The replaced
   * papers are shown only once their keep time is over, so that they can be deleted too.
   */
  async office(person: StaffPersonRow): Promise<StaffPapers> {
    const { papers, kinds, clock } = await this.held(person);
    const past = await this.replacedPast(person, clock);
    const isCopied = await this.copied([...papers, ...past]);
    const shown = (row: StaffPaperRow) => officePaper(row, { person, clock, isCopied });
    const replaced = past.length === 0 ? {} : { replaced: past.map(shown) };
    return { papers: papers.map(shown), kinds, ...replaced };
  }

  async officeOne(ref: StaffPaperRef): Promise<StaffPaper> {
    const [row, clock] = await Promise.all([this.found(ref), this.clock.read()]);
    const isCopied = await this.copied([row]);
    return { ...shownPaper(row, clock), backed_up: isCopied(row) };
  }

  /** Nothing about copies, and without the kind only the office adds. */
  async own(person: StaffPersonRow): Promise<StaffPapers> {
    const { papers, kinds, clock } = await this.held(person);
    return {
      papers: papers.map((row) => shownPaper(row, clock)),
      kinds: kinds.filter(isSentByPeople),
    };
  }

  async ownOne(ref: StaffPaperRef): Promise<StaffPaper> {
    const [row, clock] = await Promise.all([this.found(ref), this.clock.read()]);
    return shownPaper(row, clock);
  }

  private async found(ref: StaffPaperRef): Promise<StaffPaperRow> {
    return foundPaper(await this.papers.one(ref));
  }

  private async held(person: StaffPersonRow) {
    const [papers, kinds, clock] = await Promise.all([
      this.papers.ofMember(person.id),
      this.kinds.all(),
      this.clock.read(),
    ]);
    return { papers, clock, kinds: askedKinds({ person, papers, kinds }, clock) };
  }

  private async replacedPast(
    person: StaffPersonRow,
    clock: AcademyClock,
  ): Promise<StaffPaperRow[]> {
    if (!hasLeft(person, clock)) return [];
    const replaced = await this.papers.replacedOf(person.id);
    return replaced.filter((row) => isPastKeep(row.kind, person, clock));
  }

  /** One question for all of them. */
  private async copied(rows: readonly StaffPaperRow[]): Promise<(row: StaffPaperRow) => boolean> {
    const files = rows.map((row) => ({ key: storageKeyOf(row.path), added_at: row.created_at }));
    const copied = await this.copies.among({ bucket: BUCKETS.staffPapers, files });
    return (row) => copied.has(storageKeyOf(row.path));
  }
}
