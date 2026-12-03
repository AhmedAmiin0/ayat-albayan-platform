import { describe, expect, it } from 'vitest';
import {
  feedbackBody,
  typedPhone,
} from '@/features/teaching/feedback/public/FeedbackForm/feedback-body';
import type { FeedbackAnswers } from '@/features/teaching/feedback/public/FeedbackForm/FeedbackForm.types';

const FULL: FeedbackAnswers = { rating: 5, recommend: 'yes', note: '', phone: '' };

describe('typedPhone', () => {
  it('treats an empty box as no phone', () => {
    expect(typedPhone('   ')).toBeNull();
  });

  it('normalises a typed number', () => {
    expect(typedPhone('+966 50 000 0000')).toMatchObject({ ok: true, e164: '+966500000000' });
  });

  it('marks a wrong number', () => {
    expect(typedPhone('12')).toMatchObject({ ok: false });
  });
});

describe('feedbackBody', () => {
  it('sends only rating and recommend when nothing else was typed', () => {
    expect(feedbackBody(FULL)).toEqual({ rating: 5, recommend: 'yes' });
  });

  it('adds the trimmed note and the E.164 phone', () => {
    const body = feedbackBody({ ...FULL, note: '  شكرا  ', phone: '+966 50 000 0000' });
    expect(body).toEqual({
      rating: 5,
      recommend: 'yes',
      note: 'شكرا',
      contactPhone: '+966500000000',
    });
  });

  it('is null while a required answer is missing', () => {
    expect(feedbackBody({ ...FULL, rating: null })).toBeNull();
    expect(feedbackBody({ ...FULL, recommend: null })).toBeNull();
  });

  it('is null while the phone is wrong', () => {
    expect(feedbackBody({ ...FULL, phone: '12' })).toBeNull();
  });
});
