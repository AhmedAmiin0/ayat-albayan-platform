import { actionColumns } from './action-columns';
import { col } from './col';
import { nameColumns } from './name-columns';
import { stateColumns } from './state-columns';
import type { TemplateColumnsInput } from './template-columns.types';

/** R-MSG-01: the whole registry is loaded, so it sorts and filters locally. */
export const templateColumns = (input: TemplateColumnsInput) =>
  col.columns([...nameColumns(input), ...stateColumns(input), ...actionColumns(input)]);
