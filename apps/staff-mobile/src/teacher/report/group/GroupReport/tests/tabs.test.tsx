import { Alert } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { router } from 'expo-router';
import { act, screen } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { openTabApp, tabApp, TabsLayout } from '@/test/nav/tab-app';
import { createTestQueryClient } from '@/test/query';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { ReportFormScreen } from '@/teacher/report/screens/ReportFormScreen';
import { serveForm } from './group-app.testing';

// The form inside the real tabs: a press on another tab leaves it without removing it.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const go = (href: string) =>
  act(async () => {
    router.navigate(href);
    await Promise.resolve();
  });
const answer = (label: string) =>
  act(async () => {
    const buttons = ask.mock.calls.at(-1)?.[2] ?? [];
    buttons.find((b) => b.text === label)?.onPress?.();
    await Promise.resolve();
  });

async function open(first: object, second: object) {
  ask.mockClear();
  serveForm(mockApi, withSibling(formResponse(first), second));
  const client = createTestQueryClient();
  const layout = () => (
    <QueryClientProvider client={client}>
      <TabsLayout />
    </QueryClientProvider>
  );
  const path = await openTabApp(tabApp(layout, ReportFormScreen), '/students/l-1');
  await screen.findByLabelText(g.label);
  return path;
}

test('another tab with one report missing: asks who; «write it now» comes back to the form', async () => {
  const path = await open(SENT_REPORT, {});
  await go('/more');
  expect(ask.mock.calls.map((c) => c.slice(0, 2))).toEqual([
    [g.leave.title.one, 'لم يُرسل بعد تقرير آية.'],
  ]);
  await answer(g.leave.stay.one);
  expect(path()).toBe('/students/l-1');
});

test('«later» stays on the other tab and is not asked on the next switch', async () => {
  const path = await open(SENT_REPORT, {});
  await go('/more');
  await answer(g.leave.leave);
  expect(path()).toBe('/more');
  await go('/students/l-1');
  await go('/more');
  expect(ask).toHaveBeenCalledTimes(1);
});

test.each([
  ['nothing sent', {}, {}],
  ['everything sent', SENT_REPORT, SENT_REPORT],
])('another tab with %s asks nothing', async (_when, first, second) => {
  await open(first, second);
  await go('/more');
  expect(ask).not.toHaveBeenCalled();
});
