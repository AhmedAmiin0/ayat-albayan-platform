import { t } from '@ab/mobile-kit';
import type { ManageAsk, RowAction } from './ActionRows.types';

/** Edit, then archive (restore for an archived one); each spoken with the row's name. */
export function manageActions(a: ManageAsk): RowAction[] {
  const name = (text: string) => text.replace('{name}', a.name);
  const flip = a.archived
    ? { label: a.words.restore, spoken: name(a.words.restoreOne) }
    : { label: a.words.archive, spoken: name(a.words.archiveOne) };
  return [
    {
      key: 'edit',
      label: t.common.edit,
      spoken: name(a.words.editOne),
      variant: 'ghost',
      onPress: a.onEdit,
    },
    { key: 'archive', ...flip, variant: 'ghost', onPress: a.onArchive },
  ];
}
