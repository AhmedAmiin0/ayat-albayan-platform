import { normalizePhone } from '@ab/core';
import type { FeedbackSubmit } from '@ab/shared';
import type { FeedbackAnswers } from './FeedbackForm.types';

type TypedPhone = ReturnType<typeof normalizePhone> | null;

/** The contact phone is optional: an empty box is no phone, not a wrong one. */
export function typedPhone(phone: string): TypedPhone {
  return phone.trim() ? normalizePhone(phone) : null;
}

function optionalParts(note: string, typed: TypedPhone) {
  const trimmed = note.trim();
  return {
    ...(trimmed ? { note: trimmed } : {}),
    ...(typed?.ok ? { contactPhone: typed.e164 } : {}),
  };
}

/** The body to send, or null while a required answer is missing or the phone is wrong. */
export function feedbackBody(answers: FeedbackAnswers): FeedbackSubmit | null {
  const { rating, recommend } = answers;
  const typed = typedPhone(answers.phone);
  if (!rating || !recommend || typed?.ok === false) return null;
  return { rating, recommend, ...optionalParts(answers.note, typed) };
}
