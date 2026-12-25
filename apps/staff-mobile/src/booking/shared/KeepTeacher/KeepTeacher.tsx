import { View } from 'react-native';
import { AppText, Button, ErrorLine, Note, space, t, type, useTheme } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import type { KeepTeacherProps } from './KeepTeacher.types';
import { useKeepTeacher } from './use-keep-teacher';

/** The teacher of last time, kept with one tap once the lists say who may teach (R-OPEN-02). */
export function KeepTeacher(props: KeepTeacherProps) {
  const { color } = useTheme();
  const v = useKeepTeacher(props);
  if (v.state === 'none') return null;
  if (v.state === 'loading') return <Note>{t.common.loading}</Note>;
  if (v.state === 'failed') {
    return (
      <View style={{ gap: space[2], alignItems: 'flex-start' }}>
        <ErrorLine message={t.common.error} />
        <PillButton label={t.mobile.retry} onPress={v.retry} />
      </View>
    );
  }
  return (
    <View style={{ gap: space[2] }}>
      {props.title ? (
        <AppText
          style={{
            fontFamily: type.ui[500],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.ink2,
          }}
        >
          {props.title}
        </AppText>
      ) : null}
      <Button
        label={t.booking.mobile.keepTeacher.replace('{teacher}', v.name)}
        onPress={props.onKeep}
      />
    </View>
  );
}
