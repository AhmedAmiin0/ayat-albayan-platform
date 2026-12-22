import { pipelineOwnerSchema, type PipelineOwner, type PipelinePerson } from '@ab/shared';
import { t } from '@ab/web-kit';

const O = t.crm.pipeline.owner;

/** all, mine, no owner, then every person by name (the viewer first). */
export const ownerOptions = (owners: readonly PipelinePerson[]) => [
  { value: 'all', label: O.all },
  { value: 'mine', label: O.mine },
  { value: 'none', label: O.none },
  ...owners.map((p) => ({ value: p.id, label: p.name })),
];

/** The select's value back as a filter; anything unknown is all. */
export const ownerOf = (value: string): PipelineOwner =>
  pipelineOwnerSchema.catch('all').parse(value);
