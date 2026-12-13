const { NativeModules } = require("react-native");
const Purchases = require("../dist/index").default;

describe("getAdRewards", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    NativeModules.RNPurchases.isConfigured.mockResolvedValue(true);
  });

  it("rejects before accessing native rewards when Purchases is not configured", async () => {
    NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

    await expect(Purchases.getAdRewards("unit-1")).rejects.toThrow();

    expect(NativeModules.RNPurchases.getAdRewards).not.toHaveBeenCalled();
  });

  it.each(["Unit-1", "unit-1", " Unit-1 ", ""])(
    "passes the exact ad unit ID %j to native resolution",
    async adUnitId => {
      NativeModules.RNPurchases.getAdRewards.mockResolvedValueOnce(null);

      await Purchases.getAdRewards(adUnitId);

      expect(NativeModules.RNPurchases.getAdRewards).toHaveBeenCalledTimes(1);
      expect(NativeModules.RNPurchases.getAdRewards).toHaveBeenCalledWith(adUnitId);
    }
  );

  it("preserves primary reward, entitlement duration, and additional reward order", async () => {
    const rewards = {
      reward: { type: "virtual_currency", code: "coins", amount: 25 },
      moreRewards: [
        { type: "entitlement", identifier: "premium", durationSeconds: 1800 },
        { type: "virtual_currency", code: "gems", amount: 2 },
        { type: "unsupported_reward" },
      ],
    };
    NativeModules.RNPurchases.getAdRewards.mockResolvedValueOnce(rewards);

    await expect(Purchases.getAdRewards("unit-1")).resolves.toEqual(rewards);
  });

  it.each([
    { reward: { type: "entitlement", identifier: "premium", durationSeconds: 60 }, moreRewards: [] },
    { reward: { type: "unsupported_reward" }, moreRewards: [] },
  ])("preserves a mapped primary reward: %j", async rewards => {
    NativeModules.RNPurchases.getAdRewards.mockResolvedValueOnce(rewards);

    await expect(Purchases.getAdRewards("unit-1")).resolves.toEqual(rewards);
  });

  it("distinguishes unavailable configuration from a resolved unit with no reward", async () => {
    NativeModules.RNPurchases.getAdRewards
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ reward: null, moreRewards: [] });

    await expect(Purchases.getAdRewards("unit-1")).resolves.toBeNull();
    await expect(Purchases.getAdRewards("unit-1")).resolves.toEqual({ reward: null, moreRewards: [] });
  });

  it("normalizes an absent native result to null", async () => {
    NativeModules.RNPurchases.getAdRewards.mockResolvedValueOnce(undefined);

    await expect(Purchases.getAdRewards("unit-1")).resolves.toBeNull();
  });

  it("delegates every call so unavailable or changed native data is not hidden by a JS cache", async () => {
    const noReward = { reward: null, moreRewards: [] };
    const rewards = { reward: { type: "virtual_currency", code: "coins", amount: 5 }, moreRewards: [] };
    NativeModules.RNPurchases.getAdRewards
      .mockResolvedValueOnce(rewards)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(noReward);

    await expect(Purchases.getAdRewards("unit-1")).resolves.toEqual(rewards);
    await expect(Purchases.getAdRewards("unit-1")).resolves.toBeNull();
    await expect(Purchases.getAdRewards("unit-1")).resolves.toEqual(noReward);
    expect(NativeModules.RNPurchases.getAdRewards).toHaveBeenCalledTimes(3);
  });

  it("does not serialize concurrent calls in JavaScript", async () => {
    let resolveFirst;
    NativeModules.RNPurchases.getAdRewards
      .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce({ reward: null, moreRewards: [] });

    const first = Purchases.getAdRewards("first");
    await expect(Purchases.getAdRewards("second")).resolves.toEqual({ reward: null, moreRewards: [] });
    resolveFirst(null);
    await expect(first).resolves.toBeNull();
  });

  it("keeps native bridge failures distinct from unavailable configuration", async () => {
    const error = new Error("Native bridge failure");
    NativeModules.RNPurchases.getAdRewards.mockRejectedValueOnce(error);

    await expect(Purchases.getAdRewards("unit-1")).rejects.toThrow("Native bridge failure");
  });
});
