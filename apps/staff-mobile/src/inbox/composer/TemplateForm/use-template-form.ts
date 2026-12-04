import {
  BODY_SLOTS,
  freeTextSlot,
  LESSON_TIME_PARAMS,
  lessonParams,
  needsLesson,
  prefillParams,
  renderTemplateBody,
  sendableTemplateParams,
  type TemplateParamsInput,
  threadTemplateSchema,
} from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useClockCycle, whenIn } from '@/core/lib/clock';
import type { Position, TemplateFormProps } from './TemplateForm.types';

const POSITIONS: readonly Position[] = BODY_SLOTS;
const NAMES: Record<string, string | undefined> = t.inbox.composer.paramNames;
const isBlank = (value: string | undefined) => !value?.trim();

export function useTemplateForm(props: TemplateFormProps) {
  const { template, lessons, contactName, onSend } = props;
  const cycle = useClockCycle();
  const [params, setParams] = useState<TemplateParamsInput>(() => ({
    ...prefillParams(template, { contactName }),
    ...props.initial,
  }));
  const [lessonId, setLessonId] = useState('');
  const [missing, setMissing] = useState(false);
  const positions = POSITIONS.slice(0, template.params.length);
  const withButton = template.buttons.some((b) => b.type === 'url');
  const withLesson = needsLesson(template.params);
  const lessonMissing = withLesson && !lessonId;
  // Meta 132018: normalised (one line, single spaces), a free text also cut to fit (free-text.ts).
  const sendable = sendableTemplateParams(template, params);
  const buttonMissing = withButton && isBlank(params.button);
  const unfilled = positions.some((n) => isBlank(params[n])) || buttonMissing;
  const set = (key: Position | 'button', value: string) =>
    setParams((p) => ({ ...p, [key]: value }));
  const pick = (id: string) => {
    const lesson = lessons.find((l) => l.id === id);
    setLessonId(id);
    if (lesson) setParams((p) => ({ ...p, ...lessonParams(template, lesson) }));
  };
  const send = () => {
    const parsed = threadTemplateSchema.safeParse({ key: template.key, params: sendable });
    if (unfilled || !parsed.success || lessonMissing) {
      setMissing(true);
      return;
    }
    const { key, params: clean } = parsed.data;
    // The thread row shows what the API stores for a template row: the rendered body, no footer.
    const preview = renderTemplateBody(template.body_ar, clean);
    onSend({ kind: 'template', key, params: clean, preview, ...(lessonId ? { lessonId } : {}) });
  };
  const error = lessonMissing ? t.inbox.composer.pickLesson : t.common.required;
  const free = freeTextSlot(template.key);
  const fields = positions.map((slot, i) => {
    const name = template.params[i] ?? '';
    const label = NAMES[name] ?? t.inbox.composer.param.replace('{n}', slot);
    return { slot, label, editable: !LESSON_TIME_PARAMS.includes(name), value: params[slot] ?? '' };
  });
  const lessonItems = lessons.map((l) => ({
    value: l.id,
    label: whenIn(new Date(l.starts_at), l.tz, cycle),
  }));
  const state = { lessonItems, params, lessonId, missing, error, fields, free, sendable };
  return { ...state, withButton, withLesson, set, pick, send };
}
