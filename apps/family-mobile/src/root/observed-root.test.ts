import { render } from '@testing-library/react-native';
import { Observe, ObserveRoot } from 'expo-observe';
import { createElement } from 'react';
import Layout, { ErrorBoundary } from '../../app/_layout';
import { CrashScreen } from '@ab/mobile-kit';
import { FamilyRootLayout } from './FamilyRootLayout';

const configure = jest.mocked(Observe.configure);
const wrap = jest.mocked(ObserveRoot.wrap);
const ROUTE_PARAMS = ['id', 'student', 'rec', 'direct', 'm', 's'];

test('observe is configured once: nothing dispatched, every route param filtered', () => {
  expect(configure).toHaveBeenCalledTimes(1);
  expect(configure).toHaveBeenCalledWith({
    dispatchingEnabled: false,
    integrations: { 'expo-router': { filteredParams: ROUTE_PARAMS } },
  });
});

test('observe is configured before the root layout is wrapped', () => {
  const [configured] = configure.mock.invocationCallOrder;
  const [wrapped] = wrap.mock.invocationCallOrder;
  expect(configured).toBeLessThan(wrapped ?? 0);
});

test('the root route is the family layout wrapped by the observe root, crash screen kept', () => {
  expect(wrap).toHaveBeenCalledTimes(1);
  expect(wrap).toHaveBeenCalledWith(FamilyRootLayout);
  expect(Layout).toBe(wrap.mock.results[0]?.value);
  expect(ErrorBoundary).toBe(CrashScreen);
});

test('a render error the crash screen catches goes to observe once', async () => {
  const error = new Error('render');
  await render(createElement(CrashScreen, { error, retry: jest.fn(async () => undefined) }));
  expect(jest.mocked(Observe.reportError)).toHaveBeenCalledTimes(1);
  expect(jest.mocked(Observe.reportError)).toHaveBeenCalledWith(error);
});
