import { t, type FilterPill } from '@ab/mobile-kit';
import type { PipelineOwner, PipelinePerson } from '@ab/shared';

/** All, mine, no owner, then each person of the owner choices (the viewer first). */
export const ownerItems = (people: readonly PipelinePerson[]): FilterPill<PipelineOwner>[] => [
  { value: 'all', label: t.crm.pipeline.owner.all },
  { value: 'mine', label: t.crm.pipeline.owner.mine },
  { value: 'none', label: t.crm.pipeline.owner.none },
  ...people.map((person) => ({ value: person.id, label: person.name })),
];
