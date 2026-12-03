import { View } from 'react-native';
import { AppText, Checkbox } from '@ab/mobile-kit';
import { AutoListChip } from '@/inbox/lists/components/AutoListNote';
import type { ListCheckRowProps } from './ListCheckRow.types';
import { useListCheckRow } from './use-list-check-row';

export function ListCheckRow({ list, checked, onToggle }: ListCheckRowProps) {
  const s = useListCheckRow(list);
  return (
    <Checkbox label={list.name} hint={s.hint} checked={checked} onChange={onToggle}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AppText numberOfLines={1} style={s.nameStyle}>
              {list.name}
            </AppText>
            {s.rule ? <AutoListChip /> : null}
          </View>
          {s.rule ? <AppText style={s.ruleStyle}>{s.rule}</AppText> : null}
        </View>
        <AppText style={s.countStyle}>{s.count}</AppText>
      </View>
    </Checkbox>
  );
}
