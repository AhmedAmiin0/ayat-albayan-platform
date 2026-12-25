import { conditionKindSchema, type ConditionKind, type ConditionTest } from '@ab/shared';

const FRESH: { [K in ConditionKind]: () => Extract<ConditionTest, { kind: K }> } = {
  has_tag: () => ({ kind: 'has_tag', tag_id: '' }),
  field_equals: () => ({ kind: 'field_equals', field_id: '', value: '' }),
  stage_is: () => ({ kind: 'stage_is', stage: 'new' }),
  new_client: () => ({ kind: 'new_client' }),
  answered: () => ({ kind: 'answered' }),
};

/** A fresh test of the picked kind; an unknown word asks whether the person answered. */
export const testOfKind = (kind: string): ConditionTest =>
  FRESH[conditionKindSchema.catch('answered').parse(kind)]();
