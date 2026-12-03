import { needsLesson, type TemplateView } from '@ab/shared';
import { t } from '@ab/web-kit';
import {
  prefillParams,
  toParamsInput,
  missingParams,
  type ParamValues,
} from '@/features/messaging/inbox/composer/lib/template-params';
import type {
  TemplateFill,
  TemplateReady,
  TemplateSent,
  TemplateSentInput,
} from './TemplateComposer.types';

/** The carried draft (reopen.values) belongs to the first template, also when picked again. */
export function fillValues(
  tpl: TemplateView,
  { first, carried, context }: TemplateFill,
): ParamValues {
  const draft = tpl === first ? carried : undefined;
  return { ...prefillParams(tpl, context), ...draft };
}

export const takesLesson = (tpl: TemplateView | undefined): boolean =>
  !!tpl && needsLesson(tpl.params);

/** The template to send once every value and a needed lesson are in, else undefined. */
export function readyTemplate({ tpl, values, withLesson, lessonId }: TemplateReady) {
  const lacks = !tpl || missingParams(tpl, values).length > 0 || (withLesson && !lessonId);
  return lacks ? undefined : tpl;
}

/** Any registry key (a producer's, or a starter imported from Meta): the API validates it. */
export function templateSent(input: TemplateSentInput): TemplateSent {
  const { phone, tpl, values, lessonId, reopen, clientRequestId } = input;
  const lesson = lessonId ? { lessonId } : {};
  const flag = reopen ? { reopen: true } : {};
  const params = toParamsInput(tpl, values);
  return { phone, key: tpl.key, params, clientRequestId, ...lesson, ...flag };
}

/** Restricted: only the allow-list, so none ticked (or not imported) is not «nothing approved». */
export function emptyNote(shown: boolean, restricted: boolean): string | null {
  const note = restricted ? t.inbox.composer.noAllowed : t.inbox.composer.noApproved;
  return shown ? note : null;
}
