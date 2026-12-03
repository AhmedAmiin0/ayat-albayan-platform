import { View } from 'react-native';
import { t, AppText, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/more';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import { ChangeUntilSheet } from '@/students/course-pause/ChangeUntilSheet';
import type { CoursePauseBannerProps } from './CoursePauseBanner.types';
import { useCoursePauseBanner } from './use-course-pause-banner';

/** Resume asks first, since the lessons come back from today. */
export function CoursePauseBanner(props: CoursePauseBannerProps) {
  const b = useCoursePauseBanner(props);
  return (
    <View style={b.boxStyle}>
      <AppText accessibilityRole="header" style={b.titleStyle}>
        {b.lines.title}
      </AppText>
      {b.lines.starts ? <Note>{b.lines.starts}</Note> : null}
      {b.lines.reason ? <Note>{b.lines.reason}</Note> : null}
      {b.error ? <ErrorLine message={b.error} /> : null}
      {b.showAsk ? (
        <InlineConfirm
          message={b.ask}
          confirmLabel={b.confirmLabel}
          cancelLabel={t.common.back}
          busy={b.busy}
          onConfirm={b.confirm}
          onCancel={b.cancelAsk}
        />
      ) : null}
      {b.showButtons ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {b.buttons.map((button) => (
            <View key={button.label} style={{ flex: 1 }}>
              <Button variant="secondary" {...button} />
            </View>
          ))}
        </View>
      ) : null}
      <ChangeUntilSheet
        studentId={props.studentId}
        pause={b.editingPause}
        onClose={b.closeEdit}
        onDone={b.doneEdit}
      />
    </View>
  );
}
