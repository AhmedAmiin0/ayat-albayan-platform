import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type SubmitEvent } from 'react';
import type { FeedbackRating } from '@ab/catalog';
import { publicProblem, submitFeedback } from '@/features/teaching/feedback/api';
import type { FeedbackRecommend } from '@/features/teaching/feedback/types';
import { feedbackBody, typedPhone } from './feedback-body';
import { PROBLEM_TEXT } from './feedback-texts';
import type { FeedbackFormProps } from './FeedbackForm.types';

function useSend(onDone: FeedbackFormProps['onDone']) {
  return useMutation({
    mutationFn: submitFeedback,
    onSuccess: () => onDone('sent'),
    onError: (e) => {
      const problem = publicProblem(e);
      if (problem !== 'failed' && problem !== 'too_many') onDone(problem);
    },
  });
}

export function useFeedbackForm({ token, form, onDone }: FeedbackFormProps) {
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [recommend, setRecommend] = useState<FeedbackRecommend | null>(null);
  const [note, setNote] = useState('');
  const [phone, setPhone] = useState(form.contactPhone);
  const [tried, setTried] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  const send = useSend(onDone);
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    const body = feedbackBody({ rating, recommend, note, phone });
    if (body) {
      send.mutate({ token, body });
      return;
    }
    queueMicrotask(() =>
      ref.current?.querySelector<HTMLElement>('[aria-invalid] input, input[aria-invalid]')?.focus(),
    );
  };
  return {
    ref,
    answers: { rating, recommend, note, phone },
    set: { rating: setRating, recommend: setRecommend, note: setNote, phone: setPhone },
    missingRating: tried && !rating,
    missingRecommend: tried && !recommend,
    badPhone: tried && typedPhone(phone)?.ok === false,
    problemText: send.isError ? PROBLEM_TEXT[publicProblem(send.error)] : null,
    pending: send.isPending,
    onSubmit,
  };
}
