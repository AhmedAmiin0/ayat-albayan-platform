import { View } from 'react-native';
import { FilterPills, FormLabel, space } from '@ab/mobile-kit';
import type { PillGroupsProps } from './PillGroups.types';

/** Each group's label over its wrapping pills (a filter sheet, the import's choices). */
export function PillGroups({ groups }: PillGroupsProps) {
  return (
    <>
      {groups.map((g) => (
        <View key={g.key} style={{ gap: space[1] }}>
          <FormLabel>{g.label}</FormLabel>
          <FilterPills
            items={g.items}
            value={g.value}
            onChange={g.onChange}
            accessibilityLabel={g.label}
            role="radiogroup"
            wrap
          />
        </View>
      ))}
    </>
  );
}
