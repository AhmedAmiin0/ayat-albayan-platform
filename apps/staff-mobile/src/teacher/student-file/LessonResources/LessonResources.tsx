import { View } from 'react-native';
import { Button, ErrorLine, InsetGroup, space, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { LinkForm } from './LinkForm';
import type { LessonResourcesProps } from './LessonResources.types';
import { ResourceRow } from './ResourceRow';
import { useLessonResources } from './use-lesson-resources';
import { VoiceNote } from './VoiceNote';

/** The lesson's materials (docs/72 Part 7 item 5): what the student and guardian will see. */
export function LessonResources(p: LessonResourcesProps) {
  const v = useLessonResources(p);
  return (
    <View testID="lesson-resources" style={{ gap: space[2] }}>
      <SectionLabel>{t.teacherLessonPanel.resources.title}</SectionLabel>
      <Note>{t.teacherLessonPanel.resources.hint}</Note>
      {v.items.length === 0 ? <Note>{t.teacherLessonPanel.resources.empty}</Note> : null}
      {v.items.length > 0 ? (
        <InsetGroup>
          {v.items.map((item) => (
            <ResourceRow key={item.id} resource={item} />
          ))}
        </InsetGroup>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {v.pickPdf ? (
          <Button
            label={t.teacherLessonPanel.resources.addPdf}
            variant="secondary"
            disabled={v.busy}
            onPress={v.pickPdf}
          />
        ) : null}
        {v.pickPhoto ? (
          <Button
            label={t.teacherLessonPanel.resources.addPhoto}
            variant="secondary"
            disabled={v.busy}
            onPress={v.pickPhoto}
          />
        ) : null}
        <VoiceNote disabled={v.busy} onNote={v.addVoice} />
      </View>
      <LinkForm lessonId={p.lessonId} onAdded={v.onLinkAdded} />
      {v.busy ? <Note>{t.teacherLessonPanel.resources.uploading}</Note> : null}
      {v.notice ? <Note>{v.notice}</Note> : null}
      {v.error ? <ErrorLine message={v.error} /> : null}
    </View>
  );
}
