import { bookFailure } from '@/booking';
import { CourseChangeDone } from '@/sales-course/change/CourseChangeDone';
import { CourseChangeReview } from '@/sales-course/change/CourseChangeReview';
import type { CourseChangeBodyProps } from './CourseChangeBody.types';
import { ChangeSlotStep } from './ChangeSlotStep';

/** Done once saved; otherwise the step in hand: picking the new days, or reviewing them. */
export function CourseChangeBody(props: CourseChangeBodyProps) {
  const { course, target, onDone, flow } = props;
  const { change, viewer } = flow;
  if (change.isSuccess) {
    return <CourseChangeDone result={change.data} onDone={onDone} lines={target?.lines} />;
  }
  if (flow.step === 'slot') return <ChangeSlotStep {...props} />;
  return (
    <CourseChangeReview
      course={course}
      picks={flow.picks}
      body={flow.body}
      target={target}
      saving={{
        busy: change.isPending,
        failure: change.isError ? bookFailure(change.error, viewer.cycle, viewer.tz) : null,
        submit: flow.submit,
      }}
      onChangeSlot={() => flow.go('slot')}
    />
  );
}
