import { Injectable } from '@nestjs/common';
import type { PipelinePerson } from '@ab/shared';
import { FollowUpTiming } from '@/modules/messaging/follow-ups';
import { SalesOwnershipRule } from '@/modules/sales/sales';
import type { TrialLesson } from '@/modules/sales/pipeline/trial';
import type { CardContext, PipelineCardRow, PipelineTrialRow, PipelineViewer } from './board.types';
import { PipelineRepo } from './pipeline.repo';

function byLead(trials: readonly PipelineTrialRow[]): Map<string, TrialLesson[]> {
  const map = new Map<string, TrialLesson[]>();
  for (const t of trials) map.set(t.lead_id, [...(map.get(t.lead_id) ?? []), t]);
  return map;
}

/** Reads once per request what every card is built with: trials, timing, ownership and names. */
@Injectable()
export class CardContextLoader {
  constructor(
    private readonly repo: PipelineRepo,
    private readonly timing: FollowUpTiming,
    private readonly ownership: SalesOwnershipRule,
  ) {}

  async load(viewer: PipelineViewer, cards: readonly PipelineCardRow[]): Promise<CardContext> {
    const leads = cards.filter((c) => c.status !== 'converted').map((c) => c.lead_id);
    const owners = cards.flatMap((c) => (c.owner_id === null ? [] : [c.owner_id]));
    const [trials, timing, enforced, names] = await Promise.all([
      this.repo.trials(viewer.id, leads),
      this.timing.read(),
      viewer.base === 'sales' ? this.ownership.enforced() : Promise.resolve(false),
      this.repo.names(owners),
    ]);
    return {
      viewer,
      now: new Date(),
      trials: byLead(trials),
      timing,
      enforced,
      names: new Map(
        names.map((p): [string, PipelinePerson] => [p.id, { id: p.id, name: p.full_name }]),
      ),
    };
  }
}
