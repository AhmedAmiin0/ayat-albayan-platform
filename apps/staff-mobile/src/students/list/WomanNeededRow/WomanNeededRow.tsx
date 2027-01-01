import { manLine } from '@ab/client-core';
import { View } from 'react-native';
import { Note, space, t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { StudentRow } from '@/students/list/StudentRow';
import { chooseLabel, lessonsLeft } from './WomanNeededRow.helpers';
import type { WomanNeededRowProps } from './WomanNeededRow.types';

/** A girl whom a man teaches now; the act stands beside the row's own button, never inside it. */
export function WomanNeededRow({ student, onChoose }: WomanNeededRowProps) {
  const line = manLine(student.man_name, t.genderRule);
  if (line === undefined) return <StudentRow student={student} />;
  return (
    <View>
      <StudentRow student={student} line={line} />
      {onChoose ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space[3],
            paddingHorizontal: space[4],
            paddingBottom: space[3],
          }}
        >
          <PillButton
            label={t.genderRule.chooseWoman}
            accessibilityLabel={chooseLabel(student.name)}
            onPress={() => onChoose(student)}
          />
          <View style={{ flex: 1 }}>
            <Note>{lessonsLeft(student.package_remaining)}</Note>
          </View>
        </View>
      ) : null}
    </View>
  );
}
