import { View } from 'react-native';
import {
  t,
  AppText,
  ErrorState,
  FilterPills,
  ListRow,
  InsetGroup,
  FormLabel,
} from '@ab/mobile-kit';
import { genderFilter, genderPills, programPills, teacherRow } from './teacher-step.helpers';
import type { TeacherStepProps } from './TeacherStep.types';
import { useTeacherStep } from './use-teacher-step';

/** R-SCH-06: a teacher without weekly availability is shown unavailable, never hidden. */
export function TeacherStep(props: TeacherStepProps) {
  const v = useTeacherStep(props);

  return (
    <View style={{ gap: 12 }}>
      <FormLabel>{t.booking.program}</FormLabel>
      <FilterPills
        role="radiogroup"
        accessibilityLabel={t.booking.program}
        items={programPills()}
        value={props.program}
        onChange={(program) => props.onFilter({ program })}
      />
      {v.showsGender ? (
        <>
          <FormLabel>{t.booking.genderPref}</FormLabel>
          <FilterPills
            role="radiogroup"
            accessibilityLabel={t.booking.genderPref}
            items={genderPills()}
            value={props.gender ?? 'any'}
            onChange={(pill) => props.onFilter(genderFilter(pill))}
          />
        </>
      ) : null}
      <FormLabel>{t.booking.pickTeacher}</FormLabel>
      {v.note ? <AppText style={v.small}>{v.note}</AppText> : null}
      {v.isError ? <ErrorState onRetry={v.refetch} /> : null}
      {v.isPending ? <AppText style={v.small}>{t.common.loading}</AppText> : null}
      {v.empty ? <AppText style={v.small}>{v.empty}</AppText> : null}
      <InsetGroup>
        {v.data?.map((option) => (
          <ListRow
            key={option.id}
            {...teacherRow(option)}
            trailing={
              option.has_availability ? null : (
                <AppText style={v.small}>{t.booking.notAvailable}</AppText>
              )
            }
            onPress={option.has_availability ? () => props.onPick(option) : undefined}
          />
        ))}
      </InsetGroup>
    </View>
  );
}
