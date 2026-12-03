import { Button, FormAlert, t } from '@ab/web-kit';
import { LessonPicker } from '@/features/messaging/inbox/lead/LessonPicker';
import { TemplateParamFields } from '@/features/messaging/inbox/composer/components/TemplateParamFields';
import { TemplatePick } from './TemplatePick';
import type { TemplateComposerProps } from './TemplateComposer.types';
import { useTemplateComposer } from './use-template-composer';

export function TemplateComposer(props: TemplateComposerProps) {
  const s = useTemplateComposer(props);
  const { pick } = s;
  if (s.noneText) return <p className="text-xs text-ink-2">{s.noneText}</p>;
  return (
    <form className="grid gap-3" onSubmit={s.onSubmit}>
      <TemplatePick value={pick.key} approved={s.approved} onPick={pick.pick} />
      {s.emptyNote && <p className="text-xs text-ink-3">{s.emptyNote}</p>}
      {s.loadFailed && <FormAlert>{t.common.error}</FormAlert>}
      {s.withLesson && (
        <LessonPicker
          lessons={s.lessons}
          value={pick.lessonId}
          onChange={pick.pickLesson}
          error={s.lessonError}
        />
      )}
      {pick.tpl && (
        <TemplateParamFields
          template={pick.tpl}
          values={pick.values}
          missing={s.missing}
          onChange={pick.setValues}
        />
      )}
      {s.sendError && <FormAlert>{s.sendError}</FormAlert>}
      <div className="flex justify-end">
        <Button type="submit" disabled={s.disabled}>
          {s.submitLabel}
        </Button>
      </div>
    </form>
  );
}
