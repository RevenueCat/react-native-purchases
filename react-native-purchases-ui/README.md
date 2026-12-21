<h3 align="center">😻 In-App Subscriptions Made Easy 😻</h3>

[![License](https://img.shields.io/cocoapods/l/RevenueCat.svg?style=flat)](http://cocoapods.org/pods/RevenueCat)

RevenueCat is a powerful, reliable, and free-to-use in-app purchase server with cross-platform support. Our open-source framework provides a backend and a wrapper around StoreKit and Google Play Billing to make implementing in-app purchases and subscriptions easy.

Whether you are building a new app or already have millions of customers, you can use RevenueCat to:

* Fetch products, make purchases, and check subscription status with our [native SDKs](https://docs.revenuecat.com/docs/installation).
* Host and [configure products](https://docs.revenuecat.com/docs/entitlements) remotely from our dashboard.
* Analyze the most important metrics for your app business [in one place](https://docs.revenuecat.com/docs/charts).
* See customer transaction histories, chart lifetime value, and [grant promotional subscriptions](https://docs.revenuecat.com/docs/customers).
* Get notified of real-time events through [webhooks](https://docs.revenuecat.com/docs/webhooks).
* Send enriched purchase events to analytics and attribution tools with our easy integrations.

Sign up to [get started for free](https://app.revenuecat.com/signup).

---

## React Native Purchases UI

React Native Purchases UI are the UI components for the [RevenueCat](https://www.revenuecat.com/) subscription and purchase tracking system. It allows you to present paywalls in your React Native application, which you can further customize through the RevenueCat dashboard. 

## Installation

Expo supports in-app payments and is compatible with `react-native-purchases-ui`. You can install this package in an non-development build using the Expo Go app. In this case, `react-native-purchases-ui` will run in a Preview API mode, as it requires some native modules that are not available in Expo Go. All the listed APIs below are available but have no effect. 

[Creating a development build](https://docs.expo.dev/get-started/set-up-your-environment/?mode=development-build) of the app will allow you to test the real behavior of RevenueCat SDK.


---

### 📱 Paywall Presentation Options

RevenueCat provides multiple ways to display paywalls in your app, depending on your use case:

#### 1. `RevenueCatUI.presentPaywall()`

Presents the current offering’s paywall modally.

```tsx
import RevenueCatUI, { PAYWALL_RESULT } from "react-native-purchases-ui";

async function presentPaywall(): Promise<boolean> {
  const paywallResult: PAYWALL_RESULT = await RevenueCatUI.presentPaywall();

  switch (paywallResult) {
    case PAYWALL_RESULT.NOT_PRESENTED:
    case PAYWALL_RESULT.ERROR:
    case PAYWALL_RESULT.CANCELLED:
      return false;
    case PAYWALL_RESULT.PURCHASED:
    case PAYWALL_RESULT.RESTORED:
      return true;
    default:
      return false;
  }
}
```


Optionally, pass an offering object to display a specific offering:

```tsx
await RevenueCatUI.presentPaywall({ offering });
```

#### 2. RevenueCatUI.presentPaywallIfNeeded()

Displays the paywall **only if the required entitlement is not unlocked** (useful for gating access).

```tsx
const result = await RevenueCatUI.presentPaywallIfNeeded({
  requiredEntitlementIdentifier: "pro"
});
```

With a specific offering:

```tsx
await RevenueCatUI.presentPaywallIfNeeded({
  offering,
  requiredEntitlementIdentifier: "pro"
});
```

#### 3. <RevenueCatUI.Paywall /> Component

This approach provides manual control over when and how the paywall is rendered in your component tree.

**Displaying the Current Offering**

```tsx
import React from 'react';
import { View } from 'react-native';
import RevenueCatUI from 'react-native-purchases-ui';

return (
  <View style={{ flex: 1 }}>
    <RevenueCatUI.Paywall 
      onDismiss={() => {
        // Dismiss the paywall, i.e. remove the view, navigate to another screen, etc.
        // Will be called when the close button is pressed (if enabled) or when a purchase succeeds.
      }}
    />
  </View>
);
```

**Displaying a Specific Offering**

```tsx
import React from 'react';
import { View } from 'react-native';
import RevenueCatUI from 'react-native-purchases-ui';

return (
  <View style={{ flex: 1 }}>
    <RevenueCatUI.Paywall
      options={{
        offering: offering // Optional Offering object obtained through getOfferings
      }}
      onRestoreCompleted={({ customerInfo }: { customerInfo: CustomerInfo }) => {
        // Optional listener. Called when a restore has been completed.
        // This may be called even if no entitlements have been granted.
      }}
      onDismiss={() => {
        // Dismiss the paywall, i.e. remove the view, navigate to another screen, etc.
        // Will be called when the close button is pressed (if enabled) or when a purchase succeeds.
      }}
    />
  </View>
);
```

Listeners
The `<Paywall />` component supports the following lifecycle listeners:
- onPurchaseStarted
- onPurchaseCompleted
- onPurchaseError
- onPurchaseCancelled
- onRestoreStarted
- onRestoreCompleted
- onRestoreError
- onDismiss

Use these callbacks to respond to user actions such as purchase initiation, completion, dismissal, and error handling.

### Checkpoints (Experimental)

> **Experimental:** The checkpoints API is experimental and may change or be removed in a future release without a major version bump.

Checkpoints require iOS 15+ or Android and a native development build. Configure Purchases
before calling a checkpoint.

```tsx
import RevenueCatUI, { CustomVariableValue, FLOW_PRESENTATION_MODE } from 'react-native-purchases-ui';

const removeCallback = RevenueCatUI.checkpoint('upgrade', result => {
  // Continue to the next screen here. The native SDK decides when the checkpoint passes.
  console.log(result.customer, result.flow?.obtainedEntitlements, result.flow?.obtainedProducts);
}, {
  customVariables: { level: CustomVariableValue.number(12) },
  presentationMode: FLOW_PRESENTATION_MODE.MODAL_SHEET,
});

// Remove the callback when its screen unmounts. This does not dismiss native UI.
// removeCallback();
```

The callback is called at most once, only when the checkpoint passes. `result.flow` is `null`
when there was nothing to present, such as an unconfigured identifier or no matching rule.
Backing out, a blocking failure, or another checkpoint owning presentation does not invoke
the callback. Treat a checkpoint as a callback rather than a pending operation to await.
The SDK handles error presentation.

Use the named `hasEntitlement` helper to check for an exact, case-sensitive entitlement identifier
in the result's customer snapshot. This includes access held before the checkpoint and access
acquired during it. Inactive or missing entitlements return `false`, even if they appear in
`result.flow.obtainedEntitlements`. The helper does not refresh customer information.

```tsx
import { checkpoint, hasEntitlement } from 'react-native-purchases-ui';

checkpoint('upgrade', result => {
  if (hasEntitlement(result, 'premium')) {
    // Continue to premium content.
  }
});
```

#### Customizing the error dialog

When something goes wrong during a checkpoint, the native SDK shows an error dialog. Register a
`CheckpointErrorDialogFactory` with `RevenueCatUI.setErrorDialogFactory` to choose custom content,
the SDK's default dialog, or no dialog. The factory receives the error's kind, code, and message.
The SDK presents any resulting dialog.

```tsx
RevenueCatUI.setErrorDialogFactory(error => {
  if (error.kind === 'flowResultSyncFailed') {
    return {
      type: 'show',
      dialog: {
        message: 'We could not confirm your purchase. Please try again.',
        primaryButtonTitle: 'OK',
      },
    };
  }
  return { type: 'useDefault' };
});

RevenueCatUI.checkpoint('upgrade', onPassed);
```

Omit `errorDialogFactory` or pass `undefined` to inherit the global factory. Pass a function to
override it for one call. Return `{ type: 'useDefault' }` from that function to show the SDK dialog
for that call.

```tsx
RevenueCatUI.checkpoint('upgrade', onPassed, {
  errorDialogFactory: () => ({ type: 'useDefault' }),
});
```

Call `RevenueCatUI.setErrorDialogFactory(null)` to clear the global factory.

`CheckpointErrorDialogOutcome` has three cases:

- `{ type: 'show', dialog: { message, primaryButtonTitle } }` shows custom content. Both strings must be non-empty.
- `{ type: 'useDefault' }` shows the SDK's localized dialog.
- `{ type: 'suppress' }` skips the dialog and continues as if the user had acknowledged it.

`error.kind` is `flowCouldNotBeShown`, `flowActionFailed`, or `flowResultSyncFailed`.
`error.code` is numeric and `error.message` contains the error description.

The factory may return a promise, which the SDK waits to settle. If it never settles, error handling
stays pending. If it throws, rejects, or returns an invalid outcome, the SDK shows its default dialog.
Calling the function returned by `checkpoint` detaches the factory and resolves pending requests with
that dialog. Without a factory, error requests aren’t sent to JavaScript.

#### Custom checkpoint paywall presentation

Register a global presenter to show checkpoint-selected offerings with app-owned UI. A per-checkpoint
`paywallPresenter` overrides the global handler. The handler receives the resolved offering and must call its
completion when the presentation ends, using the same `CONTINUED`, `CLOSED`, or `NAVIGATED_BACK` outcomes as the
native SDKs.

Omit `paywallPresenter` or pass `undefined` to use the global default. Pass `null` to use the SDK's native
presenter for one checkpoint, even when a global custom presenter is set. Changes to the global presenter
affect future checkpoint calls; existing calls keep the presenter selected when they were created.

```tsx
import RevenueCatUI, {
  PAYWALL_PRESENTATION_RESULT,
  type PaywallPresenter,
} from 'react-native-purchases-ui';

const presenter: PaywallPresenter = (params, complete) => {
  // Present params.offering with app-owned UI.
  // `CONTINUED` and `CLOSED` let the checkpoint continue after purchase sync.
  complete(PAYWALL_PRESENTATION_RESULT.CONTINUED);
};

RevenueCatUI.setPaywallPresenter(presenter);

RevenueCatUI.checkpoint('upgrade', () => {}, {
  paywallPresenter: presenter, // Optional per-checkpoint override.
});

RevenueCatUI.checkpoint('native-upgrade', () => {}, {
  paywallPresenter: null, // Use the SDK's native presenter for this call.
});

// Restore the SDK's default presenter:
RevenueCatUI.setPaywallPresenter(null);
```

`NAVIGATED_BACK` leaves the app at the point that launched the checkpoint and does not call `onPassed`.
The app-owned presenter is responsible for dismissing its UI and reporting its final outcome; RevenueCat
synchronizes purchases and updates customer information after `CONTINUED` or `CLOSED`.

Calling the cleanup function returned by `checkpoint` cancels a custom presentation whose handler has not
run yet. It leaves already shown app UI open; dismiss that UI and call its completion as usual.

A presenter that throws or rejects a returned promise reports `NAVIGATED_BACK`. Resolving a promise alone
does not finish presentation; the completion callback determines the outcome. `errorDialogFactory` also
applies with a custom presenter, including purchase synchronization errors after completion.
