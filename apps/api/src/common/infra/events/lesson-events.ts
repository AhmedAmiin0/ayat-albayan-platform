import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { PackageEvents } from './package-events';
import type { ScheduleChange, ScheduleChangeListener } from './schedule-change';

export type { LeaveLessonChange, ScheduleChange } from './schedule-change';
export { isLeaveLessonChange } from './leave-lesson-change';
export { PackageEvents } from './package-events';

/** A student was taken off lessons that go on for the others: the earliest of them, if any. */
export interface StudentLeft {
  firstLessonId: string | undefined;
  studentId: string;
}
type StudentLeftListener = (left: StudentLeft) => Promise<void>;

export type LessonsChangedListener = (lessonIds: readonly string[]) => Promise<void>;

/**
 * "These lessons' outcome or charge changed" (attendance, cancel, move, a submitted report).
 * The lesson writers call `changed` after their transaction commits; Phase 3's balance alerts
 * (R-SUB-02) subscribe with `onChanged` in onModuleInit, so neither side imports the other.
 * A failing listener is logged, never thrown: the change is already committed and the alerts
 * sweep job (idempotent, dedup keys) catches up.
 */
@Injectable()
export class LessonEvents {
  private readonly log = new Logger(LessonEvents.name);
  private readonly listeners: LessonsChangedListener[] = [];
  private readonly scheduleListeners: ScheduleChangeListener[] = [];
  private readonly leftListeners: StudentLeftListener[] = [];

  onChanged(listener: LessonsChangedListener): void {
    this.listeners.push(listener);
  }

  async changed(lessonIds: readonly string[]): Promise<void> {
    if (lessonIds.length === 0) return;
    for (const listener of this.listeners) {
      try {
        await listener(lessonIds);
      } catch (e) {
        this.log.error(`lessons-changed listener failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  /** The classroom subscribes here: who left a lesson leaves its room. */
  onStudentLeft(listener: StudentLeftListener): void {
    this.leftListeners.push(listener);
  }

  /** After the commit. Never throws: the change is stored, and a later join is refused anyway. */
  async studentLeft(left: StudentLeft): Promise<void> {
    for (const listener of this.leftListeners)
      await listener(left).catch((e: unknown) => {
        this.log.error(`student-left listener failed: ${e instanceof Error ? e.message : String(e)}`);
      });
  }

  /** The schedule-change notices (ScheduleNotices) subscribe here. */
  onScheduleChange(listener: ScheduleChangeListener): void {
    this.scheduleListeners.push(listener);
  }

  /** After the commit: a lesson moved or cancelled, a course paused or resumed. Never throws. */
  async scheduleChanged(change: ScheduleChange): Promise<void> {
    for (const listener of this.scheduleListeners) {
      try {
        await listener(change);
      } catch (e) {
        const why = e instanceof Error ? e.message : String(e);
        this.log.error(`schedule-change ${change.kind} listener failed: ${why}`);
      }
    }
  }
}

/** Global: the lesson events and the package-paid event (PackageEvents). */
@Global()
@Module({ providers: [LessonEvents, PackageEvents], exports: [LessonEvents, PackageEvents] })
export class LessonEventsModule {}
