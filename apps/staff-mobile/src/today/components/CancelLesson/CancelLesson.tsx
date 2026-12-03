import type { CancelBy } from '@ab/schedule';
import { View } from 'react-native';
import { t, Field, FilterPills, ErrorLine } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import { byPills, scopePills } from './cancel-lesson.helpers';
import type { CancelLessonProps } from './CancelLesson.types';
import { useCancelLesson } from './use-cancel-lesson';

/** No preset canceller (R-SCH-07, docs/10 route 9): it decides the status and whether it counts. */
export function CancelLesson({ lesson, onSubmit, onClose }: CancelLessonProps) {
  const c = useCancelLesson({ onSubmit });
  return (
    <View style={{ gap: 10 }}>
      {/* A lesson outside a series cannot cancel later ones (the API answers 400 no_rule). */}
      {lesson.rule_id ? (
        <View style={{ gap: 6 }}>
          <SectionLabel>{t.lessons.scopeLabel}</SectionLabel>
          <FilterPills
            items={scopePills()}
            value={c.scope}
            onChange={c.setScope}
            accessibilityLabel={t.lessons.scopeLabel}
            role="radiogroup"
          />
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <SectionLabel>{t.lessons.cancelBy}</SectionLabel>
        <FilterPills<CancelBy | ''>
          items={byPills()}
          value={c.by}
          onChange={c.setBy}
          accessibilityLabel={t.lessons.cancelBy}
          role="radiogroup"
        />
      </View>
      <Field
        label={t.lessons.reason}
        placeholder={t.lessons.reasonHint}
        value={c.reason}
        onChangeText={c.setReason}
      />
      {c.missing ? <ErrorLine message={t.common.required} /> : null}
      <InlineConfirm
        tone="danger"
        message={t.lessons.cancelTitle}
        confirmLabel={t.lessons.cancelSubmit}
        cancelLabel={t.common.back}
        onConfirm={c.submit}
        onCancel={onClose}
      />
    </View>
  );
}
