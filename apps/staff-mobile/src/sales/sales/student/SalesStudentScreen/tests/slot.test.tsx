import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { details } from '@/sales/sales/student/fixtures';
import { SalesStudentScreen } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen';
import type { PackageLinkSlotProps } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen.types';
import { mockCall } from '@ab/testing/mock-call';

// The app's route fills the package link slot (it lives in sales-subscribe, not here).

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));

const Slot = ({ data, mine }: PackageLinkSlotProps) => (
  <Text>{`slot ${data.student.id} ${String(mine)}`}</Text>
);

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => details({ mine: true }));
});

test('the slot gets the file and whether the student is hers', async () => {
  const file = details({ mine: true });
  await renderWithQuery(<SalesStudentScreen packageLink={Slot} />, createTestQueryClient());
  expect(await screen.findByText(`slot ${file.student.id} true`)).toBeTruthy();
});

test('without a slot the screen shows no package link', async () => {
  await renderWithQuery(<SalesStudentScreen />, createTestQueryClient());
  await screen.findAllByText(details({ mine: true }).student.name);
  expect(screen.queryByText(/^slot /)).toBeNull();
});
