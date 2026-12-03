import { sendErrorText } from '@/features/messaging/inbox/composer/lib/send-error';
import { readyTemplate, takesLesson, templateSent } from './template-composer-rules';
import type { TemplateComposerProps, TemplateComposerState } from './TemplateComposer.types';
import {
  fillOf,
  lessonError,
  missingShown,
  sendDisabled,
  submitLabel,
} from './template-composer-view';
import { useTemplatePick } from './use-template-pick';
import { useTemplateSend } from './use-template-send';
import { useTemplateSources } from './use-template-sources';

/** The only way to write after the 24 h window; restricted roles get the admin's allow-list. */
export function useTemplateComposer(props: TemplateComposerProps): TemplateComposerState {
  const { phone, context, teacher, reopen } = props;
  const sources = useTemplateSources(teacher, reopen);
  const lessons = context.lessons ?? [];
  const pick = useTemplatePick({
    approved: sources.approved,
    lessons,
    fill: fillOf(reopen, context),
  });
  const send = useTemplateSend((key) => {
    pick.pick('');
    reopen?.onSent(key);
  });
  const { tpl, values, lessonId, tried } = pick;
  const withLesson = takesLesson(tpl);
  const noLesson = withLesson && lessons.length === 0;
  const onSubmit: TemplateComposerState['onSubmit'] = (e) => {
    e.preventDefault();
    pick.setTried(true);
    const ready = readyTemplate({ tpl, values, withLesson, lessonId });
    if (!ready) return;
    const sent = { phone, tpl: ready, values, lessonId, reopen: !!reopen };
    send.mutate(templateSent({ ...sent, clientRequestId: pick.requestId() }));
  };
  return {
    ...sources,
    pick,
    withLesson,
    lessons,
    lessonError: lessonError(tried, lessonId),
    missing: missingShown({ tpl, tried, values }),
    sendError: send.isError ? sendErrorText(send.error) : null,
    disabled: sendDisabled({ picked: !!tpl, pending: send.isPending, noLesson }),
    submitLabel: submitLabel(send.isPending),
    onSubmit,
  };
}
