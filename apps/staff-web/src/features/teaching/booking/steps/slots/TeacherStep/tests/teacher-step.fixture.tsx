import type { TeacherCard } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';
import { TeacherStep } from '@/features/teaching/booking/steps/slots/TeacherStep';
import { ABRAR } from '@/features/teaching/booking/wizard-fixture';

export const SARA = { id: 's-sara', name: 'سارة', code: 'AB-0001', gender: 'female' } as const;
export const ALI = { id: 's-ali', name: 'علي', code: 'AB-0002' } as const;

export const WOMAN = { ...ABRAR, id: 't-woman', display_name_ar: 'أبرار' };
export const SECOND = { ...ABRAR, id: 't-second', display_name_ar: 'هدى' };
export const MAN = { ...ABRAR, id: 't-man', display_name_ar: 'عمر', gender: 'male' as const };

export const cardsOf = <T extends object>(over: TeacherCard, ...options: T[]) =>
  options.map((option) => ({ ...option, ...over }));

interface Shown {
  draft?: Partial<BookingDraft>;
  hint?: BookHint;
}

/** The step over a draft that takes its patches, as the wizard does. */
export function showStep({ draft = {}, hint }: Shown) {
  const seen: { draft: BookingDraft } = { draft: { ...emptyDraft(), ...draft } };
  function Host() {
    const [value, setValue] = useState(seen.draft);
    seen.draft = value;
    const patch = (change: Partial<BookingDraft>) => setValue((d) => ({ ...d, ...change }));
    return <TeacherStep draft={value} hint={hint ?? null} onChange={patch} />;
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Host />
    </QueryClientProvider>,
  );
  return seen;
}
