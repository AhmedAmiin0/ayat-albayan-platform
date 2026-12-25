import type { LeavesWithLessons } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { LeavesRepo } from './leaves.repo';

const iso = (instant: string): string => new Date(instant).toISOString();

/** GET /lessons/in-leave: every leave that still needs an answer, by its next lesson. */
@Injectable()
export class StandInLeaves {
  constructor(private readonly repo: LeavesRepo) {}

  async list(now = new Date()): Promise<LeavesWithLessons> {
    const open = await this.repo.open();
    const teachers = await this.repo.teachers([...new Set(open.map((leave) => leave.teacher_id))]);
    const leaves = open.map((leave) => ({
      time_off_id: leave.time_off_id,
      teacher: { id: leave.teacher_id, ...(teachers.get(leave.teacher_id) ?? { name: '' }) },
      starts_at: iso(leave.starts_at),
      ends_at: iso(leave.ends_at),
      left: leave.lesson_ids.length,
      next: iso(leave.next_at),
    }));
    const left = leaves.reduce((sum, leave) => sum + leave.left, 0);
    return { server_now: now.toISOString(), left, leaves };
  }
}
