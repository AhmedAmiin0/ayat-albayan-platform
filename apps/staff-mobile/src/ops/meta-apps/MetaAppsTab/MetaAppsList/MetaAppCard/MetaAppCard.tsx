import { View } from 'react-native';
import { ListRow, space, StatusChip } from '@ab/mobile-kit';
import { appChips, appSubtitle } from '@/ops/meta-apps/meta-apps-words';
import { MetaAppActions } from './MetaAppActions';
import type { MetaAppCardProps } from './MetaAppCard.types';

/** One saved app: name, ids, state, linked count and secret chips; actions for managers. */
export function MetaAppCard({ app, canManage, onEdit }: MetaAppCardProps) {
  const chips = appChips(app);
  return (
    <View>
      <ListRow
        title={app.label}
        subtitle={appSubtitle(app)}
        tags={
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[1] }}>
            {chips.map((chip) => (
              <StatusChip key={chip.label} {...chip} size="sm" />
            ))}
          </View>
        }
      />
      {canManage ? <MetaAppActions app={app} onEdit={onEdit} /> : null}
    </View>
  );
}
