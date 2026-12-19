import Purchases, {
  AdMediatorName,
  AdFormat,
  AdRevenuePrecision,
  AdDisplayedData,
  AdOpenedData,
  AdLoadedData,
  AdRevenueData,
  AdFailedToLoadData,
  AdRewardEarnedUnverifiedData,
  AdRewardPromptShownData,
  AdRewardPromptAcceptedData,
} from "../src";

function checkAdTrackingTypes() {
  const _mediator: AdMediatorName = AdMediatorName.adMob;
  const _mediatorCustom: AdMediatorName = "CustomMediator";
  const _format: AdFormat = AdFormat.banner;
  const _formatCustom: AdFormat = "custom_format";
  const _precision: AdRevenuePrecision = AdRevenuePrecision.estimated;
  const _precisionCustom: AdRevenuePrecision = "custom_precision";
}

async function checkAdTrackingEnabled() {
  const enabled: Promise<boolean> = Purchases.adTracker.isEnabled();
  const update: Promise<void> = Purchases.adTracker.setEnabled(!(await enabled));
  await update;
}

async function checkTrackAdDisplayed() {
  const data: AdDisplayedData = {
    mediatorName: AdMediatorName.adMob,
    adFormat: AdFormat.banner,
    adUnitId: "unit-1",
    impressionId: "imp-1",
  };
  await Purchases.adTracker.trackAdDisplayed(data);
  await Purchases.adTracker.trackAdDisplayed({
    mediatorName: "CustomMediator",
    adFormat: AdFormat.interstitial,
    adUnitId: "unit-1",
    impressionId: "imp-1",
    networkName: "AdNetwork",
    placement: "home",
  });
}

async function checkTrackAdOpened() {
  const data: AdOpenedData = {
    mediatorName: AdMediatorName.appLovin,
    adFormat: AdFormat.rewarded,
    adUnitId: "unit-1",
    impressionId: "imp-1",
  };
  await Purchases.adTracker.trackAdOpened(data);
  await Purchases.adTracker.trackAdOpened({
    ...data,
    networkName: "AdNetwork",
    placement: "home",
  });
}

async function checkTrackAdLoaded() {
  const data: AdLoadedData = {
    mediatorName: AdMediatorName.adMob,
    adFormat: AdFormat.appOpen,
    adUnitId: "unit-1",
    impressionId: "imp-1",
  };
  await Purchases.adTracker.trackAdLoaded(data);
  await Purchases.adTracker.trackAdLoaded({
    ...data,
    networkName: "AdNetwork",
    placement: "home",
  });
}

async function checkTrackAdRevenue() {
  const data: AdRevenueData = {
    mediatorName: AdMediatorName.adMob,
    adFormat: AdFormat.rewarded,
    adUnitId: "unit-1",
    impressionId: "imp-1",
    revenueMicros: 500000,
    currency: "USD",
    precision: AdRevenuePrecision.estimated,
  };
  await Purchases.adTracker.trackAdRevenue(data);
  await Purchases.adTracker.trackAdRevenue({
    ...data,
    networkName: "AdNetwork",
    placement: "home",
  });
}

async function checkTrackAdFailedToLoad() {
  const data: AdFailedToLoadData = {
    mediatorName: AdMediatorName.adMob,
    adFormat: AdFormat.banner,
    adUnitId: "unit-1",
  };
  await Purchases.adTracker.trackAdFailedToLoad(data);
  await Purchases.adTracker.trackAdFailedToLoad({
    ...data,
    mediatorErrorCode: 3,
    placement: "home",
  });
  await Purchases.adTracker.trackAdFailedToLoad({
    ...data,
    mediatorErrorCode: null,
  });
}

async function checkTrackAdRewardEarnedUnverified() {
  const data: AdRewardEarnedUnverifiedData = {
    mediatorName: AdMediatorName.adMob,
    adFormat: AdFormat.rewarded,
    adUnitId: "unit-1",
    impressionId: "imp-1",
  };
  await Purchases.adTracker.trackAdRewardEarnedUnverified(data);
  await Purchases.adTracker.trackAdRewardEarnedUnverified({
    ...data,
    networkName: "AdNetwork",
    placement: "home",
  });
}

async function checkTrackRewardedAdPromptShown() {
  const data: AdRewardPromptShownData = {
    mediatorName: AdMediatorName.adMob,
    adUnitId: "unit-1",
  };
  await Purchases.adTracker.trackRewardedAdPromptShown(data);
  await Purchases.adTracker.trackRewardedAdPromptShown({
    ...data,
    placement: "home",
  });
}

async function checkTrackRewardedAdPromptAccepted() {
  const data: AdRewardPromptAcceptedData = {
    mediatorName: AdMediatorName.adMob,
    adUnitId: "unit-1",
  };
  await Purchases.adTracker.trackRewardedAdPromptAccepted(data);
  await Purchases.adTracker.trackRewardedAdPromptAccepted({
    ...data,
    placement: "home",
  });
}
