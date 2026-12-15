package com.revenuecat.purchases.react;

import static com.revenuecat.purchases.react.RNPurchasesConverters.convertMapToWriteableMap;

import android.util.Log;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableArray;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.ReadableType;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.revenuecat.purchases.CustomerInfo;
import com.revenuecat.purchases.DangerousSettings;
import com.revenuecat.purchases.Purchases;
import com.revenuecat.purchases.PurchasesErrorCode;
import com.revenuecat.purchases.Store;
import com.revenuecat.purchases.common.PlatformInfo;
import com.revenuecat.purchases.hybridcommon.AuthenticationKt;
import com.revenuecat.purchases.hybridcommon.CommonKt;
import com.revenuecat.purchases.hybridcommon.ErrorContainer;
import com.revenuecat.purchases.hybridcommon.OnNullableResult;
import com.revenuecat.purchases.hybridcommon.OnResult;
import com.revenuecat.purchases.hybridcommon.OnResultAny;
import com.revenuecat.purchases.hybridcommon.OnResultList;
import com.revenuecat.purchases.hybridcommon.SubscriberAttributesKt;

import kotlin.jvm.functions.Function1;
import com.revenuecat.purchases.hybridcommon.mappers.CustomerInfoMapperKt;
import com.revenuecat.purchases.interfaces.UpdatedCustomerInfoListener;
import com.revenuecat.purchases.models.InAppMessageType;

import org.jetbrains.annotations.NotNull;

import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import kotlin.UninitializedPropertyAccessException;
import kotlin.Unit;

public class RNPurchasesModule extends ReactContextBaseJavaModule implements UpdatedCustomerInfoListener {

    private static final String CUSTOMER_INFO_UPDATED = "Purchases-CustomerInfoUpdated";
    private static final String LOG_HANDLER_EVENT = "Purchases-LogHandlerEvent";
    private static final String TRACKED_EVENT = "Purchases-TrackedEvent";
    private static final String DEBUG_EVENT = "Purchases-DebugEvent";
    private static final String AUTHENTICATION_ERROR_EVENT = "Purchases-AuthenticationError";
    private static final String ACCESS_TOKEN_UPDATED_EVENT = "Purchases-AccessTokenUpdated";
    public static final String PLATFORM_NAME = "react-native";
    public static final String PLUGIN_VERSION = "12.3.0";

    private final ReactApplicationContext reactContext;

    // The instance this module set the authentication listener on, so invalidate() only removes its own.
    @Nullable
    private Purchases authenticationListenerOwner;

    @SuppressWarnings("WeakerAccess")
    public RNPurchasesModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @NonNull
    @Override
    public String getName() {
        return "RNPurchases";
    }

    @Override
    public void invalidate() {
        removeAuthenticationListener();
        super.invalidate();
    }

    public void onCatalystInstanceDestroy() {
        try {
            Purchases.getSharedInstance().close();
        } catch (UninitializedPropertyAccessException e) {
            // there's no instance so all good
        }
    }

    @ReactMethod
    public void addListener(String eventName) {
        // Keep: Required for RN built in Event Emitter Calls.
    }

    @ReactMethod
    public void removeListeners(double count) {
        // Keep: Required for RN built in Event Emitter Calls.
    }

    @ReactMethod
    public void setupPurchases(String apiKey, @Nullable String appUserID,
                               @Nullable String purchasesAreCompletedBy, @Nullable String userDefaultsSuiteName,
                               @Nullable String storeKitVersion, boolean useAmazon,
                               @Nullable String storeString,
                               @Nullable String galaxyBillingMode,
                               boolean shouldShowInAppMessagesAutomatically,
                               @Nullable String entitlementVerificationMode,
                               boolean pendingTransactionsForPrepaidPlansEnabled,
                               boolean diagnosticsEnabled,
                               @Nullable Boolean automaticDeviceIdentifierCollectionEnabled,
                               @Nullable String preferredUILocaleOverride,
                               boolean useExternalPurchaseCustomLinks,
                               boolean enableExternalPurchasesInSimulator,
                               @Nullable ReadableMap dangerousSettingsMap,
                               boolean iamEnabled,
                               @Nullable String keychainAccessGroup,
                               @Nullable String deviceIdentifierCollectionMode) {
        PlatformInfo platformInfo = new PlatformInfo(PLATFORM_NAME, PLUGIN_VERSION);
        Store store = Store.PLAY_STORE;
        if ("GALAXY".equals(storeString)) {
            store = Store.GALAXY;
        } else if (useAmazon) {
            store = Store.AMAZON;
        }
        DangerousSettings dangerousSettings = new DangerousSettings();
        if (dangerousSettingsMap != null
                && dangerousSettingsMap.hasKey("forceAllowTestStoreInReleaseBuilds")
                && dangerousSettingsMap.getType("forceAllowTestStoreInReleaseBuilds") == ReadableType.Boolean
                && dangerousSettingsMap.getBoolean("forceAllowTestStoreInReleaseBuilds")) {
            dangerousSettings.forceAllowTestStoreInReleaseBuilds();
        }
        CommonKt.configure(
            reactContext,
            apiKey,
            appUserID,
            purchasesAreCompletedBy,
            platformInfo,
            store,
            dangerousSettings,
            shouldShowInAppMessagesAutomatically,
            entitlementVerificationMode,
            pendingTransactionsForPrepaidPlansEnabled,
            diagnosticsEnabled,
            automaticDeviceIdentifierCollectionEnabled,
            preferredUILocaleOverride,
            galaxyBillingMode,
            iamEnabled,
            deviceIdentifierCollectionMode
        );
        Purchases.getSharedInstance().setUpdatedCustomerInfoListener(this);

        // Set here rather than lazily so errors from the SDK's first silent login aren't missed.
        if (iamEnabled) {
            setUpAuthenticationListener();
        }
    }

    @ReactMethod
    public void setAllowSharingStoreAccount(boolean allowSharingStoreAccount) {
        CommonKt.setAllowSharingAppStoreAccount(allowSharingStoreAccount);
    }

    @ReactMethod
    public void getOfferings(final Promise promise) {
        CommonKt.getOfferings(getOnResult(promise));
    }

    @ReactMethod
    public void getCurrentOfferingForPlacement(String placementIdentifier, final Promise promise) {
      CommonKt.getCurrentOfferingForPlacement(placementIdentifier, getOnNullableResult(promise));
    }

    @ReactMethod
    public void syncAttributesAndOfferingsIfNeeded(final Promise promise) {
        CommonKt.syncAttributesAndOfferingsIfNeeded(getOnResult(promise));
    }

    @ReactMethod
    public void setAppstackAttributionParams(ReadableMap data, final Promise promise) {
        CommonKt.setAppstackAttributionParams(mapWithoutNullValues(data), getOnResult(promise));
    }

    @ReactMethod
    public void getProductInfo(ReadableArray productIDs, String type, final Promise promise) {
        ArrayList<String> productIDList = new ArrayList<>();
        for (int i = 0; i < productIDs.size(); i++) {
            productIDList.add(productIDs.getString(i));
        }
        CommonKt.getProductInfo(productIDList, type, new OnResultList() {
            @Override
            public void onReceived(List<Map<String, ?>> map) {
                WritableArray writableArray = Arguments.createArray();
                for (Map<String, ?> detail : map) {
                    writableArray.pushMap(convertMapToWriteableMap(detail));
                }
                promise.resolve(writableArray);
            }

            @Override
            public void onError(ErrorContainer errorContainer) {
                rejectWithErrorContainer(errorContainer, promise);
            }
        });
    }

    @ReactMethod
    public void purchaseProduct(final String productIdentifier,
                                @Nullable final ReadableMap googleProductChangeInfo,
                                final String type,
                                @Nullable final String discountTimestamp,
                                @Nullable final ReadableMap googleInfo,
                                @Nullable final ReadableMap presentedOfferingContext,
                                final Promise promise) {
        UpgradeInfo upgradeInfo = getUpgradeInfo(googleProductChangeInfo);

        Boolean googleIsPersonalized = googleInfo != null && googleInfo.hasKey("isPersonalizedPrice") ? googleInfo.getBoolean("isPersonalizedPrice") : null;

        Map<String, Object> mapPresentedOfferingContext = null;
        if (presentedOfferingContext != null) {
            mapPresentedOfferingContext = presentedOfferingContext.toHashMap();
        }

        CommonKt.purchaseProduct(
            getReactApplicationContext().getCurrentActivity(),  // activity
            productIdentifier,                                  // productIdentifier
            type,                                               // type
            null,                                               // googleBasePlanId
            upgradeInfo.getOldProductIdentifier(),              // googleOldProductId
            null,                                               // googleReplacementModeInt
            googleIsPersonalized,                               // googleIsPersonalizedPrice
            mapPresentedOfferingContext,                        // presentedOfferingContext
            getOnResult(promise),                               // onResult
            null,                                               // addOnStoreProducts
            null,                                               // addOnSubscriptionOptions
            null,                                               // addOnPackages
            upgradeInfo.getReplacementMode());
    }

    @ReactMethod
    public void purchasePackage(final String packageIdentifier,
                                final ReadableMap presentedOfferingContext,
                                @Nullable final ReadableMap googleProductChangeInfo,
                                @Nullable final String discountTimestamp,
                                @Nullable final ReadableMap googleInfo,
                                final Promise promise) {
        UpgradeInfo upgradeInfo = getUpgradeInfo(googleProductChangeInfo);

        Boolean googleIsPersonalized = googleInfo != null && googleInfo.hasKey("isPersonalizedPrice") ? googleInfo.getBoolean("isPersonalizedPrice") : null;

        Map<String, Object> mapPresentedOfferingContext = presentedOfferingContext.toHashMap();

        CommonKt.purchasePackage(
            getReactApplicationContext().getCurrentActivity(),  // activity
            packageIdentifier,                                  // packageIdentifier
            mapPresentedOfferingContext,                        // presentedOfferingContext
            upgradeInfo.getOldProductIdentifier(),              // googleOldProductId
            null,                                               // googleReplacementModeInt
            googleIsPersonalized,                               // googleIsPersonalizedPrice
            getOnResult(promise),                               // onResult
            null,                                               // addOnStoreProducts
            null,                                               // addOnSubscriptionOptions
            null,                                               // addOnPackages
            upgradeInfo.getReplacementMode());                  // storeReplacementModeString
    }

    @ReactMethod
    public void purchaseSubscriptionOption(final String productIdentifer,
                                           final String optionIdentifier,
                                           @Nullable final ReadableMap upgradeInfo,
                                           @Nullable final String discountTimestamp,
                                           @Nullable final ReadableMap googleInfo,
                                           @Nullable final ReadableMap presentedOfferingContext,
                                           final Promise promise) {
        UpgradeInfo parsedUpgradeInfo = getUpgradeInfo(upgradeInfo);

        Boolean googleIsPersonalized = googleInfo != null && googleInfo.hasKey("isPersonalizedPrice") ? googleInfo.getBoolean("isPersonalizedPrice") : null;

        Map<String, Object> mapPresentedOfferingContext = null;
        if (presentedOfferingContext != null) {
            mapPresentedOfferingContext = presentedOfferingContext.toHashMap();
        }

        CommonKt.purchaseSubscriptionOption(
            getReactApplicationContext().getCurrentActivity(),  // activity
            productIdentifer,                                   // productIdentifier
            optionIdentifier,                                   // optionIdentifier
            parsedUpgradeInfo.getOldProductIdentifier(),        // googleOldProductId
            null,                                               // googleReplacementModeInt
            googleIsPersonalized,                               // googleIsPersonalizedPrice
            mapPresentedOfferingContext,                        // presentedOfferingContext
            getOnResult(promise),                               // onResult
            null,                                               // addOnStoreProducts
            null,                                               // addOnSubscriptionOptions
            null,                                               // addOnPackages
            parsedUpgradeInfo.getReplacementMode());            // storeReplacementModeString
    }

    @ReactMethod
    public void getAppUserID(final Promise promise) {
        promise.resolve(CommonKt.getAppUserID());
    }

    @ReactMethod
    public void getStorefront(final Promise promise) {
        CommonKt.getStorefront(storefrontMap -> {
            if (storefrontMap == null) {
                promise.resolve(null);
            } else {
                promise.resolve(convertMapToWriteableMap(storefrontMap));
            }
            return null;
        });
    }

    @ReactMethod
    public void restorePurchases(final Promise promise) {
        CommonKt.restorePurchases(getOnResult(promise));
    }

    @ReactMethod
    public void logOut(final Promise promise) {
        CommonKt.logOut(getOnResult(promise));
    }

    @ReactMethod
    public void logIn(String appUserID, final Promise promise) {
        CommonKt.logIn(appUserID, getOnResult(promise));
    }

    // region IAM Authentication

    @ReactMethod
    public void logInWithIdentity(ReadableMap identity, final Promise promise) {
        AuthenticationKt.logInWithIdentity(mapWithoutNullValues(identity), getOnResult(promise));
    }

    @ReactMethod
    public void getCurrentAccessToken(final Promise promise) {
        promise.resolve(AuthenticationKt.getCurrentAccessToken());
    }

    private void setUpAuthenticationListener() {
        // PHC keeps the listener in a static, so hold the context weakly to not leak it past this host.
        WeakReference<ReactApplicationContext> contextReference = new WeakReference<>(reactContext);
        AuthenticationKt.setAuthenticationListener(
            errorContainer -> {
                emitEvent(contextReference, AUTHENTICATION_ERROR_EVENT,
                    convertMapToWriteableMap(errorContainer.getInfo()));
                return Unit.INSTANCE;
            },
            accessToken -> {
                WritableMap body = Arguments.createMap();
                body.putString("accessToken", accessToken);
                emitEvent(contextReference, ACCESS_TOKEN_UPDATED_EVENT, body);
                return Unit.INSTANCE;
            }
        );
        authenticationListenerOwner = Purchases.getSharedInstance();
    }

    private static void emitEvent(WeakReference<ReactApplicationContext> contextReference,
                                  String eventName,
                                  WritableMap body) {
        ReactApplicationContext context = contextReference.get();
        if (context == null || !context.hasActiveReactInstance()) {
            return;
        }
        context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit(eventName, body);
    }

    private void removeAuthenticationListener() {
        Purchases owner = authenticationListenerOwner;
        authenticationListenerOwner = null;
        if (owner == null) {
            return;
        }
        try {
            // A newer host may have configured a new instance already; leave its listener alone.
            if (Purchases.getSharedInstance() == owner) {
                AuthenticationKt.removeAuthenticationListener();
            }
        } catch (UninitializedPropertyAccessException e) {
            // there's no instance so all good
        }
    }

    // endregion IAM Authentication

    @Deprecated // Use setLogLevel instead
    @ReactMethod
    public void setDebugLogsEnabled(boolean enabled) {
        CommonKt.setDebugLogsEnabled(enabled);
    }

    @ReactMethod
    public void setLogLevel(final String level) {
        CommonKt.setLogLevel(level);
    }

    @ReactMethod
    public void setLogHandler() {
        CommonKt.setLogHandler(logDetails -> {
            reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(RNPurchasesModule.LOG_HANDLER_EVENT, convertMapToWriteableMap(logDetails));
            return null;
        });
    }

    @ReactMethod
    public void setTrackedEventListener() {
        CommonKt.setTrackedEventListener(eventDetails -> {
            reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(RNPurchasesModule.TRACKED_EVENT, convertMapToWriteableMap(eventDetails));
            return null;
        });
    }

    @ReactMethod
    public void setDebugEventListener() {
        CommonKt.setDebugEventListener(eventDetails -> {
            reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(RNPurchasesModule.DEBUG_EVENT, convertMapToWriteableMap(eventDetails));
            return null;
        });
    }

    @ReactMethod
    public void getCustomerInfo(final Promise promise) {
        CommonKt.getCustomerInfo(getOnResult(promise));
    }

    @ReactMethod
    public void syncPurchases() {
        CommonKt.syncPurchases();
    }

    @ReactMethod
    public void syncPurchasesForResult(final Promise promise) {
        CommonKt.syncPurchases(getOnResult(promise));
    }

    @ReactMethod
    public void isAnonymous(final Promise promise) {
        promise.resolve(CommonKt.isAnonymous());
    }

    @ReactMethod
    public void checkTrialOrIntroductoryPriceEligibility(ReadableArray productIDs, final Promise promise) {
        ArrayList<String> productIDList = new ArrayList<>();
        for (int i = 0; i < productIDs.size(); i++) {
            productIDList.add(productIDs.getString(i));
        }
        promise.resolve(convertMapToWriteableMap(CommonKt.checkTrialOrIntroductoryPriceEligibility(productIDList)));
    }

    @Override
    public void onReceived(@NonNull CustomerInfo customerInfo) {
        CustomerInfoMapperKt.mapAsync(
            customerInfo,
            map -> {
                reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit(RNPurchasesModule.CUSTOMER_INFO_UPDATED, convertMapToWriteableMap(map));
                return Unit.INSTANCE;
            }
        );
    }

    @ReactMethod
    public void invalidateCustomerInfoCache() {
        CommonKt.invalidateCustomerInfoCache();
    }

    @ReactMethod
    public void setProxyURLString(String proxyURLString, Promise promise) {
        CommonKt.setProxyURLString(proxyURLString);
        promise.resolve(null); // Resolve the promise with no value
    }

    @ReactMethod
    public void isConfigured(Promise promise) {
        promise.resolve(Purchases.isConfigured());
    }

    @ReactMethod
    public void overridePreferredLocale(@Nullable String locale) {
        CommonKt.overridePreferredLocale(locale);
    }

    //================================================================================
    // Virtual Currencies
    //================================================================================
    @ReactMethod
    public void getVirtualCurrencies(final Promise promise) {
        CommonKt.getVirtualCurrencies(getOnResult(promise));
    }

    @ReactMethod
    public void invalidateVirtualCurrenciesCache() {
        CommonKt.invalidateVirtualCurrenciesCache();
    }

    @ReactMethod
    public void getCachedVirtualCurrencies(final Promise promise) {
        Map<String, ?> cachedVirtualCurrencies = CommonKt.getCachedVirtualCurrencies();
        if (cachedVirtualCurrencies == null) {
            promise.resolve(null);
        } else {
            promise.resolve(convertMapToWriteableMap(cachedVirtualCurrencies));
        }
    }

    //================================================================================
    // Subscriber Attributes
    //================================================================================

    @ReactMethod
    public void setAttributes(ReadableMap attributes) {
        HashMap attributesHashMap = attributes.toHashMap();
        SubscriberAttributesKt.setAttributes(attributesHashMap);
    }

    @ReactMethod
    public void setEmail(String email) {
        SubscriberAttributesKt.setEmail(email);
    }

    @ReactMethod
    public void setPhoneNumber(String phoneNumber) {
        SubscriberAttributesKt.setPhoneNumber(phoneNumber);
    }

    @ReactMethod
    public void setDisplayName(String displayName) {
        SubscriberAttributesKt.setDisplayName(displayName);
    }

    @ReactMethod
    public void setPushToken(String pushToken) {
        SubscriberAttributesKt.setPushToken(pushToken);
    }

    // region Attribution IDs

    @ReactMethod
    public void collectDeviceIdentifiers() {
        SubscriberAttributesKt.collectDeviceIdentifiers();
    }

    @ReactMethod
    public void setAdjustID(String adjustID) {
        SubscriberAttributesKt.setAdjustID(adjustID);
    }

    @ReactMethod
    public void setAppsflyerID(String appsflyerID) {
        SubscriberAttributesKt.setAppsflyerID(appsflyerID);
    }

    @ReactMethod
    public void setFBAnonymousID(String fbAnonymousID) {
        SubscriberAttributesKt.setFBAnonymousID(fbAnonymousID);
    }

    @ReactMethod
    public void setMparticleID(String mparticleID) {
        SubscriberAttributesKt.setMparticleID(mparticleID);
    }

    @ReactMethod
    public void setCleverTapID(String cleverTapID) {
        SubscriberAttributesKt.setCleverTapID(cleverTapID);
    }

    @ReactMethod
    public void setMixpanelDistinctID(String mixpanelDistinctID) {
        SubscriberAttributesKt.setMixpanelDistinctID(mixpanelDistinctID);
    }

    @ReactMethod
    public void setFirebaseAppInstanceID(String firebaseAppInstanceId) {
        SubscriberAttributesKt.setFirebaseAppInstanceID(firebaseAppInstanceId);
    }

    @ReactMethod
    public void setTenjinAnalyticsInstallationID(String tenjinAnalyticsInstallationID) {
        SubscriberAttributesKt.setTenjinAnalyticsInstallationID(tenjinAnalyticsInstallationID);
    }

    @ReactMethod
    public void setKochavaDeviceID(String kochavaDeviceID) {
        SubscriberAttributesKt.setKochavaDeviceID(kochavaDeviceID);
    }

    @ReactMethod
    public void setSingularDeviceID(String singularDeviceID) {
        SubscriberAttributesKt.setSingularDeviceID(singularDeviceID);
    }

    @ReactMethod
    public void setOnesignalID(String onesignalID) {
        SubscriberAttributesKt.setOnesignalID(onesignalID);
    }

    @ReactMethod
    public void setOnesignalUserID(String onesignalUserID) {
        SubscriberAttributesKt.setOnesignalUserID(onesignalUserID);
    }

    @ReactMethod
    public void setAirshipChannelID(String airshipChannelID) {
        SubscriberAttributesKt.setAirshipChannelID(airshipChannelID);
    }

    // endregion

    // region Campaign parameters

    @ReactMethod
    public void setMediaSource(String mediaSource) {
        SubscriberAttributesKt.setMediaSource(mediaSource);
    }

    @ReactMethod
    public void setCampaign(String campaign) {
        SubscriberAttributesKt.setCampaign(campaign);
    }

    @ReactMethod
    public void setAdGroup(String adGroup) {
        SubscriberAttributesKt.setAdGroup(adGroup);
    }

    @ReactMethod
    public void setAd(String ad) {
        SubscriberAttributesKt.setAd(ad);
    }

    @ReactMethod
    public void setKeyword(String keyword) {
        SubscriberAttributesKt.setKeyword(keyword);
    }

    @ReactMethod
    public void setCreative(String creative) {
        SubscriberAttributesKt.setCreative(creative);
    }

    @ReactMethod
    public void setAppsFlyerConversionData(ReadableMap data) {
        SubscriberAttributesKt.setAppsFlyerConversionData(data == null ? null : data.toHashMap());
    }

    @ReactMethod
    public void canMakePayments(ReadableArray features, final Promise promise) {
        ArrayList<Integer> featureList = new ArrayList<>();

        if (features != null) {
            for (int i = 0; i < features.size(); i++) {
                featureList.add(features.getInt(i));
            }
        }
        CommonKt.canMakePayments(reactContext, featureList, new OnResultAny<Boolean>() {
            @Override
            public void onError(@Nullable ErrorContainer errorContainer) {
                rejectWithErrorContainer(errorContainer, promise);
            }

            @Override
            public void onReceived(Boolean result) {
                promise.resolve(result);
            }
        });
    }

    @ReactMethod
    public void syncAmazonPurchase(ReadableMap options, final Promise promise) {
        String productID = options.getString("productID");
        String receiptID = options.getString("receiptID");
        String amazonUserID = options.getString("amazonUserID");
        boolean hasPurchaseTime = options.hasKey("purchaseTime") && !options.isNull("purchaseTime");
        if (productID == null || receiptID == null || amazonUserID == null || !hasPurchaseTime) {
            promise.reject("InvalidArguments",
                "syncAmazonPurchase requires productID, receiptID, amazonUserID and purchaseTime");
            return;
        }
        String isoCurrencyCode = options.hasKey("isoCurrencyCode") && !options.isNull("isoCurrencyCode")
            ? options.getString("isoCurrencyCode") : null;
        Double price = options.hasKey("price") && !options.isNull("price")
            ? options.getDouble("price") : null;
        // JS numbers cross the bridge as doubles; epoch millis are exactly representable.
        long purchaseTime = (long) options.getDouble("purchaseTime");
        Purchases.getSharedInstance().syncAmazonPurchase(productID, receiptID,
            amazonUserID, isoCurrencyCode, price, purchaseTime);
        promise.resolve(null);
    }

    @ReactMethod
    @Deprecated // Use syncAmazonPurchase instead
    @SuppressWarnings("deprecation")
    public void syncObserverModeAmazonPurchase(String productID, String receiptID,
                                            String amazonUserID, String isoCurrencyCode,
                                            Double price, final Promise promise) {
        Purchases.getSharedInstance().syncAmazonPurchase(productID, receiptID,
            amazonUserID, isoCurrencyCode, price);
        promise.resolve(null);
    }


    @ReactMethod
    public void showInAppMessages(ReadableArray messageTypes, final Promise promise) {
        if (messageTypes == null) {
            CommonKt.showInAppMessagesIfNeeded(getReactApplicationContext().getCurrentActivity());
        } else {
            ArrayList<InAppMessageType> messageTypesList = new ArrayList<>();
            InAppMessageType[] inAppMessageTypes = InAppMessageType.values();
            for (int i = 0; i < messageTypes.size(); i++) {
                int messageTypeInt = messageTypes.getInt(i);
                InAppMessageType messageType = null;
                if (messageTypeInt < inAppMessageTypes.length) {
                    messageType = inAppMessageTypes[messageTypeInt];
                }
                if (messageType != null) {
                    messageTypesList.add(messageType);
                } else {
                    Log.e("RNPurchases", "Invalid in-app message type: " + messageTypeInt);
                }
            }
            CommonKt.showInAppMessagesIfNeeded(getReactApplicationContext().getCurrentActivity(), messageTypesList);
        }
        promise.resolve(null);
    }

    @ReactMethod
    public void isWebPurchaseRedemptionURL(String urlString, final Promise promise) {
      promise.resolve(CommonKt.isWebPurchaseRedemptionURL(urlString));
    }

    @ReactMethod
    public void redeemWebPurchase(String urlString, final Promise promise) {
      CommonKt.redeemWebPurchase(urlString, getOnResult(promise));
    }

    @ReactMethod
    public void trackCustomPaywallImpression(ReadableMap data) {
        CommonKt.trackCustomPaywallImpression(mapWithoutNullValues(data));
    }

    @ReactMethod
    public void trackAdDisplayed(ReadableMap data) {
        CommonKt.trackAdDisplayed(data.toHashMap());
    }

    @ReactMethod
    public void trackAdOpened(ReadableMap data) {
        CommonKt.trackAdOpened(data.toHashMap());
    }

    @ReactMethod
    public void trackAdLoaded(ReadableMap data) {
        CommonKt.trackAdLoaded(data.toHashMap());
    }

    @ReactMethod
    public void trackAdRevenue(ReadableMap data) {
        CommonKt.trackAdRevenue(data.toHashMap());
    }

    @ReactMethod
    public void trackAdFailedToLoad(ReadableMap data) {
        CommonKt.trackAdFailedToLoad(data.toHashMap());
    }

    @ReactMethod
    public void trackAdRewardEarnedUnverified(ReadableMap data) {
        CommonKt.trackAdRewardEarnedUnverified(data.toHashMap());
    }

    @ReactMethod
    public void trackRewardedAdPromptShown(ReadableMap data) {
        CommonKt.trackRewardedAdPromptShown(data.toHashMap());
    }

    @ReactMethod
    public void trackRewardedAdPromptAccepted(ReadableMap data) {
        CommonKt.trackRewardedAdPromptAccepted(data.toHashMap());
    }

    @ReactMethod
    public void generateRewardVerificationToken(String impressionId, final Promise promise) {
        promise.resolve(convertMapToWriteableMap(CommonKt.generateRewardVerificationToken(impressionId)));
    }

    @ReactMethod
    public void getAdRewards(String adUnitId, final Promise promise) {
        CommonKt.getAdRewards(adUnitId, getOnNullableResult(promise));
    }

    @ReactMethod
    public void pollRewardVerification(String clientTransactionId,
                                       @Nullable ReadableMap trackingMetadata,
                                       final Promise promise) {
        Map<String, Object> mapTrackingMetadata = trackingMetadata != null ? mapWithoutNullValues(trackingMetadata) : null;
        CommonKt.pollRewardVerification(clientTransactionId, getOnResult(promise), mapTrackingMetadata);
    }

    // endregion

    // region iOS-only methods

    @ReactMethod
    public void setSimulatesAskToBuyInSandbox(boolean simulatesAskToBuyInSandbox) {
    }

    @ReactMethod
    public void enableAdServicesAttributionTokenCollection() {
    }

    @ReactMethod
    public void presentCodeRedemptionSheet() {
    }

    @ReactMethod
    public void makeDeferredPurchase(double callbackID, final Promise promise) {
        rejectWithUnsupportedError("makeDeferredPurchase", promise);
    }

    @ReactMethod
    public void getPromotionalOffer(String productIdentifier, @Nullable String discount, final Promise promise) {
        rejectWithErrorContainer(unsupportedErrorContainer(CommonKt.getPromotionalOffer().getMessage()), promise);
    }

    @ReactMethod
    public void eligibleWinBackOffersForProductIdentifier(String productID, final Promise promise) {
        rejectWithUnsupportedError("eligibleWinBackOffersForProductIdentifier", promise);
    }

    @ReactMethod
    public void purchaseProductWithWinBackOffer(String productID, String winBackOfferID, final Promise promise) {
        rejectWithUnsupportedError("purchaseProductWithWinBackOffer", promise);
    }

    @ReactMethod
    public void purchasePackageWithWinBackOffer(String packageID,
                                                @Nullable ReadableMap presentedOfferingContext,
                                                String winBackOfferID,
                                                final Promise promise) {
        rejectWithUnsupportedError("purchasePackageWithWinBackOffer", promise);
    }

    @ReactMethod
    public void beginRefundRequestForActiveEntitlement(final Promise promise) {
        rejectWithUnsupportedError("beginRefundRequestForActiveEntitlement", promise);
    }

    @ReactMethod
    public void beginRefundRequestForEntitlementId(String entitlementIdentifier, final Promise promise) {
        rejectWithUnsupportedError("beginRefundRequestForEntitlementId", promise);
    }

    @ReactMethod
    public void beginRefundRequestForProductId(String productIdentifier, final Promise promise) {
        rejectWithUnsupportedError("beginRefundRequestForProductId", promise);
    }

    @ReactMethod
    public void showManageSubscriptions(final Promise promise) {
        rejectWithUnsupportedError("showManageSubscriptions", promise);
    }

    @ReactMethod
    public void recordPurchaseForProductID(String productID, final Promise promise) {
        rejectWithUnsupportedError("recordPurchaseForProductID", promise);
    }

    // endregion

    //================================================================================
    // Private methods
    //================================================================================

    private static void rejectWithUnsupportedError(String methodName, Promise promise) {
        rejectWithErrorContainer(unsupportedErrorContainer(methodName + " is only available on iOS."), promise);
    }

    // Mirrors the info keys of PurchasesError.map(), which isn't used because its message is always
    // the code's generic description rather than the method-specific one passed here.
    private static ErrorContainer unsupportedErrorContainer(String message) {
        PurchasesErrorCode code = PurchasesErrorCode.UnsupportedError;
        Map<String, Object> info = new HashMap<>();
        info.put("code", code.getCode());
        info.put("message", message);
        info.put("readableErrorCode", code.name());
        info.put("readable_error_code", code.name());
        info.put("underlyingErrorMessage", "");
        return new ErrorContainer(code.getCode(), message, info);
    }

    private static void rejectWithErrorContainer(ErrorContainer errorContainer, Promise promise) {
        promise.reject(errorContainer.getCode() + "", errorContainer.getMessage(),
            convertMapToWriteableMap(errorContainer.getInfo()));
    }

    @NotNull
    private OnResult getOnResult(final Promise promise) {
        return new OnResult() {
            @Override
            public void onReceived(Map<String, ?> map) {
                promise.resolve(convertMapToWriteableMap(map));
            }

            @Override
            public void onError(ErrorContainer errorContainer) {
                rejectWithErrorContainer(errorContainer, promise);
            }
        };
    }

  @NotNull
  private OnNullableResult getOnNullableResult(final Promise promise) {
    return new OnNullableResult() {
      @Override
      public void onReceived(@Nullable Map<String, ?> map) {
        if (map != null) {
          promise.resolve(convertMapToWriteableMap(map));
        } else {
          promise.resolve(null);
        }
      }

      @Override
      public void onError(ErrorContainer errorContainer) {
        rejectWithErrorContainer(errorContainer, promise);
      }
    };
  }

    private static UpgradeInfo getUpgradeInfo(ReadableMap upgradeInfo) {
        String oldProductId = null;
        String storeReplacementMode = null;

        if (upgradeInfo != null) {
            // GoogleProductChangeInfo in V6 and later
            oldProductId = upgradeInfo.hasKey("oldProductIdentifier") ? upgradeInfo.getString("oldProductIdentifier") : null;
            storeReplacementMode = upgradeInfo.hasKey("replacementMode") ? upgradeInfo.getString("replacementMode") : null;

            if (storeReplacementMode == null) {
                storeReplacementMode = upgradeInfo.hasKey("prorationMode") ? replacementModeFromProrationMode(upgradeInfo.getInt("prorationMode")) : null;
            }

            // Legacy UpgradeInfo in V5 and earlier
            if (oldProductId == null) {
                oldProductId = upgradeInfo.hasKey("oldSKU") ? upgradeInfo.getString("oldSKU") : null;
            }
        }

        return new UpgradeInfo(oldProductId, storeReplacementMode);
    }

    private static String replacementModeFromProrationMode(int prorationMode) {
        switch (prorationMode) {
            case 1:
                return "WITH_TIME_PRORATION";
            case 2:
                return "CHARGE_PRORATED_PRICE";
            case 3:
                return "WITHOUT_PRORATION";
            case 5:
                return "CHARGE_FULL_PRICE";
            case 6:
                return "DEFERRED";
            default:
                return null;
        }
    }

    private static HashMap<String, Object> mapWithoutNullValues(ReadableMap data) {
        return mapWithoutNullValues(data.toHashMap());
    }

    private static HashMap<String, Object> mapWithoutNullValues(Map<?, ?> data) {
        HashMap<String, Object> dataMap = new HashMap<>();
        for (Map.Entry<?, ?> entry : data.entrySet()) {
            Object value = valueWithoutNullValues(entry.getValue());
            if (entry.getKey() instanceof String && value != null) {
                dataMap.put((String) entry.getKey(), value);
            }
        }
        return dataMap;
    }

    private static Object valueWithoutNullValues(@Nullable Object value) {
        if (value instanceof Map) {
            return mapWithoutNullValues((Map<?, ?>) value);
        }
        if (value instanceof List) {
            ArrayList<Object> filteredList = new ArrayList<>();
            for (Object item : (List<?>) value) {
                Object filteredItem = valueWithoutNullValues(item);
                if (filteredItem != null) {
                    filteredList.add(filteredItem);
                }
            }
            return filteredList;
        }
        return value;
    }
}
