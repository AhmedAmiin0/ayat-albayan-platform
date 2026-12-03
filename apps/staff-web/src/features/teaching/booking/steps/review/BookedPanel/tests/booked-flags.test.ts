import type { BookingResult } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import type { InvoiceView } from '@/features/teaching/booking/draft/contract';
import {
  canRecordPayment,
  firstLesson,
  hasInvoice,
  paymentTarget,
} from '@/features/teaching/booking/steps/review/BookedPanel/booked-flags';

const INVOICE: InvoiceView = {
  id: '6f1c0a2e-1b2c-4d3e-8f4a-5b6c7d8e9f0a',
  rule_id: null,
  kind: 'package',
  mime: 'image/png',
  size_bytes: 10,
  source: 'upload',
  created_at: '2026-10-01T10:00:00.000Z',
  students: [],
};
const STUDENT = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
const DONE = { subscribed: true, paid: false };

const lessonAt = (id: string, at: string) => ({ id, starts_at: at, ends_at: at });
const booked = (lessons: BookingResult['lessons']): BookingResult => ({
  rule_id: 'r-1',
  invoice_id: null,
  student_ids: ['s-1'],
  guardian_ids: ['g-1'],
  lessons,
  message_ids: [],
});

describe('firstLesson', () => {
  it('picks the earliest lesson and its week in the viewer zone', () => {
    const result = booked([
      lessonAt('b', '2026-10-08T14:00:00.000Z'),
      lessonAt('a', '2026-10-04T14:00:00.000Z'),
    ]);
    const { first, week } = firstLesson(result, 'Africa/Cairo');
    expect(first?.id).toBe('a');
    expect(week).toBe('2026-10-03');
  });

  it('has no week without lessons', () => {
    expect(firstLesson(booked([]), 'Africa/Cairo')).toEqual({
      first: undefined,
      week: undefined,
    });
  });
});

describe('hasInvoice', () => {
  it('is true for an admin package or makeup', () => {
    expect(hasInvoice('package', false)).toBe(true);
    expect(hasInvoice('makeup', false)).toBe(true);
  });

  it('is false for a trial, an unknown kind or the assistant', () => {
    expect(hasInvoice('trial', false)).toBe(false);
    expect(hasInvoice(undefined, false)).toBe(false);
    expect(hasInvoice('package', true)).toBe(false);
  });
});

describe('canRecordPayment', () => {
  const pay = { invoice: INVOICE, student: STUDENT };

  it('is true for a subscribed, unpaid package with its invoice', () => {
    expect(canRecordPayment('package', DONE, pay)).toBe(true);
  });

  it('is false before the subscription, after the payment or for a makeup', () => {
    expect(canRecordPayment('package', { ...DONE, subscribed: false }, pay)).toBe(false);
    expect(canRecordPayment('package', { ...DONE, paid: true }, pay)).toBe(false);
    expect(canRecordPayment('makeup', DONE, pay)).toBe(false);
  });

  it('is false without an invoice or a student', () => {
    expect(canRecordPayment('package', DONE, { ...pay, invoice: undefined })).toBe(false);
    expect(canRecordPayment('package', DONE, { ...pay, student: null })).toBe(false);
  });
});

describe('paymentTarget', () => {
  it('names the invoice and student while open', () => {
    expect(paymentTarget(true, INVOICE, STUDENT)).toEqual({
      invoiceId: INVOICE.id,
      student: STUDENT,
    });
  });

  it('is null while closed or missing a part', () => {
    expect(paymentTarget(false, INVOICE, STUDENT)).toBeNull();
    expect(paymentTarget(true, undefined, STUDENT)).toBeNull();
    expect(paymentTarget(true, INVOICE, undefined)).toBeNull();
  });
});
