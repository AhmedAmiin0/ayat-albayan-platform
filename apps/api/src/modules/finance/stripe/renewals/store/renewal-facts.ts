import { Injectable } from '@nestjs/common';
import { PackagesService } from '@/modules/finance/subscriptions';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { factsOf, messagesSince, paymentsSince } from './facts-of';
import { FamilyReadsRepo } from './family-reads.repo';
import { RenewalReadsRepo } from './renewal-reads.repo';
import type {
  FactsRow,
  FactsWithMessages,
  FactSources,
  KnownPackage,
  RenewalStudent,
} from './store.types';

const unique = (ids: readonly string[]): string[] => [...new Set(ids)];

/** What is known about finished packages, read in batches. */
@Injectable()
export class RenewalFactsService {
  constructor(
    private readonly reads: RenewalReadsRepo,
    private readonly families: FamilyReadsRepo,
    private readonly packages: PackagesService,
  ) {}

  /** By the id of the finished package; one that cannot be read is left out. */
  async of(rows: readonly FactsRow[], now = new Date()): Promise<Map<string, RenewalFacts>> {
    const read = await this.withMessages(rows, now);
    return new Map([...read].map(([id, { facts }]) => [id, facts]));
  }

  /** The facts, and the family's messages they were read from. */
  async withMessages(
    rows: readonly FactsRow[],
    now: Date,
  ): Promise<Map<string, FactsWithMessages>> {
    const known = rows.length === 0 ? [] : await this.known(rows);
    if (known.length === 0) return new Map();
    const sources = await this.sources(known, now);
    return new Map(known.map((k) => [k.finished.id, factsOf(k, sources)]));
  }

  private async known(rows: readonly FactsRow[]): Promise<KnownPackage[]> {
    const students = await this.reads.students(rows.map((r) => r.subscription_id));
    const ids = unique([...students.values()].map((s) => s.id)).map((id) => ({ id }));
    const balances = await this.packages.studentBalances(ids);
    const byStudent = new Map(balances.map(([{ id }, { packages }]) => [id, packages]));
    return rows.flatMap((row) => {
      const student = students.get(row.subscription_id);
      return student ? knownPackage(row, student, byStudent.get(student.id) ?? []) : [];
    });
  }

  /**
   * Asked after the packages were read: «pay now» may make the link's own package at any moment,
   * and read the other way round it would look like a later one that somebody sold.
   */
  private async sources(known: readonly KnownPackage[], now: Date): Promise<FactSources> {
    const studentIds = unique(known.map((k) => k.student.id));
    const guardianIds = unique(known.map((k) => k.student.guardian.id));
    const phones = await this.families.phones(guardianIds);
    const main = known.map((k) => k.student.guardian.phone_e164);
    const numbers = unique([...main, ...[...phones.values()].flat()]);
    const [ownIds, paused, openLessons, children, stopped, messages, paymentTimes] =
      await Promise.all([
        this.reads.ownPackages(known.map((k) => k.finished.id)),
        this.reads.pausedStudents(studentIds),
        this.reads.openLessonStudents(studentIds, now),
        this.families.children(guardianIds),
        this.families.stoppedPhones(numbers),
        this.families.messages(numbers, messagesSince(known)),
        this.families.paymentTimes(guardianIds, paymentsSince(known)),
      ]);
    return { ownIds, phones, paused, openLessons, children, stopped, messages, paymentTimes };
  }
}

function knownPackage(
  row: FactsRow,
  student: RenewalStudent,
  packages: KnownPackage['packages'],
): KnownPackage[] {
  const finished = packages.find((p) => p.id === row.subscription_id);
  if (!finished) return [];
  return [
    { row, student, finished, packages, endedAt: finished.balance.ended_at ?? row.changed_at },
  ];
}
