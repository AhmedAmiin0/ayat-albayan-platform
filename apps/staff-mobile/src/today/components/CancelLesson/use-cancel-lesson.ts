import type { CancelBy } from '@ab/schedule';
import { useState } from 'react';
import { cancelRequest } from './cancel-lesson.helpers';
import type { CancelLessonProps, CancelScope } from './CancelLesson.types';

export function useCancelLesson({ onSubmit }: Pick<CancelLessonProps, 'onSubmit'>) {
  const [scope, setScope] = useState<CancelScope>('one');
  const [by, setBy] = useState<CancelBy | ''>('');
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const request = cancelRequest({ scope, by, reason });
  const submit = () => {
    setTried(true);
    if (request) onSubmit(request);
  };
  const missing = tried && request === null;
  return { scope, setScope, by, setBy, reason, setReason, missing, submit };
}
