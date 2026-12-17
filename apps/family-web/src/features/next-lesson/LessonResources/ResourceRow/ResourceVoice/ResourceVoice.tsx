import { AudioPlayer } from '@ab/web-kit';
import { ResourceWords } from '@/features/next-lesson/LessonResources/ResourceRow/ResourceWords';
import type { Props } from './ResourceVoice.types';

/** A voice note plays on the page with the lesson files' player. */
export function ResourceVoice({ item, url }: Props) {
  return (
    <div className="grid gap-2 px-2 py-1.5">
      <ResourceWords item={item} />
      <AudioPlayer id={item.id} url={url} label={item.title} />
    </div>
  );
}
