import { useRef, useState } from 'react';
import {
  lessonValues,
  type ParamValues,
} from '@/features/messaging/inbox/composer/lib/template-params';
import { fillValues } from './template-composer-rules';
import type { TemplatePickInput, TemplatePickState } from './TemplateComposer.types';

export function useTemplatePick({ approved, lessons, fill }: TemplatePickInput): TemplatePickState {
  const { first } = fill;
  const [key, setKey] = useState(first?.key ?? '');
  const [lessonId, setLessonId] = useState('');
  const [values, setValues] = useState<ParamValues>(() => (first ? fillValues(first, fill) : {}));
  const [tried, setTried] = useState(false);
  const requestId = useRef(crypto.randomUUID());
  const tpl = approved.find((x) => x.key === key);
  const pick = (next: string) => {
    const chosen = approved.find((x) => x.key === next);
    setKey(next);
    setLessonId('');
    setValues(chosen ? fillValues(chosen, fill) : {});
    setTried(false);
    requestId.current = crypto.randomUUID();
  };
  const pickLesson = (id: string) => {
    const lesson = lessons.find((l) => l.id === id);
    setLessonId(id);
    if (tpl && lesson) setValues({ ...values, ...lessonValues(tpl, lesson) });
  };
  return {
    key,
    tpl,
    lessonId,
    values,
    setValues,
    tried,
    setTried,
    requestId: () => requestId.current,
    pick,
    pickLesson,
  };
}
