import { View } from 'react-native';
import { space } from '../../../theme';
import { ErrorLine } from '../../feedback/ErrorLine';
import { RingButton } from '../RingButton';
import type { LessonRingProps } from './LessonRing.types';
import { useLessonRing } from './use-lesson-ring';

/** The ring button on the server's state for one lesson and student, and a refusal's reason. */
export function LessonRing(props: LessonRingProps) {
  const { view, error, pending, press } = useLessonRing(props);
  if (!view.show && !error) return null;
  return (
    <View style={{ gap: space[1] }}>
      <RingButton view={view} name={props.name} onPress={press} pending={pending} />
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
