import { View } from 'react-native';
import {
  AppText,
  Button,
  ErrorLine,
  InlineConfirm,
  space,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import type { ResourceRowProps } from './ResourceRow.types';
import { useResourceRow } from './use-resource-row';

/** A material row: its title as the teacher gave it, its kind, open and delete (asked first). */
export function ResourceRow(p: ResourceRowProps) {
  const { color } = useTheme();
  const v = useResourceRow(p);
  return (
    <View style={{ gap: space[2], padding: space[3] }}>
      <View accessible accessibilityRole="text" style={{ gap: space[1] }}>
        <AppText numberOfLines={1} style={{ color: color.ink, fontFamily: type.ui[600] }}>
          {p.resource.title}
        </AppText>
        <AppText style={{ color: color.ink3, fontSize: type.size.xs }}>{v.kind}</AppText>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {v.open ? (
          <Button
            label={t.teacherLessonPanel.resources.open}
            variant="secondary"
            onPress={v.open}
          />
        ) : null}
        <Button
          label={t.teacherLessonPanel.resources.remove}
          accessibilityLabel={v.removeLabel}
          variant="danger"
          onPress={v.ask}
        />
      </View>
      {v.asking ? (
        <InlineConfirm
          tone="danger"
          message={v.removeLabel}
          confirmLabel={t.teacherLessonPanel.resources.remove}
          cancelLabel={t.common.cancel}
          busy={v.removing}
          onConfirm={v.confirm}
          onCancel={v.close}
        />
      ) : null}
      {v.error ? <ErrorLine message={v.error} /> : null}
    </View>
  );
}
