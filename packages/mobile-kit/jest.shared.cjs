// The jest setup both Expo apps and this package share (each app's jest.setup.cjs requires it
// first): RTL, the phone's language, AsyncStorage, a signed-out Supabase, a still connection store,
// no overrides refresh and a Riyadh viewer. Paths are this package's own modules, which the apps'
// code reaches through @ab/mobile-kit, so the mocks hold there too.
// Arabic RTL is the app's default (lib/locale reads the native flag), but jest-expo reports LTR.
// A test that needs English mocks this module again with isRTL: false.
jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: true });
  return { __esModule: true, default: { ...actual, isRTL: true, getConstants } };
});

// The phone's language (locale-switch: nothing saved follows it). jest-expo ships no ExpoLocalization
// mock, so without this the import could throw. An Arabic phone, like the RTL default above.
jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageTag: 'ar', languageCode: 'ar', textDirection: 'rtl' }]),
}));

// The query persister and Supabase auth write to AsyncStorage; jest has no native module for it.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// No real Supabase client in tests (it needs a key and starts timers): a signed-out stub.
// A test that needs a session overrides it with its own jest.mock('@ab/mobile-kit/lib/http/supabase', …).
jest.mock('./src/lib/http/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({ data: { session: null }, error: null })),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signInWithPassword: jest.fn(async () => ({ data: {}, error: null })),
      signOut: jest.fn(async () => ({ error: null })),
    },
    // Realtime (the calls' nudge, docs/28, and the inbox's live channel): a channel that never fires,
    // so the inbox keeps its polls.
    realtime: { setAuth: jest.fn(async () => undefined) },
    channel: jest.fn(() => {
      const channel = { on: jest.fn(() => channel), subscribe: jest.fn(() => channel) };
      return channel;
    }),
    removeChannel: jest.fn(async () => 'ok'),
  },
}));

// The root's maintenance probe would fetch every 10 s in every suite; its own test is real.
jest.mock('./src/root/use-maintenance', () => ({
  maintenanceQuery: { queryKey: ['maintenance'] },
  useMaintenance: () => ({ view: 'open', checking: false, retry: () => undefined }),
}));

// The force-update gate would fetch the public settings in every suite mounting the root.
jest.mock('./src/root/force-update/use-outdated-build', () => ({
  useOutdatedBuild: () => false,
}));

// The connection probe loop would call fetch (stealing a test's mocked responses) and flip TanStack's
// onlineManager: a still store here. The connectivity tests build their own with createConnectivity.
jest.mock('./src/lib/connectivity/connectivity', () => {
  const state = { status: 'online', since: null, attempt: 0, active: true, hiddenAt: null };
  return {
    connectivity: {
      getState: () => state,
      subscribe: () => () => undefined,
      reportFailure: jest.fn(),
      reportReached: jest.fn(),
      setActive: jest.fn(),
      probeNow: jest.fn(),
    },
  };
});

// The translation-overrides refresh would call the real API from every flow test: off here.
// lib/i18n-overrides.test.ts tests the real module (jest.unmock).
jest.mock('./src/lib/i18n/i18n-overrides', () => ({
  ...jest.requireActual('./src/lib/i18n/i18n-overrides'),
  refreshOverrides: jest.fn(async () => false),
}));

// Times on screen read in the viewer's zone (docs/34 §2): the person's tz, else the device's. The
// CI machine's zone must not change an expectation, so every suite starts as a Riyadh viewer on a
// Riyadh phone (a signed-in flow whose /auth/me has no tz falls back to the device's); a test that
// needs another viewer calls setViewerPersonTz itself and resets it after.
// '@ab/time' owns deviceTimeZone and '@ab/shared' still re-exports it: both read the one fake
// (src/testing/device-zone), so setDeviceZone moves the phone whichever path the code imports.
jest.mock('@ab/time', () => ({
  ...jest.requireActual('@ab/time'),
  deviceTimeZone: () => require('./src/testing/device-zone').deviceZone(),
}));
jest.mock('@ab/shared', () => ({
  ...jest.requireActual('@ab/shared'),
  deviceTimeZone: () => require('./src/testing/device-zone').deviceZone(),
}));
require('@ab/client-core').setViewerPersonTz('Asia/Riyadh');

// The biometric lock (src/biometric): a still store with no biometrics on the device, so the apps'
// screens render as without the feature (no lock, no switch, no offer) and tests that stub Supabase
// partially never reach its auth listener. The lock's own tests unmock it or reset the fake.
jest.mock('./src/biometric/core/bio-lock', () => {
  const { bioLockMock } = require('./src/testing/bio-lock');
  void bioLockMock.boot({ enabled: false, enrolled: false });
  return bioLockMock;
});

// jest-expo reports no OS version: an iOS 18 phone, the first whose @expo/ui field reports the
// caret (GrowingField). A test of another version sets its own.
Object.defineProperty(require('react-native').Platform, 'Version', {
  value: '18.0',
  configurable: true,
});

// @expo/ui's native views (SwiftUI / Jetpack Compose) have no jest module: stand-ins that carry
// their props (jest-expo-ui.cjs), so a test reads, types into and dismisses them.
jest.mock('@expo/ui', () => require('./jest-expo-ui.cjs').universal);
jest.mock('@expo/ui/swift-ui', () => require('./jest-expo-ui.cjs').swiftUi);
jest.mock('@expo/ui/swift-ui/modifiers', () => require('./jest-expo-ui.cjs').swiftUiModifiers);
jest.mock('@expo/ui/jetpack-compose', () => require('./jest-expo-ui.cjs').jetpackCompose);
jest.mock('@expo/ui/jetpack-compose/modifiers', () => require('./jest-expo-ui.cjs').composeModifiers);

// FlashList measures nothing in jest (zero layout = no rows): a 400×900 window and 100pt rows, as the
// library's own jestSetup (whose first mock, FlashList → RecyclerView, breaks on 2.0.2: not exported).
// A private dist path: re-check it when FlashList is upgraded.
jest.mock('@shopify/flash-list/dist/recyclerview/utils/measureLayout', () => {
  const actual = jest.requireActual('@shopify/flash-list/dist/recyclerview/utils/measureLayout');
  const window = () => ({ x: 0, y: 0, width: 400, height: 900 });
  return {
    ...actual,
    measureParentSize: jest.fn(window),
    measureFirstChildLayout: jest.fn(window),
    measureItemLayout: jest.fn(() => ({ x: 0, y: 0, width: 100, height: 100 })),
  };
});

// A native module: the library's own jest mock, but its KeyboardAvoidingView pads by the library's
// formula against a fake keyboard (src/testing/keyboard-fake), so a test sees a frame clear it.
jest.mock('react-native-keyboard-controller', () => ({
  ...require('react-native-keyboard-controller/jest'),
  KeyboardAvoidingView: require('./src/testing/keyboard-fake').FakeKeyboardAvoidingView,
}));

// The library's own 1 s for findBy and waitFor runs out on a busy CI machine: the 4 s of the web
// tests. From `pure`: the main entry needs jest's own globals, which are not there yet.
require('@testing-library/react-native/pure').configure({ asyncUtilTimeout: 4000 });
