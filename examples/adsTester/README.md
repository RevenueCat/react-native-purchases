# Ads Tester

A minimal React Native app that exercises RevenueCat's AdMob adapter and
configured rewarded-ad rewards (`Purchases.getAdRewards`), using
[`react-native-google-mobile-ads`](https://github.com/invertase/react-native-google-mobile-ads)
on iOS and Android. The ad load/show flow lives in
[`App.tsx`](./App.tsx).

## The flow

1. The rewarded and rewarded-interstitial cards look up configured rewards
   before an ad is loaded. Each shows its exact ad-unit ID, primary reward,
   additional rewards in order, and entitlement duration in seconds.
2. Tap **Look up again** to repeat the lookup through the native SDK. Loading,
   unavailable configuration, no configured reward, unsupported rewards, and
   lookup errors are shown separately. Lookup results do not block loading or
   showing an ad.
3. Tap **Load**, then **Show**. The AdMob adapter handles reward verification
   for the rewarded formats and displays the earned-reward result separately
   from the expected rewards.

The lookup UI lives in [`ConfiguredRewards.tsx`](./ConfiguredRewards.tsx).

## Run

```bash
# from the repo root (Yarn Berry installs this standalone project's own lockfile)
cd examples/adsTester
yarn install
```

### iOS

```bash
cd ios && pod install && cd ..
yarn ios --simulator "iPhone Air"
```

`pod install` pulls the `PurchasesHybridCommon` version pinned by
`react-native-purchases`, which contains the configured-rewards and verification
bridges — no local override needed. Use `--simulator` so the build doesn't grab
a physical device (which would require a signing team).

### Android

```bash
yarn android
```

Needs an emulator or device already running (`yarn android` installs and
launches on whichever one `adb` sees). The Android SDK/toolchain has its own
version requirements independent of this app — if the build fails with a
Gradle/JDK error, that's usually the fix (this repo has been tested with JDK
17).

## Local SDK resolution

`react-native-purchases` is intentionally **not** in `package.json`; it resolves
from this branch's source via `babel.config.js` (alias → `../../src/index`),
`metro.config.js` (`watchFolders` + peer-dep dedup), and `react-native.config.js`
(native autolinking). So the app always exercises the code on the current branch.

## Values

Ships with placeholder/test values, safe to commit:

- `API_KEY` in `App.tsx` — set your RevenueCat public SDK key (a Test Store key
  works while developing).
- `AD_UNITS` in `App.tsx` — Google's public **test** ad units, resolved per-platform.
- `GADApplicationIdentifier` in `ios/adsTester/Info.plist` — Google's test
  app id for iOS.
- `react-native-google-mobile-ads.android_app_id` in `app.json` — Google's test
  app id for Android.

Out of the box the ad fills but `pollRewardVerification` returns `failed` (no
reward rule sits behind a test ad unit). For a real grant, swap these for your
own app's key, an AdMob unit whose server-side verification URL points at
RevenueCat, and your AdMob app id (both platforms) — then configure a reward
rule in the RevenueCat dashboard.

## Test configured rewards

Set `API_KEY` to the app's RevenueCat public SDK key and set `AD_UNITS.rewarded`
and/or `AD_UNITS.rewardedInterstitial` to the exact ad-unit IDs configured for
that app in RevenueCat. The bundled Google test IDs alone do not provide a
configured-reward example. No ad needs to be loaded or watched for this lookup.

Check a virtual-currency reward, an entitlement reward (duration in seconds),
and multiple rewards to verify the primary/additional order. Use an ad-unit ID
without a reward rule to check **No rewards configured**, then change only its
case to exercise exact matching. **Reward configuration unavailable** is a
different state from a resolved configuration with no reward. **Look up again**
uses the native SDK's normal fetching and caching behavior; it does not force a
remote-config refresh.
