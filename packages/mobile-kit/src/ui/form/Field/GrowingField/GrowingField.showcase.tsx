import { useState } from 'react';
import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { GrowingField } from './GrowingField';

const LONG = Array.from({ length: 14 }, (_, i) => `${t.crm.inbox.composer.placeholder} ${i + 1}`);

/**
 * Every state of the kit GrowingField: empty (one 44pt line), long (stopped at its tallest and
 * scrolling inside), the full-screen editor's large text and an LTR box. The theme picks light or
 * dark; it has no motion, so reduced motion needs no variant. Each box is a named text field.
 */
export function GrowingFieldShowcase() {
  const [text, setText] = useState('');
  const [long, setLong] = useState(LONG.join('\n'));
  const label = t.crm.inbox.composer.placeholder;
  return (
    <View style={{ gap: space[3] }}>
      <GrowingField label={label} maxHeight={176} value={text} onChangeText={setText} />
      <GrowingField label={label} maxHeight={176} value={long} onChangeText={setLong} />
      <GrowingField label={label} maxHeight={400} size="lg" value={text} onChangeText={setText} />
      <View testID="growing-ltr" style={{ direction: 'ltr' }}>
        <GrowingField label={label} maxHeight={176} value={text} onChangeText={setText} />
      </View>
    </View>
  );
}
