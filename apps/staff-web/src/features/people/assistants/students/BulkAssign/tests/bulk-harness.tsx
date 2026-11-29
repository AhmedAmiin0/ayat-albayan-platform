import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { ASSISTANT, termsRowOf } from '@/features/people/assistants/fixtures';
import type { StudentPick } from '@/features/people/assistants/students/use-student-pick';
import { BulkAssign } from '@/features/people/assistants/students/BulkAssign';

export const assistantRows = () => [termsRowOf(ASSISTANT)];

export function pickOf(ids: string[], enabled = true): StudentPick {
  return { enabled, ids, column: undefined, clear: vi.fn() };
}

export function mountBulk(pick: StudentPick, onDone: (message: string) => void = vi.fn()) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BulkAssign pick={pick} onDone={onDone} />
    </QueryClientProvider>,
  );
}
