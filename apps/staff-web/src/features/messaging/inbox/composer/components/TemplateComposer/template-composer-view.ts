import type { TemplateView } from '@ab/shared';
import { t } from '@ab/web-kit';
import {
  missingParams,
  type ParamSlot,
  type ParamValues,
  type PrefillContext,
} from '@/features/messaging/inbox/composer/lib/template-params';
import type { ReopenPick, TemplateFill } from './TemplateComposer.types';

interface RestrictedInput {
  staff: boolean;
  /** /auth/me answered. */
  known: boolean;
  sendsAll: boolean;
}

/** Teacher and sales are always restricted; in the admin inbox, a role without the permissions. */
export function isRestricted({ staff, known, sendsAll }: RestrictedInput): boolean {
  return staff || (known && !sendsAll);
}

export function fillOf(reopen: ReopenPick | undefined, context: PrefillContext): TemplateFill {
  return { first: reopen?.initial ?? null, carried: reopen?.values, context };
}

export function lessonError(tried: boolean, lessonId: string): string | undefined {
  return tried && !lessonId ? t.inbox.composer.pickLesson : undefined;
}

interface MissingInput {
  tpl: TemplateView | undefined;
  tried: boolean;
  values: ParamValues;
}

/** Missing values show only after a send was tried. */
export function missingShown({ tpl, tried, values }: MissingInput): (ParamSlot | 'button')[] {
  return tpl && tried ? missingParams(tpl, values) : [];
}

interface DisabledInput {
  picked: boolean;
  pending: boolean;
  /** The template needs a lesson and the chat has none open. */
  noLesson: boolean;
}

export function sendDisabled({ picked, pending, noLesson }: DisabledInput): boolean {
  return !picked || pending || noLesson;
}

export function submitLabel(pending: boolean): string {
  return pending ? t.inbox.composer.sending : t.inbox.composer.sendTemplate;
}
