import { InsetGroup, Note, Section, t } from '@ab/mobile-kit';
import { LoadState } from '@/ui';
import type { LessonResourcesProps } from './LessonResources.types';
import { ResourceRow } from './ResourceRow';
import { useLessonResources } from './use-lesson-resources';

/** What the teacher attached to the next lesson: files, links and voice notes, newest first. */
export function LessonResources({ studentId, lessonId }: LessonResourcesProps) {
  const { read } = useLessonResources({ studentId, lessonId });
  return (
    <Section title={t.portal.lessonScreen.resources}>
      <LoadState query={read}>
        {({ items }) =>
          items.length === 0 ? (
            <Note>{t.portal.lessonScreen.resourcesEmpty}</Note>
          ) : (
            <InsetGroup>
              {items.map((item) => (
                <ResourceRow key={item.id} item={item} />
              ))}
            </InsetGroup>
          )
        }
      </LoadState>
    </Section>
  );
}
