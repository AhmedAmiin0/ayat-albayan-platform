import type { MakeupCandidate } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import { MakeupCandidatesRepo } from './makeup-candidates.repo';

const DAY_MS = 86_400_000;
const LIMIT = 20;

/**
 * GET /booking/makeup-candidates (R-SCH-10): the lessons one student can still make up. Same rule
 * as makeupEligible and create_booking: a no_show or late-cancel excuse the package charged, not a
 * trial, not itself a makeup, within settings.makeup_window_days, with no active makeup yet. Newest
 * first, at most 20.
 */
@Injectable()
export class MakeupCandidates {
  constructor(
    private readonly repo: MakeupCandidatesRepo,
    private readonly settings: BookingSettings,
  ) {}

  async list(studentId: string): Promise<MakeupCandidate[]> {
    const { makeup_window_days: days } = await this.settings.read();
    const since = new Date(Date.now() - days * DAY_MS).toISOString();
    const data = await this.repo.missed(studentId, since, LIMIT * 2);
    const missed = data.filter((l) => l.rule?.package !== 'trial');
    const taken = await this.repo.taken(
      missed.map((l) => l.id),
      studentId,
    );
    return missed
      .filter((l) => !taken.has(l.id))
      .slice(0, LIMIT)
      .map((l) => ({
        lesson_id: l.id,
        starts_at: new Date(l.starts_at).toISOString(),
        status: l.status,
        duration_min: Math.round((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 60_000),
        teacher: l.teacher,
      }));
  }
}
