import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';
import { useListedDraft } from '@/features/teaching/booking/wizard-draft';
import { TeacherStep } from '@/features/teaching/booking/steps/slots/TeacherStep';

interface Shown {
  draft?: Partial<BookingDraft>;
  hint?: BookHint;
}

/** The step over a draft that takes its patches, as the wizard does. */
export function showStep({ draft = {}, hint }: Shown) {
  const seen: { draft: BookingDraft } = { draft: { ...emptyDraft(), ...draft } };
  function Host() {
    const [value, setValue] = useState(seen.draft);
    const draft = useListedDraft(value);
    seen.draft = draft;
    const patch = (change: Partial<BookingDraft>) => setValue((d) => ({ ...d, ...change }));
    return <TeacherStep draft={draft} hint={hint ?? null} onChange={patch} />;
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Host />
    </QueryClientProvider>,
  );
  return seen;
}
