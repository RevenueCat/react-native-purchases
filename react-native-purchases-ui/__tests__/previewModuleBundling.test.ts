// The preview implementation (and with it the web SDK, `@revenuecat/purchases-js-hybrid-mappings`)
// must only be required where Preview API Mode can be used: on web, and in development (Expo Go / Rork Sandbox).
// Metro inlines `Platform.OS` and `__DEV__` in production bundles and removes the unused `require()`.
// See: https://github.com/RevenueCat/react-native-purchases/issues/1643

describe("preview module loading", () => {
  const originalDev = (global as any).__DEV__;
  let previewModuleFactory: jest.Mock;

  function loadRevenueCatUI({ dev, os }: { dev: boolean; os: string }) {
    jest.resetModules();
    (global as any).__DEV__ = dev;
    jest.doMock("react-native", () => ({
      NativeModules: {},
      NativeEventEmitter: jest.fn(),
      Platform: { OS: os },
      UIManager: { getViewManagerConfig: () => null },
      requireNativeComponent: jest.fn(),
      View: "View",
      ScrollView: "ScrollView",
    }));
    jest.doMock("../src/preview/previewComponents", () => ({
      PreviewPaywall: () => null,
      PreviewCustomerCenter: () => null,
    }));
    previewModuleFactory = jest.fn(() => ({
      previewNativeModuleRNPaywalls: {},
      previewNativeModuleRNCustomerCenter: {},
    }));
    jest.doMock("../src/preview/nativeModules", previewModuleFactory);
    return require("../src/index").default;
  }

  afterEach(() => {
    (global as any).__DEV__ = originalDev;
    jest.dontMock("react-native");
    jest.dontMock("../src/preview/previewComponents");
    jest.dontMock("../src/preview/nativeModules");
  });

  it("is not required in production iOS/Android bundles", () => {
    loadRevenueCatUI({ dev: false, os: "ios" });
    expect(previewModuleFactory).not.toHaveBeenCalled();

    loadRevenueCatUI({ dev: false, os: "android" });
    expect(previewModuleFactory).not.toHaveBeenCalled();
  });

  it("is required in development, for Expo Go and Rork Sandbox", () => {
    loadRevenueCatUI({ dev: true, os: "ios" });
    expect(previewModuleFactory).toHaveBeenCalled();
  });

  it("is required on web", () => {
    loadRevenueCatUI({ dev: false, os: "web" });
    expect(previewModuleFactory).toHaveBeenCalled();
  });
});
