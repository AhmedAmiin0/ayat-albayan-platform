import { SegmentedControl } from '@ab/web-kit';
import { LessonResources } from '@/features/teaching/teacher-students/file/LessonResources';
import type { LessonMaterialsProps } from './LessonMaterials.types';
import { useLessonMaterials } from './use-lesson-materials';

/**
 * Her materials (docs/72 Part 7 item 5) for the lesson she picks: the next one by default, or the
 * last held one, so a lesson's homework can follow it. No lesson to pick: no block.
 */
export function LessonMaterials(p: LessonMaterialsProps) {
  const v = useLessonMaterials(p);
  if (!v.picked) return null;
  return (
    <div className="grid gap-2">
      {v.options.length > 1 && (
        <SegmentedControl
          label={v.label}
          options={v.options}
          value={v.picked.kind}
          onChange={v.pick}
        />
      )}
      <LessonResources key={v.picked.lessonId} lessonId={v.picked.lessonId} />
    </div>
  );
}
