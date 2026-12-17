//
//  presentCustomerCenterPreview.test.ts
//  react-native-purchases-ui
//
//  Created by Antonio Pallares.
//  Copyright © 2026 RevenueCat. All rights reserved.
//

jest.mock('react-native', () => ({
  NativeModules: {},
  NativeEventEmitter: jest.fn(),
  Platform: { OS: 'web' },
  UIManager: { getViewManagerConfig: () => null },
  requireNativeComponent: jest.fn(),
  View: 'View',
  ScrollView: 'ScrollView',
}));
jest.mock('../src/utils/environment', () => ({ shouldUsePreviewAPIMode: () => true }));
jest.mock('@revenuecat/purchases-js-hybrid-mappings', () => ({ PurchasesCommon: {} }));
jest.mock('../src/preview/previewComponents', () => ({ PreviewPaywall: () => null, PreviewCustomerCenter: () => null }));

import RevenueCatUI from '../src/index';

describe('presentCustomerCenter in preview mode', () => {
  it('returns a promise without callbacks', async () => {
    await expect(RevenueCatUI.presentCustomerCenter()).resolves.toBeUndefined();
  });

  it('returns a promise with callbacks', async () => {
    await expect(RevenueCatUI.presentCustomerCenter({ callbacks: { onRestoreStarted: jest.fn() } }))
      .resolves.toBeUndefined();
  });
});
