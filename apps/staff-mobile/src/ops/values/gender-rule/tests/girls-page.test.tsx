import { QueryClientProvider } from '@tanstack/react-query';
import { screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { mockCall } from '@ab/testing/mock-call';
import { AppText, t } from '@ab/mobile-kit';
import {
  changeName,
  G,
  pick,
  press,
  saves,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen';
import { createTestQueryClient } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

test('«اعرض الطالبات» opens the students with the filter on and every kind (R-OPEN-02)', async () => {
  serveValues(mockApi, { on: false });
  saves(mockApi, { on: true, girls_with_man: 3 });
  const client = createTestQueryClient();
  const app = {
    _layout: () => (
      <QueryClientProvider client={client}>
        <Slot />
      </QueryClientProvider>
    ),
    'more/values': ValuesScreen,
    'students/index': () => <AppText>students-list</AppText>,
  };
  const pending = renderRouter(app, { initialUrl: '/more/values' });
  await pending;
  await screen.findByRole('button', { name: changeName(G.menToo) });
  await press(changeName(G.menToo));
  await pick(G.onlyWomen);
  await press(t.common.save);
  await screen.findByText(t.settingsValues.savedNamed.replace('{name}', G.name));
  await press(G.showGirls);
  expect(await screen.findByText('students-list')).toBeTruthy();
  // No kind in the address: the page lists every kind of student.
  expect(pending.getPathnameWithParams()).toBe('/students?woman=needed');
});
