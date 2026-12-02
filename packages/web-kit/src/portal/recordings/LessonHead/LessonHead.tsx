import { TITLE } from './lesson-head.helpers';
import type { Props } from './LessonHead.types';
import { useLessonHead } from './use-lesson-head';
import { VideoChip } from './VideoChip';

export function LessonHead({ view, student, level }: Props) {
  const { Heading, title, line } = useLessonHead({ view, student, level });
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="grid gap-0.5">
        <Heading className={TITLE[level]}>{title}</Heading>
        <p className="text-sm text-ink-3">{line}</p>
      </div>
      <VideoChip view={view} />
    </div>
  );
}
