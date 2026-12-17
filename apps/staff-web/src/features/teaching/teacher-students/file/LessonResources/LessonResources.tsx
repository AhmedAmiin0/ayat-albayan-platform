import { FilePickButton, FormAlert, ListSkeleton } from '@ab/web-kit';
import { LinkForm } from './LinkForm';
import type { LessonResourcesProps } from './LessonResources.types';
import { ResourceItem } from './ResourceItem';
import { useLessonResources } from './use-lesson-resources';
import { VoiceNote } from './VoiceNote';

/** The lesson's materials (docs/72 Part 7 item 5): what the student and guardian will see. */
export function LessonResources(p: LessonResourcesProps) {
  const v = useLessonResources(p);
  return (
    <section aria-labelledby={v.headingId} className="mb-6 grid gap-3">
      <h2 id={v.headingId} className="font-display text-h3 font-bold">
        {v.words.title}
      </h2>
      <p className="text-xs text-ink-3">{v.words.hint}</p>
      {v.loading && <ListSkeleton />}
      {!v.loading && v.items.length === 0 && <p className="text-sm text-ink-2">{v.words.empty}</p>}
      {v.items.length > 0 && (
        <ul className="grid">
          {v.items.map((item) => (
            <ResourceItem key={item.id} resource={item} />
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <FilePickButton
          label={v.words.addFile}
          accept={v.accept}
          onFile={v.addFile}
          disabled={v.busy}
        />
        <VoiceNote disabled={v.busy} onNote={v.addVoice} />
      </div>
      <LinkForm lessonId={p.lessonId} onAdded={v.onLinkAdded} />
      {v.busy && (
        <p role="status" className="text-sm text-ink-2">
          {v.words.uploading}
        </p>
      )}
      {v.notice && (
        <p role="status" className="text-sm text-ok">
          {v.notice}
        </p>
      )}
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </section>
  );
}
