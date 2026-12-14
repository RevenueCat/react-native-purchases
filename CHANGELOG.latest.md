## Checkpoints public beta

The React Native SDK now supports the public beta of Targeting by Checkpoint on iOS and Android. Use `RevenueCatUI.checkpoint` from `react-native-purchases-ui` to mark a moment in your app, such as `onboarding_completed`.

From the RevenueCat dashboard, set rules for what each audience sees at that moment. You can show a RevenueCat Flow or paywall, return an Offering for a custom paywall, or let the customer continue. You can change these rules without shipping an app update.

See the [Targeting by Checkpoint documentation](https://www.revenuecat.com/docs/tools/targeting/checkpoints) to get started.

## RevenueCat SDK
### 📦 Dependency Updates
* \[AUTOMATIC BUMP\] Updates purchases-hybrid-common to 21.9.0 ([`97b4733`](https://github.com/RevenueCat/react-native-purchases/commit/97b47333fe4e8bae15fa61217da70d99617f2e67)) via RevenueCat Git Bot (@RCGitBot) ([RevenueCat/react-native-purchases_internal#180](https://github.com/RevenueCat/react-native-purchases_internal/pull/180))
  * [Android 11.10.0](https://github.com/RevenueCat/purchases-android/releases/tag/11.10.0)
  * [Android 11.9.0](https://github.com/RevenueCat/purchases-android/releases/tag/11.9.0)
  * [iOS 5.110.0](https://github.com/RevenueCat/purchases-ios/releases/tag/5.110.0)
  * [iOS 5.109.0](https://github.com/RevenueCat/purchases-ios/releases/tag/5.109.0)
  * [iOS 5.108.1](https://github.com/RevenueCat/purchases-ios/releases/tag/5.108.1)
  * [Web 1.83.0](https://github.com/RevenueCat/purchases-js/releases/tag/1.83.0)
  * [Web 1.82.0](https://github.com/RevenueCat/purchases-js/releases/tag/1.82.0)
* \[RENOVATE\] Update dependency fastlane-plugin-revenuecat_internal to v0.8.0 ([`cdd0d9a`](https://github.com/RevenueCat/react-native-purchases/commit/cdd0d9a6fb510ae307cda55e337508b7123d096e)) via RevenueCat Git Bot (@RCGitBot) ([RevenueCat/react-native-purchases_internal#169](https://github.com/RevenueCat/react-native-purchases_internal/pull/169))
* \[RENOVATE\] Update dependency fastlane-plugin-revenuecat_internal to v0.7.0 ([`49ee439`](https://github.com/RevenueCat/react-native-purchases/commit/49ee439e77f3baccf796f0014167214d47d2a370)) via RevenueCat Git Bot (@RCGitBot) ([RevenueCat/react-native-purchases_internal#164](https://github.com/RevenueCat/react-native-purchases_internal/pull/164))
* \[RENOVATE\] Update dependency revenuecat to v6.6.0 ([`617cc4f`](https://github.com/RevenueCat/react-native-purchases/commit/617cc4f531127df62272efbf4fd5f51dc1dd1636)) via RevenueCat Git Bot (@RCGitBot) ([RevenueCat/react-native-purchases_internal#146](https://github.com/RevenueCat/react-native-purchases_internal/pull/146))

### 🔄 Other Changes
* Type-check against React Native's strict TypeScript API ([`381b943`](https://github.com/RevenueCat/react-native-purchases/commit/381b943a7f1b06d8b7580d94ab8b7459f9cffd7f)) via Antonio Pallares (@ajpallares) ([RevenueCat/react-native-purchases_internal#174](https://github.com/RevenueCat/react-native-purchases_internal/pull/174))
* Pin dev React Native to 0.88.0, the minimum supported version ([`b171266`](https://github.com/RevenueCat/react-native-purchases/commit/b17126687a0fef6f5f1a8fd2894cf003eab3e460)) via Antonio Pallares (@ajpallares) ([RevenueCat/react-native-purchases_internal#167](https://github.com/RevenueCat/react-native-purchases_internal/pull/167))
* docs(ui): mark checkpoints APIs as experimental ([`77c21d1`](https://github.com/RevenueCat/react-native-purchases/commit/77c21d1a6860a3fd04f54a87b5edd07519d54e17)) via Cesar de la Vega (@vegaro) ([RevenueCat/react-native-purchases_internal#155](https://github.com/RevenueCat/react-native-purchases_internal/pull/155))
* Update bare React Native samples to 0.89 ([`c604d27`](https://github.com/RevenueCat/react-native-purchases/commit/c604d27aa76acd4741e0c1483f4ee601992e811c)) via Antonio Pallares (@ajpallares) ([RevenueCat/react-native-purchases_internal#153](https://github.com/RevenueCat/react-native-purchases_internal/pull/153))
* Test React Native 0.89 in Maestro and SwiftPM smoke apps ([`440013b`](https://github.com/RevenueCat/react-native-purchases/commit/440013b385d5761c0dd0522081cfedc5e299116c)) via Antonio Pallares (@ajpallares) ([RevenueCat/react-native-purchases_internal#152](https://github.com/RevenueCat/react-native-purchases_internal/pull/152))
* docs: note SwiftPM is the default from React Native 0.89 ([`d6f8ba4`](https://github.com/RevenueCat/react-native-purchases/commit/d6f8ba486ddc116f6a4e8ecb7511d26a96f8ec5a)) via Antonio Pallares (@ajpallares) ([RevenueCat/react-native-purchases_internal#163](https://github.com/RevenueCat/react-native-purchases_internal/pull/163))
