import { counted } from '@ab/core';
import { View } from 'react-native';
import { t, AppText, Button } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { CourseCheckNotice } from '@/sales-course/components/CourseCheckNotice';
import type { CourseChangeReviewProps } from './CourseChangeReview.types';
import { SaveError } from './SaveError';
import { useCourseChangeReview } from './use-course-change-review';

/** A clash blocks the assistant with no override; she must pick other times. */
export function CourseChangeReview(props: CourseChangeReviewProps) {
  const { check, override, line, muted, texts, ready } = useCourseChangeReview(props);
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        {props.target?.lines?.map((text) => (
          <AppText key={text} style={line}>
            {text}
          </AppText>
        ))}
        <AppText style={muted}>{texts.current}</AppText>
        {texts.next ? <AppText style={line}>{texts.next}</AppText> : null}
      </View>
      {check.isSuccess ? (
        <View style={{ gap: 4 }}>
          <AppText style={line}>
            {counted(t.booking.courseChange.remaining, check.data.remaining)}
          </AppText>
          <AppText style={line}>
            {t.booking.courseChange.newEnd.replace('{date}', localDay(check.data.endsOn))}
          </AppText>
        </View>
      ) : null}
      {texts.first ? <AppText style={line}>{texts.first}</AppText> : null}
      {check.isPending ? (
        <AppText style={muted}>{t.booking.courseChange.checking}</AppText>
      ) : (
        <CourseCheckNotice check={check} onChangeSlot={props.onChangeSlot} />
      )}
      {override.field}
      <SaveError failure={props.saving.failure} onChangeSlot={props.onChangeSlot} />
      <Button
        label={
          props.saving.busy ? t.booking.courseChange.submitting : t.booking.courseChange.submit
        }
        busy={props.saving.busy}
        disabled={!ready}
        onPress={() => props.saving.submit(override.reason)}
      />
    </View>
  );
}
