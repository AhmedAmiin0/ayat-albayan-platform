import {
  BODY_SLOTS,
  forAudience as audienceOf,
  freeTextSlot,
  sendableParam,
  lessonParams,
  LESSON_TIME_PARAMS,
  prefillParams as prefillTemplateParams,
  templateForLesson,
  type BodySlot,
  type TemplatePrefill,
  type TemplateParamsInput,
  type TemplateView,
  type ThreadLesson,
} from '@ab/shared';
import { t } from '@ab/web-kit';

// The inbox template composer's form (R-LEAD-02, docs/12 H4): {{1}}…{{9}} by position, plus the
// URL button's suffix (the Meet code / Jitsi room) when the template has one. Lesson times come
// from a picked lesson, never typed (rule 6).

export type ParamSlot = BodySlot;
export type ParamValues = Partial<Record<ParamSlot | 'button', string>>;

const SLOTS: readonly ParamSlot[] = BODY_SLOTS;
const NAMES: Record<string, string | undefined> = t.inbox.composer.paramNames;

/** Imported var_n variables get a numbered generic label. */
export function paramFields(tpl: Pick<TemplateView, 'params'>): { slot: ParamSlot; label: string; fromLesson: boolean }[] {
  return SLOTS.slice(0, tpl.params.length).map((slot, i) => {
    const name = tpl.params[i] ?? '';
    return { slot, label: NAMES[name] ?? t.inbox.composer.param.replace('{n}', slot), fromLesson: LESSON_TIME_PARAMS.includes(name) };
  });
}

export const freeTextField = (tpl: Pick<TemplateView, 'key' | 'params'>): ParamSlot | null =>
  paramFields(tpl).find((f) => f.slot === freeTextSlot(tpl.key))?.slot ?? null;

/** The URL button's address with {{1}} in it, or null when the template has none. */
export function urlButton(tpl: Pick<TemplateView, 'buttons'>): string | null {
  const button = tpl.buttons.find((b) => b.type === 'url');
  return button?.type === 'url' && button.url.includes('{{1}}') ? button.url : null;
}

/** Teacher templates go to teachers only, and a teacher gets nothing else (docs/12 §2.1). */
export const forAudience = (tpl: Pick<TemplateView, 'key'>, teacher: boolean): boolean => audienceOf(tpl.key, teacher);

export interface PrefillContext extends TemplatePrefill {
  /** The family's first student (ThreadDetail.people.students[0]): a saved reply's {student}. */
  firstStudentName?: string | null;
  /** The guardian's / teacher's next open lessons (ThreadDetail.lessons). */
  lessons?: readonly ThreadLesson[];
}

/** What the thread already knows: the student's, the teacher's or the recipient's name (still editable; shared with mobile). */
export const prefillParams = (tpl: Pick<TemplateView, 'params'>, ctx: PrefillContext): ParamValues => prefillTemplateParams(tpl, ctx);

/** The picked lesson's values: its time in the recipient's tz, the names, the meeting code. */
export const lessonValues = (tpl: Pick<TemplateView, 'params' | 'buttons'>, lesson: ThreadLesson): ParamValues =>
  lessonParams(tpl, lesson);

/** Every variable and the button suffix are required (Meta rejects a missing one: 132000). */
export function missingParams(tpl: Pick<TemplateView, 'params' | 'buttons'>, values: ParamValues): (ParamSlot | 'button')[] {
  const needed: (ParamSlot | 'button')[] = paramFields(tpl).map((f) => f.slot);
  if (urlButton(tpl)) needed.push('button');
  return needed.filter((k) => !values[k]?.trim());
}

type SendShape = Pick<TemplateView, 'key' | 'body_ar' | 'params' | 'buttons'>;

/** The request's `params` (and the preview's): sendable values of the template's own slots. */
export function toParamsInput(tpl: SendShape, values: ParamValues): TemplateParamsInput {
  const out: TemplateParamsInput = {};
  for (const { slot } of paramFields(tpl)) {
    const value = sendableParam(tpl, slot, values[slot] ?? '');
    if (value) out[slot] = value;
  }
  const button = values.button?.trim();
  if (urlButton(tpl) && button) out.button = button;
  return out;
}

/** The picked template for the picked lesson: no meeting button on a classroom lesson. */
export const forLesson = (
  tpl: TemplateView | undefined,
  lesson: ThreadLesson | undefined,
): TemplateView | undefined => tpl && templateForLesson(tpl, lesson);
