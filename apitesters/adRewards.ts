import Purchases, {
  ConfiguredAdRewards,
  AdRewardConfiguration,
  VirtualCurrencyRewardConfiguration,
  EntitlementRewardConfiguration,
  UnsupportedAdRewardConfiguration,
} from "../src";

async function checkGetAdRewards() {
  const result: ConfiguredAdRewards | null = await Purchases.getAdRewards("unit-1");
  if (result === null) {
    return;
  }

  const moreRewards: readonly AdRewardConfiguration[] = result.moreRewards;
  if (result.reward === null) {
    const emptyRewards: readonly [] = result.moreRewards;
    return;
  }

  const reward: AdRewardConfiguration = result.reward;
  checkRewardConfiguration(reward);
}

// Simulates a new shared-model variant to exercise a consumer's fallback path.
type FutureRewardConfiguration = { readonly type: "future_reward" };

function checkRewardConfiguration(reward: AdRewardConfiguration | FutureRewardConfiguration) {
  switch (reward.type) {
    case "virtual_currency": {
      const currency: VirtualCurrencyRewardConfiguration = reward;
      const code: string = currency.code;
      const amount: number = currency.amount;
      break;
    }
    case "entitlement": {
      const entitlement: EntitlementRewardConfiguration = reward;
      const identifier: string = entitlement.identifier;
      const durationSeconds: number = entitlement.durationSeconds;
      // @ts-expect-error Configured entitlements describe duration, not granted expiration.
      const expiresAt = entitlement.expiresAt;
      break;
    }
    default: {
      const fallbackType: string = reward.type;
      break;
    }
  }
}

function checkFutureRewardHandling() {
  const unsupported: UnsupportedAdRewardConfiguration = { type: "unsupported_reward" };
  checkRewardConfiguration(unsupported);
  checkRewardConfiguration({ type: "future_reward" });
}

// @ts-expect-error Actual additional rewards require a primary reward.
const invalidRewards: ConfiguredAdRewards = { reward: null, moreRewards: [{ type: "unsupported_reward" }] };
