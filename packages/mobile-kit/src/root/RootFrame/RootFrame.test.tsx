import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { t } from '../../lib/i18n/i18n';
import { AppText } from '../../ui/primitives/AppText';
import { RootFrame } from './RootFrame';

const cover: { view: 'open' | 'maintenance'; outdated: boolean } = {
  view: 'open',
  outdated: false,
};
jest.mock('../use-maintenance', () => ({
  useMaintenance: () => ({ view: cover.view, checking: false, retry: jest.fn() }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

jest.mock('../force-update/use-outdated-build', () => ({
  useOutdatedBuild: () => cover.outdated,
}));

afterEach(() => {
  cover.view = 'open';
  cover.outdated = false;
});

async function open(ready: boolean) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={new QueryClient()}>
        <RootFrame ready={ready} fontsLoaded>
          <AppText>الشاشة</AppText>
        </RootFrame>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

test('ready and open: the stack mounts and a screen reader reaches it', async () => {
  await open(true);
  expect(screen.getByText('الشاشة')).toBeOnTheScreen();
  expect(screen.queryByTestId('maintenance-screen')).toBeNull();
});

test('not ready: the stack is not mounted yet', async () => {
  await open(false);
  expect(screen.queryByText('الشاشة')).toBeNull();
});

test('under maintenance: the cover lies over a mounted stack hidden from screen readers', async () => {
  cover.view = 'maintenance';
  await open(true);
  expect(screen.getByTestId('maintenance-screen')).toBeOnTheScreen();
  expect(screen.getByText('الشاشة', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByText('الشاشة')).toBeNull();
});

test('an outdated build: the update cover wins over maintenance, with the store button', async () => {
  cover.view = 'maintenance';
  cover.outdated = true;
  await open(true);
  expect(screen.getByRole('header', { name: t.maintenance.update.title })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: t.maintenance.updateButton })).toBeOnTheScreen();
  expect(screen.queryByText('الشاشة')).toBeNull();
});
