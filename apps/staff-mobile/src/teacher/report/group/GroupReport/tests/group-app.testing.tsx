import type { ReportFormResponse } from '@ab/shared';
import { formServer } from '@ab/shared/testing';
import { QueryClientProvider } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AppText, t } from '@ab/mobile-kit';
import type { mockCall } from '@ab/testing/mock-call';
import { createTestQueryClient } from '@/test/query';
import { ReportFormScreen } from '@/teacher/report/screens/ReportFormScreen';

// Test-only: the form over its list in a real stack, and an api that holds each report apart.

export const ME = { id: 't-abrar', display_name_ar: 'Abrar', tz: 'Africa/Cairo', students: [] };

/** The api's answers; the form's report ids name whose report is written. */
export function serveForm(api: ReturnType<typeof mockCall>, form: ReportFormResponse) {
  const server = formServer(form);
  api.onRead(({ path }) => Promise.resolve(path === '/teachers/me' ? ME : server.form()));
  api.onWrite((request) => Promise.resolve(server.write(request)));
}

/** `student`: the pressed row's, as in `?student=`; `ready`: a label of the opened form. */
export async function openForm(student?: string, ready: string = t.reports.group.label) {
  const client = createTestQueryClient();
  const routes = {
    _layout: () => (
      <QueryClientProvider client={client}>
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    ),
    'teacher/reports/index': () => <AppText>reports-list</AppText>,
    'teacher/reports/[lessonId]': ReportFormScreen,
  };
  const pending = renderRouter(routes, { initialUrl: '/teacher/reports' });
  await pending;
  const query = student ? `?student=${student}` : '';
  await act(async () => {
    router.push(`/teacher/reports/l-1${query}`);
    await Promise.resolve();
  });
  await screen.findByLabelText(ready);
  return {
    pathname: () => pending.getPathname(),
    readAgain: () => act(() => client.invalidateQueries()),
  };
}

export const student = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });
export const go = (name: string) => fireEvent.press(student(name));
export const back = () => fireEvent.press(screen.getByRole('button', { name: t.common.back }));
export const shown = (name: string) =>
  screen.queryByRole('header', { name: t.reports.entryFor.replace('{name}', name) });

const TEXTS = ['recited', 'newMemorization', 'revision', 'notes', 'homework'] as const;

/** Every required answer of the form on screen. */
export async function fillShown() {
  await fireEvent.press(screen.getByRole('radio', { name: t.enums.attendance.on_time }));
  for (const radio of screen.getAllByRole('radio', { name: t.enums.grade.excellent }))
    await fireEvent.press(radio);
  for (const key of TEXTS) {
    const box = screen.getAllByLabelText(t.reports[key]).find((n) => n.props.multiline);
    if (box) await fireEvent.changeText(box, 'done');
  }
}
