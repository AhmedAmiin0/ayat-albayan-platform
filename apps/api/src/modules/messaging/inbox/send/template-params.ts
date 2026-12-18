import {
  isMeetingButton,
  templateParamProblem,
  type TemplateView,
  type ThreadTemplate,
} from '@ab/shared';
import { missingParams } from '@/modules/messaging/inbox/threads/threads.mapper';
import { httpError } from '@/common/http/errors';

/**
 * H4's params check: every variable filled (400 missing_params), then Meta's rules (132018):
 * no newline, tab or 5+ spaces in a body value (400 param_not_normalised) and the
 * filled body within TEMPLATE_LIMITS.body (400 body_too_long). The clients normalise with the same
 * shared helper (free-text.ts) before they send; this refuses anything that skipped it.
 */
export function assertSendableParams(template: TemplateView, params: ThreadTemplate['params']): void {
  const missing = missingParams(template, params);
  if (missing.length) throw httpError(400, 'missing_params', { missing });
  const problem = templateParamProblem(template.body_ar, params);
  if (problem) throw httpError(400, problem);
}

/**
 * A lesson held in our classroom never sends a Meet or Jitsi link (docs/72): a template whose
 * button opens one is refused for it (400 meet_on_platform_lesson), a code typed by hand or none,
 * before its button is asked for. Then assertSendableParams.
 */
export async function assertSendable(
  template: TemplateView,
  input: Pick<ThreadTemplate, 'params' | 'lessonId'>,
  modes: { lessonOnPlatform(lessonId: string): Promise<boolean> },
): Promise<void> {
  const lessonId = template.buttons.some(isMeetingButton) ? input.lessonId : undefined;
  if (lessonId && (await modes.lessonOnPlatform(lessonId))) {
    throw httpError(400, 'meet_on_platform_lesson');
  }
  assertSendableParams(template, input.params);
}
