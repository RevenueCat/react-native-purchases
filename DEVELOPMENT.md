Make sure react-native-purchases is not part of the `example/package.json`

Setup the development by running: 

```
yarn bootstrap
```

That links the local SDK into the `purchaseTesterTypescript` example. The example uses React Native 0.89.0 and keeps its existing Git-sourced CocoaPods setup on iOS. To set up only this bare example, without preparing the Expo app, run `yarn install --immutable`, `yarn build`, and `yarn ui prepare` from the repository root, followed by `yarn example pods` for iOS. Magic Weather uses the published SDK version declared in its own project.

---

To run purchaseTesterTypescript on a device run the following from the root of the repository:

`yarn example android` or `yarn example ios`

If you have a connected device, the app will run on that device. If not, it will run on a simulator. If you get issues when running iOS try opening the xcworkspace with xcode and build the project, it might point to what the error is, like for example a missing Team for signing.

You can install Flipper https://fbflipper.com/docs/features/index in your machine as a helper for debugging. I don't think it works with physical iOS devices.

Magic Weather is a separate project. Follow its [setup instructions](examples/MagicWeather/README.md); the iOS app uses Swift Package Manager and does not run CocoaPods.

---

To edit the iOS code, open the example project with Xcode, there should be a subproject there RNPurchases.xcodeproj that can be used to edit the plugin. 
If touching common files, you can point to your local project in the podspec. 
You can run the project from Xcode without having to run `react-native run-ios` (or `yarn example ios` from the root). If you are touching `.ts` files, watchman should detect the changes and compile them automatically, or run `npm run build` to compile.

In Android, if you are touching common files, you can run in `examples/purchaseTesterTypescript/android` the following command `gradle enableLocalBuild -PcommonPath="$HOME/Development/repos/purchases-hybrid-common/android"`. Make sure you set the right path in your local machine. This will add the `purchases-hybrid-common` as a project that you can edit on the fly when opening the example project.

---

To update the `PurchasesHybridCommon` version, use `fastlane update_hybrid_common version:{new version}`

## Common issues

> ReferenceError: Module not registered in graph: ~/Development/repos/react-native/react-native-purchases/examples/purchaseTesterTypescript/node_modules/@babel/runtime/helpers/get.js

Clean all the node_modules folders and restart the server

---

Make sure it's connected to the same wifi

---

Make sure the Android device doesn't have any app with the same package name you're running

---

Make sure your Android emulator has play services and you're logged in

## Git-sourced CocoaPods CI

- `examples/purchaseTesterTypescript/ios/Podfile`
- `examples/adsTester/ios/Podfile`
- `e2e-tests/MaestroTestApp/ios/Podfile`
- `examples/purchaseTesterExpo/app.json` (`expo-build-properties` extraPods)
