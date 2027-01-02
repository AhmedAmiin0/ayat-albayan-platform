import { useState } from 'react';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { Avatar } from '../../primitives/Avatar';
import { ChoiceRow } from './ChoiceRow';

const RTL = [
  { id: '1', title: 'هدى سمير', subtitle: 'درّست هذه الطالبة من قبل', tag: 'المقترح' },
  { id: '2', title: 'سارة حسن عبد الرحمن السيد', subtitle: '6 حلقات هذا الأسبوع' },
  { id: '3', title: 'ليلى أحمد' },
  { id: '4', title: 'نور عمر', subtitle: '12 حلقة هذا الأسبوع', disabled: true },
];
const LTR = [
  { id: '5', title: 'Huda Samir', subtitle: 'Taught this student before', tag: 'Suggested' },
  { id: '6', title: 'Sara Hassan', subtitle: '6 lessons this week' },
];

function Group({ rows }: { rows: typeof RTL }) {
  const [chosen, setChosen] = useState(rows[0]?.id);
  return (
    <View accessibilityRole="radiogroup" style={{ gap: space[2] }}>
      {rows.map(({ id, ...row }) => (
        <ChoiceRow
          key={id}
          {...row}
          leading={<Avatar name={row.title} id={id} decorative />}
          selected={chosen === id}
          onPress={() => setChosen(id)}
        />
      ))}
    </View>
  );
}

/**
 * Chosen, not chosen, a long name with its tag, a title alone, disabled, and an LTR group. The
 * theme picks light or dark; nothing moves, so reduced motion needs no variant.
 */
export function ChoiceRowShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[5], padding: space[4], backgroundColor: color.sunk }}>
      <Group rows={RTL} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <Group rows={LTR} />
      </View>
    </View>
  );
}
