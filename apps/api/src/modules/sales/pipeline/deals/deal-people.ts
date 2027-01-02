import { Injectable } from '@nestjs/common';
import type { PipelinePerson } from '@ab/shared';
import {
  PipelineBoardService,
  PipelineRepo,
  type PipelineViewer,
} from '@/modules/sales/pipeline/board';
import { nameMap, ownersOf } from './deal.mapper';

/** The people of the deal reads, as the lead board has them: owners shown, choices and names. */
@Injectable()
export class DealPeople {
  constructor(
    private readonly board: PipelineBoardService,
    private readonly repo: PipelineRepo,
  ) {}

  shown(): Promise<boolean> {
    return this.board.ownersShown();
  }

  choices(viewer: PipelineViewer): Promise<PipelinePerson[]> {
    return this.board.owners(viewer);
  }

  /** The names of the rows' owners (an owner may be disabled since). */
  async names(
    found: readonly { owner_id: string | null }[],
  ): Promise<ReadonlyMap<string, PipelinePerson>> {
    return nameMap(await this.repo.names(ownersOf(found)));
  }
}
