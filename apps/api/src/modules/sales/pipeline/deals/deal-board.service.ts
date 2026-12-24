import { Injectable } from '@nestjs/common';
import {
  PIPELINE_COLUMN_CARDS,
  type DealBoard,
  type DealBoardQuery,
  type DealCardsPage,
  type DealCardsQuery,
  type PipelineRow,
} from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import { cursorOf, parseCursor } from '@/common/db/page';
import { conflict } from '@/common/http/errors';
import { ownerAsk } from '@/modules/sales/pipeline/board';
import { PipelinesRepo, pipelinesOf } from '@/modules/sales/pipeline/pipelines';
import { DealAccess } from './deal-access';
import { dealCardOf } from './deal.mapper';
import { DealPeople } from './deal-people';
import { DealRepo } from './deal.repo';

const ref = (p: PipelineRow) => ({ id: p.id, name: p.name });

/**
 * The deal board and a stage's list (docs/77-crm-pipeline-plan «Counts and paging»), with the
 * lead board's owner default, owner filter and owner choices.
 */
@Injectable()
export class DealBoardService {
  constructor(
    private readonly deals: DealRepo,
    private readonly pipelines: PipelinesRepo,
    private readonly people: DealPeople,
    private readonly access: DealAccess,
  ) {}

  async board(query: DealBoardQuery, user: AuthUser): Promise<DealBoard> {
    const viewer = await this.access.viewer(user);
    const usable = pipelinesOf(await this.pipelines.list(viewer.id)).filter((p) => p.usable);
    const chosen = usable.find((p) => p.id === query.pipeline) ?? usable[0];
    if (chosen === undefined) throw conflict('pipeline_missing');
    const shown = await this.people.shown();
    const ask = ownerAsk(query.owner, viewer, shown);
    const found = await this.deals.cards({
      ...{ viewer: viewer.id, pipeline: chosen.id, mode: ask.mode, owner: ask.owner },
      ...{ stage: null, after: null, limit: PIPELINE_COLUMN_CARDS, deal: null },
    });
    const names = await this.people.names(found);
    const stages = chosen.stages.map((s) => {
      const inStage = found.filter((r) => r.stage_id === s.id);
      const cards = inStage.map((r) => dealCardOf(r, names));
      return { id: s.id, name: s.name, count: inStage[0]?.stage_count ?? 0, cards };
    });
    return {
      ...{ source: 'custom', pipeline: ref(chosen), pipelines: usable.map(ref) },
      ...{ owner: ask.applied, owners_shown: shown, owners: await this.people.choices(viewer) },
      ...{ can_move: viewer.canMove, stages, server_now: new Date().toISOString() },
    };
  }

  async cards(query: DealCardsQuery, user: AuthUser): Promise<DealCardsPage> {
    const viewer = await this.access.viewer(user);
    const ask = ownerAsk(query.owner, viewer, await this.people.shown());
    const found = await this.deals.cards({
      ...{ viewer: viewer.id, pipeline: query.pipeline, mode: ask.mode, owner: ask.owner },
      ...{ stage: query.stage, limit: query.limit, deal: null },
      after: query.cursor ? parseCursor(query.cursor) : null,
    });
    const page = found.slice(0, query.limit);
    const names = await this.people.names(page);
    const last = page.at(-1);
    const more = found.length > query.limit && last !== undefined;
    return {
      ...{ stage: query.stage, count: found[0]?.stage_count ?? 0 },
      items: page.map((r) => dealCardOf(r, names)),
      next_cursor: more ? cursorOf({ at: last.last_at, id: last.deal_id }) : null,
      server_now: new Date().toISOString(),
    };
  }
}
