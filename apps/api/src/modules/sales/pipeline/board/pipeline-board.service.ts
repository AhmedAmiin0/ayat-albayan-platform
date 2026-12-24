import { Injectable } from '@nestjs/common';
import { LEAD_STATUSES } from '@ab/catalog';
import {
  PIPELINE_COLUMN_CARDS,
  type PipelineBoard,
  type PipelineCardsPage,
  type PipelineCardsQuery,
  type PipelineOwner,
  type PipelinePerson,
} from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import { cursorOf, parseCursor } from '@/common/db/page';
import { CrmSectionGate } from '@/modules/messaging/numbers';
import { PipelineSource } from '@/modules/sales/pipeline/common';
import type { PipelineViewer } from './board.types';
import { cardOf } from './card.mapper';
import { CardContextLoader } from './card-context';
import { ownerAsk } from './owner-filter';
import { PipelineRepo } from './pipeline.repo';
import { pipelineViewer } from './pipeline-viewer';

/** The board and a stage's list (docs/77-crm-pipeline-plan «Counts and paging»). */
@Injectable()
export class PipelineBoardService {
  constructor(
    private readonly repo: PipelineRepo,
    private readonly context: CardContextLoader,
    private readonly gate: CrmSectionGate,
    private readonly source: PipelineSource,
  ) {}

  async board(owner: PipelineOwner | undefined, user: AuthUser): Promise<PipelineBoard> {
    const viewer = pipelineViewer(user);
    await this.source.assertIs('lead_status');
    const shown = await this.ownersShown();
    const ask = ownerAsk(owner, viewer, shown);
    const rows = await this.repo.cards({
      ...{ viewer: viewer.id, mode: ask.mode, owner: ask.owner, stage: null },
      ...{ after: null, limit: PIPELINE_COLUMN_CARDS, lead: null },
    });
    const ctx = await this.context.load(viewer, rows);
    const stages = LEAD_STATUSES.map((stage) => {
      const inStage = rows.filter((r) => r.status === stage);
      return {
        stage,
        count: inStage[0]?.stage_count ?? 0,
        cards: inStage.map((r) => cardOf(r, ctx)),
      };
    });
    return {
      source: 'lead_status',
      owner: ask.applied,
      owners_shown: shown,
      owners: await this.owners(viewer),
      can_move: viewer.canMove,
      stages,
      server_now: ctx.now.toISOString(),
    };
  }

  async cards(query: PipelineCardsQuery, user: AuthUser): Promise<PipelineCardsPage> {
    const viewer = pipelineViewer(user);
    await this.source.assertIs('lead_status');
    const ask = ownerAsk(query.owner, viewer, await this.ownersShown());
    const rows = await this.repo.cards({
      ...{ viewer: viewer.id, mode: ask.mode, owner: ask.owner, stage: query.stage },
      ...{ after: query.cursor ? parseCursor(query.cursor) : null, limit: query.limit, lead: null },
    });
    const page = rows.slice(0, query.limit);
    const ctx = await this.context.load(viewer, page);
    const last = page.at(-1);
    return {
      stage: query.stage,
      count: rows[0]?.stage_count ?? 0,
      items: page.map((r) => cardOf(r, ctx)),
      next_cursor:
        rows.length > query.limit && last ? cursorOf({ at: last.last_at, id: last.lead_id }) : null,
      server_now: ctx.now.toISOString(),
    };
  }

  /** Owners are shown while somebody can assign: the inbox or contacts section is on. */
  async ownersShown(): Promise<boolean> {
    const [inbox, contacts] = await Promise.all([this.gate.on('inbox'), this.gate.on('contacts')]);
    return inbox || contacts;
  }

  /** The owner choices, the viewer first. */
  async owners(viewer: PipelineViewer): Promise<PipelinePerson[]> {
    const staff = (await this.repo.staff()).map((p) => ({ id: p.id, name: p.full_name }));
    return [...staff.filter((p) => p.id === viewer.id), ...staff.filter((p) => p.id !== viewer.id)];
  }
}
