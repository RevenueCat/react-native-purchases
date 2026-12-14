// Exercise the real environment detector through the public package entry point.
const mockCheckpoint = jest.fn();
const mockAddListener = jest.fn(() => ({ remove: jest.fn() }));
const mockNativeModules: Record<string, unknown> = {};
const mockPlatform = { OS: 'ios', Version: '18.0' };

jest.mock('react-native', () => ({
  NativeModules: mockNativeModules,
  Platform: mockPlatform,
  NativeEventEmitter: class { addListener = mockAddListener; },
  UIManager: { getViewManagerConfig: () => null },
}));
jest.mock('../src/preview/nativeModules', () => ({ previewNativeModuleRNPaywalls: {}, previewNativeModuleRNCustomerCenter: {} }));
jest.mock('../src/preview/previewComponents', () => ({ PreviewPaywall: () => null, PreviewCustomerCenter: () => null }));

import RevenueCatUI, { checkpoint, setPaywallPresenter } from '../src/index';

beforeEach(() => {
  for (const key of Object.keys(mockNativeModules)) delete mockNativeModules[key];
  Object.assign(mockNativeModules, {
    RNCheckpoints: { checkpoint: mockCheckpoint, detachErrorDialogFactory: jest.fn() },
    RNPaywalls: {}, RNCustomerCenter: {},
  });
  mockPlatform.OS = 'ios';
  mockPlatform.Version = '18.0';
  globalThis.expo = { modules: {} };
  setPaywallPresenter(null);
  jest.clearAllMocks();
});

it('keeps the default and named exports identical', () => {
  expect(RevenueCatUI.checkpoint).toBe(checkpoint);
  expect(RevenueCatUI.setPaywallPresenter).toBe(setPaywallPresenter);
});

it.each(['ios', 'android'])('supports an Expo native development build on %s', platform => {
  mockPlatform.OS = platform;
  // Native UI modules distinguish a development build from Expo Go.
  globalThis.expo = { modules: { ExpoGo: true } };
  const remove = RevenueCatUI.checkpoint('upgrade', jest.fn());
  expect(mockCheckpoint).toHaveBeenCalledTimes(1);
  expect(mockAddListener).toHaveBeenCalled();
  remove();
});

it.each(['Expo Go', 'Rork Sandbox', 'Web', 'missing bridge', 'iOS 14'])(
  'rejects %s before registering listeners or invoking native code', environment => {
    if (environment === 'Expo Go') {
      delete mockNativeModules.RNPaywalls;
      delete mockNativeModules.RNCustomerCenter;
      globalThis.expo = { modules: { ExpoGo: true } };
    }
    if (environment === 'Rork Sandbox') mockNativeModules.RorkSandbox = {};
    if (environment === 'Web') mockPlatform.OS = 'web';
    if (environment === 'missing bridge') delete mockNativeModules.RNCheckpoints;
    if (environment === 'iOS 14') mockPlatform.Version = '14.0';
    // Presenter registration is JS-only and does not change checkpoint availability.
    RevenueCatUI.setPaywallPresenter(jest.fn());
    expect(() => RevenueCatUI.checkpoint('upgrade', jest.fn())).toThrow();
    expect(mockAddListener).not.toHaveBeenCalled();
    expect(mockCheckpoint).not.toHaveBeenCalled();
  },
);
