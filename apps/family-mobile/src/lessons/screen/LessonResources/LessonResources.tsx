import { InsetGroup, Note, Section, t } from '@ab/mobile-kit';
import { LoadState } from '@/ui';
import type { LessonResourcesProps } from './LessonResources.types';
import { ResourceRow } from './ResourceRow';
import { useLessonResources } from './use-lesson-resources';

/**
 * What the teacher attached to a lesson: files, links and voice notes, newest first. The last held
 * lesson's stay after it ends, under their own title (docs/72 Part 7 item 7).
 */
export function LessonResources(props: LessonResourcesProps) {
  const { read, title, hidden } = useLessonResources(props);
  if (hidden) return null;
  return (
    <Section title={title}>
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
