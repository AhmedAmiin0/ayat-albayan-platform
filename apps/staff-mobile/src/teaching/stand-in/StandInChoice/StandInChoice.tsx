import { View } from 'react-native';
import {
  Avatar,
  Button,
  ChoiceRow,
  ErrorState,
  FormLabel,
  Note,
  SkeletonCard,
  space,
  t,
} from '@ab/mobile-kit';
import type { StandInChoiceProps } from './StandInChoice.types';
import { useStandInChoice } from './use-stand-in-choice';

/** Everybody the rule allows, best first; the proposal is marked, never taken by itself. */
export function StandInChoice(props: StandInChoiceProps) {
  const s = useStandInChoice(props);
  return (
    <>
      <FormLabel>{t.hr.phone.lessons.whoHolds}</FormLabel>
      {s.available === null ? null : <Note>{s.available}</Note>}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.hr.phone.lessons.whoHolds}
        style={{ gap: space[2] }}
      >
        {s.options.map(({ teacher, ...option }) => (
          <ChoiceRow
            key={teacher.id}
            title={teacher.name}
            subtitle={option.facts}
            leading={
              <Avatar name={teacher.name} id={teacher.id} src={teacher.avatar_url} decorative />
            }
            tag={option.tag}
            selected={option.selected}
            onPress={option.choose}
          />
        ))}
      </View>
      {props.candidates.pending ? (
        // As many rows as a list first shows: else the names come to lie where the save button was.
        <View accessible accessibilityLabel={t.common.loading} style={{ gap: space[2] }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : null}
      {s.more === null ? null : <Button variant="ghost" label={t.portal.more} onPress={s.more} />}
      {props.candidates.failed ? (
        <ErrorState message={t.common.loadFailed} onRetry={props.candidates.retry} />
      ) : null}
      {props.candidates.regularAway === null ? null : (
        <Note>{props.candidates.regularAway}</Note>
      )}
      {s.note === null ? null : <Note>{s.note}</Note>}
    </>
  );
}
