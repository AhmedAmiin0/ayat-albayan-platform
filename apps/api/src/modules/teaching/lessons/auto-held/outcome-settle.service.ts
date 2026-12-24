import {
  AUTO_HELD_MAX_AGE_MS,
  countsOnPackage,
  decideLessonOutcome,
  decideSeatOutcome,
  type OutcomeClock,
  type OutcomeDecision,
} from '@ab/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import type { OpenEndedLesson } from './auto-held.plan';
import { AutoHeldRepo } from './auto-held.repo';
import { type AutoLesson, writeAuto, type AutoTo } from './auto-outcome';
import { heldSeats, type HeldSeats, seatIdsOf, seenIn } from './seat';

/** Lessons per verdict this pass; lost = changed meanwhile (the compare-and-set lost). */
export interface SettleSummary {
  held: number;
  absent: number;
  /** Still needs confirmation with no platform reminder: counted, listed for the assistant. */
  unresolved: number;
  waiting: number;
  skipped: number;
  lost: number;
}

interface SettleInput {
  now: Date;
  graceMs: number;
}

type Tally = Exclude<keyof SettleSummary, 'lost'>;
interface Rule {
  to: AutoTo | null;
  tally: Tally;
}
/** Each verdict's write (null = none) and the summary field it adds to. */
const ON_DECISION: Record<OutcomeDecision, Rule> = {
  completed: { to: 'completed', tally: 'held' },
  no_show: { to: 'no_show', tally: 'absent' },
  unresolved: { to: null, tally: 'unresolved' },
  wait: { to: null, tally: 'waiting' },
  skip: { to: null, tally: 'skipped' },
};
const EMPTY: SettleSummary = { held: 0, absent: 0, unresolved: 0, waiting: 0, skipped: 0, lost: 0 };

const editedAt = (l: OpenEndedLesson): number =>
  l.time_edited_at ? Date.parse(l.time_edited_at) : Number.NEGATIVE_INFINITY;

/** Reminded about THIS time: the latest family reminder was made after the last time edit. */
const remindedFor = (l: OpenEndedLesson, sent: ReadonlyMap<string, number>): boolean =>
  (sent.get(l.id) ?? Number.NEGATIVE_INFINITY) > editedAt(l);

interface Seen {
  reminded: ReadonlyMap<string, number>;
  heldSeats: HeldSeats;
}

const verdictOf = (lesson: OpenEndedLesson, seen: Seen, clock: OutcomeClock): OutcomeDecision =>
  countsOnPackage(lesson.rule)
    ? decideLessonOutcome({ ...lesson, reminded: remindedFor(lesson, seen.reminded) }, clock)
    : decideSeatOutcome({ ...lesson, held: seen.heldSeats.has(lesson.id) }, clock);

const latest = (a: Date, b: Date): Date => (a.getTime() >= b.getTime() ? a : b);

/**
 * Confirmed becomes completed, reminded without a yes becomes no_show; compare-and-set. A lesson of
 * a group course is settled by its room alone (decideSeatOutcome).
 */
@Injectable()
export class OutcomeSettleService {
  private readonly log = new Logger(OutcomeSettleService.name);

  constructor(
    private readonly repo: AutoHeldRepo,
    private readonly store: LessonStore,
  ) {}

  async runOnce({ now, graceMs }: SettleInput): Promise<SettleSummary> {
    const since = await this.repo.outcomesSince();
    const from = latest(since, new Date(now.getTime() - AUTO_HELD_MAX_AGE_MS));
    const open = await this.repo.openEnded({ from, until: new Date(now.getTime() - graceMs) });
    const reminded = await this.repo.reminded(open.map((l) => l.id));
    const seen = {
      reminded,
      heldSeats: heldSeats(open, await this.repo.seatVisits(seatIdsOf(open))),
    };
    const summary = { ...EMPTY };
    for (const lesson of open) {
      const verdict = verdictOf(lesson, seen, { now, graceMs, since });
      const due = { ...lesson, seen: seenIn(lesson, seen.heldSeats) };
      await this.apply(due, ON_DECISION[verdict], summary);
    }
    return summary;
  }

  private async apply(lesson: AutoLesson, rule: Rule, summary: SettleSummary): Promise<void> {
    const w = { store: this.store, log: this.log };
    const written = rule.to === null || (await writeAuto(w, lesson, rule.to));
    summary[written ? rule.tally : 'lost'] += 1;
  }
}
