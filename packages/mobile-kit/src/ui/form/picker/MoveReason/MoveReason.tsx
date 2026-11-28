import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Note } from '../../../feedback/Note';
import { Field } from '../../Field';
import type { MoveReasonProps } from './MoveReason.types';

/** docs/47 owner call 4: up to 500 characters, as the API allows. */
export function MoveReason({ value, onChange, label, hint, placeholder }: MoveReasonProps) {
  const said = hint === undefined ? t.reschedule.reasonHint : hint;
  return (
    <View style={{ gap: 4 }}>
      <Field
        label={label ?? t.reschedule.reason}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        maxLength={500}
        multiline
      />
      {said ? <Note>{said}</Note> : null}
    </View>
  );
}
