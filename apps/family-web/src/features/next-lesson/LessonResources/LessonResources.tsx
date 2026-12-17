import { Card, QueryState, SectionHeader, t } from '@ab/web-kit';
import { ResourceRow } from './ResourceRow';
import type { Props } from './LessonResources.types';
import { useLessonResources } from './use-lesson-resources';

/**
 * What the teacher attached to a lesson: files, links and voice notes, newest first. The last held
 * lesson's stay after it ends, under their own title (docs/72 Part 7 item 7).
 */
export function LessonResources(props: Props) {
  const { read, titleId, title, hidden } = useLessonResources(props);
  if (hidden) return null;
  return (
    <Card asChild className="grid gap-3 p-4 sm:p-5">
      <section aria-labelledby={titleId}>
        <SectionHeader title={title} id={titleId} />
        <QueryState query={read} rows={2}>
          {({ items }) =>
            items.length === 0 ? (
              <p className="text-sm text-ink-3">{t.portal.lessonScreen.resourcesEmpty}</p>
            ) : (
              <ul className="grid gap-2">
                {items.map((item) => (
                  <ResourceRow key={item.id} item={item} />
                ))}
              </ul>
            )
          }
        </QueryState>
      </section>
    </Card>
  );
}
