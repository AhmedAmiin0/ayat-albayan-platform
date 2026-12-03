import { Button, FormAlert, t } from '@ab/web-kit';
import { LessonPicker } from '@/features/messaging/inbox/lead/LessonPicker';
import { TemplateParamFields } from '@/features/messaging/inbox/composer/components/TemplateParamFields';
import { TemplatePick } from './TemplatePick';
import type { TemplateComposerProps } from './TemplateComposer.types';
import { useTemplateComposer } from './use-template-composer';

export function TemplateComposer(props: TemplateComposerProps) {
  const s = useTemplateComposer(props);
  if (s.noneText) return <p className="text-xs text-ink-2">{s.noneText}</p>;
  return (
    <form className="grid gap-3" onSubmit={s.onSubmit}>
      <TemplatePick value={s.pick.key} approved={s.approved} onPick={s.pick.pick} />
      {s.emptyNote && <p className="text-xs text-ink-3">{s.emptyNote}</p>}
      {s.loadFailed && <FormAlert>{t.common.error}</FormAlert>}
      {s.withLesson && (
        <LessonPicker
          lessons={s.lessons}
          value={s.pick.lessonId}
          onChange={s.pick.pickLesson}
          error={s.lessonError}
        />
      )}
      {s.pick.tpl && (
        <TemplateParamFields
          template={s.pick.tpl}
          values={s.pick.values}
          missing={s.missing}
          onChange={s.pick.setValues}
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
