import { Inject, Injectable } from '@nestjs/common';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import { WORK_KINDS } from '@/common/jobs/work/work.tokens';

/** The takers the feature modules register on module init, as they do their event listeners. */
@Injectable()
export class WorkTakers {
  private readonly takers = new Map<string, WorkTaker>();

  constructor(@Inject(WORK_KINDS) private readonly byImportance: readonly string[]) {}

  knows(kind: string): boolean {
    return this.byImportance.includes(kind);
  }

  register(taker: WorkTaker): void {
    const { kind } = taker.spec;
    if (!this.knows(kind)) throw new Error(`work kind ${kind} has no place in KINDS_BY_IMPORTANCE`);
    if (this.takers.has(kind)) throw new Error(`work kind ${kind} has two takers`);
    this.takers.set(kind, taker);
  }

  /** Every kind that is not switched off, the most important first. */
  open(off: readonly string[]): WorkTaker[] {
    return this.byImportance
      .filter((kind) => !off.includes(kind))
      .flatMap((kind) => this.takers.get(kind) ?? []);
  }
}
