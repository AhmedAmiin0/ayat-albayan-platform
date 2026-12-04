import { LessonTimesStep } from '@/booking/lesson-times';
import type { PackageTimesProps } from './PackageTimes.types';
import { usePackageTimes } from './use-package-times';

export function PackageTimes(props: PackageTimesProps) {
  const { multi, opens, start } = usePackageTimes(props);
  return <LessonTimesStep {...props.slot} opens={opens} startRows={start} multi={multi} />;
}
