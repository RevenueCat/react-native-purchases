describe("getAdRewards in browser mode", () => {
  let Purchases;

  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.isolateModules(() => {
      const { Platform } = require("react-native");
      jest.replaceProperty(Platform, "OS", "web");
      const { PurchasesCommon } = require("@revenuecat/purchases-js-hybrid-mappings");
      jest.spyOn(PurchasesCommon, "isConfigured").mockReturnValue(true);
      Purchases = require("../dist/index").default;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("rejects as unsupported instead of returning a resolved no-reward result", async () => {
    await expect(Purchases.getAdRewards("unit-1"))
      .rejects.toThrow("getAdRewards is not supported on web platform.");
  });
});
