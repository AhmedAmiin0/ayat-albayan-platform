import { jobBeatsSchema, type JobBeat } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { parseJson } from '@/common/infra/cache/cache-store';
import { BEATS_KEY, sourceOf } from './beat-share';
import type { BeatShareDeps, BeatSource } from './beat-share.types';

/** Every job's heartbeat as this process can see it; null = not visible here (or unreadable). */
@Injectable()
export class BeatReader {
  private readonly sources: Record<BeatSource, () => Promise<JobBeat[] | null>> = {
    local: () => Promise.resolve(this.deps.book.list()),
    shared: () => this.shared(),
    none: () => Promise.resolve(null),
  };

  constructor(private readonly deps: BeatShareDeps) {}

  read(): Promise<JobBeat[] | null> {
    return this.sources[sourceOf(this.deps)]();
  }

  private async shared(): Promise<JobBeat[] | null> {
    const raw = await this.deps.guard.run(() => this.deps.store.get(BEATS_KEY), null);
    const parsed = jobBeatsSchema.safeParse(raw === null ? null : parseJson(raw)?.value);
    return parsed.success ? parsed.data : null;
  }
}
