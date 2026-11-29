import { versionLine } from '../app-version';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '0.8.0' } },
}));

test('the family footer line: «الإصدار 0.8.0»', () => {
  expect(versionLine()).toBe('الإصدار 0.8.0');
});
