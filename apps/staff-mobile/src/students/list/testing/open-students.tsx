import { QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { AppText } from '@ab/mobile-kit';
import { StudentsScreen } from '@/students/screens/StudentsScreen';
import { createTestQueryClient } from '@/test/query';

const stub = (label: string) => () => <AppText>{label}</AppText>;

/** The students' tab at `url` under the real router; the answer reads the path on screen. */
export async function openStudents(url = '/students', client = createTestQueryClient()) {
  const Layout = () => (
    <QueryClientProvider client={client}>
      <Slot />
    </QueryClientProvider>
  );
  const app = {
    _layout: Layout,
    'students/index': StudentsScreen,
    'students/[id]': stub('student-file'),
    'more/index': stub('more-list'),
  };
  const pending = renderRouter(app, { initialUrl: url });
  await pending;
  return () => pending.getPathname();
}
