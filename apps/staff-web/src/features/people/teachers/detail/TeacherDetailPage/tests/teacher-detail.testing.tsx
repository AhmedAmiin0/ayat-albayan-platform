import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import {
  TeacherDetailPage,
  type TeacherTab,
} from '@/features/people/teachers/detail/TeacherDetailPage';
import type { MockCall } from '@ab/testing/mock-call';
import { RESPONSES } from './teacher-detail.fixtures';

/** The route keeps the tab in ?tab=; here it is local state. */
function Harness() {
  const [tab, setTab] = useState<TeacherTab>('availability');
  return <TeacherDetailPage teacherId="t1" tab={tab} onTab={setTab} />;
}

export function renderPage(mockApi: MockCall) {
  mockApi.onRead(({ path }) => Promise.resolve(RESPONSES[path]));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness />
    </QueryClientProvider>,
  );
}
