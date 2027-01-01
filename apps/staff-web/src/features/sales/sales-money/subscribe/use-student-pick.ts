import type { SalesFamilyStudent } from '@ab/shared';
import { useState } from 'react';
import {
  INITIAL_PRICING,
  type PricingForm,
  usePricingBody,
} from '@/features/finance/subscriptions';
import type { StudentPickInput } from './SalesSubscribeStep.types';

const onlyId = (choices: readonly SalesFamilyStudent[]): string =>
  choices.length === 1 ? (choices[0]?.id ?? '') : '';

/** The student the package is for; a renewal reseeds the calculator from the student's last. */
export function useStudentPick({ students, picked, renew }: StudentPickInput) {
  // The child on the form stays offered: once booked, its own renewal takes it off the ones due.
  const offered = (...kept: (string | undefined)[]) =>
    renew ? students.filter((s) => s.renew_due || kept.includes(s.id)) : students;
  const seedOf = (id: string): PricingForm =>
    (renew ? students.find((s) => s.id === id)?.renewal : undefined) ?? INITIAL_PRICING;
  const [studentId, setStudentId] = useState(() => picked ?? onlyId(offered()));
  const [form, setForm] = useState<PricingForm>(() => seedOf(studentId));
  const pick = (id: string) => {
    setStudentId(id);
    setForm((f) => (renew ? seedOf(id) : f));
  };
  // One object per form: the quotes' debounce settles on it.
  const pricing = usePricingBody(form);
  /** The package to price and save; null until there is a student and a length. */
  const chosen = studentId && pricing ? { studentId, pricing } : null;
  const choices = offered(picked, studentId);
  return { choices, studentId, form, setForm, pick, pricing, chosen };
}
