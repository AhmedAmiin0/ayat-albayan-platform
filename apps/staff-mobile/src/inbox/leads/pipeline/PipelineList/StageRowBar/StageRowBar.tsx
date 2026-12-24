import { View } from 'react-native';
import { FilterPills, space, t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import type { StageRowBarProps } from './StageRowBar.types';

/**
 * One row: the stage chips (scrolling, counted, the picked one kept in view) and the owner button
 * (the pipeline button on custom pipelines) at the end, at most 45 % wide so a long name ends in
 * an ellipsis (CrmFilters' shape).
 */
export function StageRowBar<V extends string>(p: StageRowBarProps<V>) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
      <View style={{ flex: 1 }}>
        <FilterPills
          items={p.pills}
          value={p.stage}
          onChange={p.onStage}
          accessibilityLabel={t.crm.pipeline.title}
          follow
        />
      </View>
      {p.ownerLabel === null ? null : (
        <View style={{ maxWidth: '45%' }}>
          <PillButton label={p.ownerLabel} onPress={p.onOwner} />
        </View>
      )}
    </View>
  );
}
