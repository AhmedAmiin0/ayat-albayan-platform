import type { NumberView } from '@ab/shared';
import { View } from 'react-native';
import { Note } from '@/core/ui/feedback/Note';
import { ListRow, StatusChip } from '@ab/mobile-kit';
import { checkedLine, driverLine, healthChip, numberSubtitle, stateChips } from './numbers-words';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { NumberAppPicker } from '@/ops/meta-apps';

/**
 * One number: label, role, phone, state chips, driver, last check, the Facebook settings it reads
 * (picked by numbers.manage holders, docs/71 part 1); health last. The rest is edited on the web.
 */
export function NumberRow({ number }: { number: NumberView }) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const health = healthChip(number);
  const checked = checkedLine(number, cycle, tz);
  return (
    <ListRow
      title={number.label}
      subtitle={numberSubtitle(number)}
      tags={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {stateChips(number).map((chip) => (
            <StatusChip key={chip.label} {...chip} size="sm" />
          ))}
          <Note>{driverLine(number)}</Note>
          {checked ? <Note>{checked}</Note> : null}
          <NumberAppPicker number={number} />
        </View>
      }
      trailing={health ? <StatusChip {...health} size="sm" /> : undefined}
    />
  );
}
