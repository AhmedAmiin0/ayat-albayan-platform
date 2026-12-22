import { View } from 'react-native';
import { Button, ErrorLine, space, t } from '@ab/mobile-kit';
import type { LessonLeadProps } from './LessonLead.types';
import { useLessonLead } from './use-lesson-lead';

/** A list row's one lead when no room is live: confirm while it leads, else nothing. */
export function LessonLead(props: LessonLeadProps) {
  const lead = useLessonLead(props);
  if (!lead.shown) return null;
  return (
    <View style={{ gap: space[1] }}>
      <Button
        label={t.today.confirm}
        accessibilityLabel={lead.label}
        busy={lead.busy}
        onPress={lead.confirm}
      />
      {lead.error ? <ErrorLine message={lead.error} /> : null}
    </View>
  );
}
