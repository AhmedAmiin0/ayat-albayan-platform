import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { MockCall } from '@ab/testing/mock-call';
import { ASSISTANT, STATEMENT } from '@/features/people/assistants/fixtures';
import { StatementsPanel } from '@/features/people/assistants/statements/StatementsPanel';

const ALL = { write: true, approve: true };
const B = { ...ASSISTANT, id: 'a2', name: 'Assistant B' };

export function renderPanel(api: MockCall, rows = [STATEMENT], can = ALL) {
  api.onRead(() => rows);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StatementsPanel assistants={[ASSISTANT, B]} can={can} />
    </QueryClientProvider>,
  );
}
