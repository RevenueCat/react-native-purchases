const mockPurchasePackage = jest.fn();

jest.mock("@revenuecat/purchases-js-hybrid-mappings", () => ({
  PurchasesCommon: {
    isConfigured: () => true,
    getInstance: () => ({ purchasePackage: mockPurchasePackage }),
  },
}));

const { webBillingProductChangePayload } = require("../src/webBillingProductChange");
const { browserNativeModuleRNPurchases } = require("../src/browser/nativeModule");

describe("webBillingProductChangePayload", () => {
  it("keeps the fields a web product change can use", () => {
    expect(webBillingProductChangePayload({
      subscriptionId: " sub_monthly ",
      productIdentifier: "premium_monthly",
      subscriberToken: "subscriber-token",
    })).toEqual({
      subscriptionId: "sub_monthly",
      productIdentifier: "premium_monthly",
      subscriberToken: "subscriber-token",
    });
  });

  it("returns an empty object when every field is blank", () => {
    expect(webBillingProductChangePayload({
      subscriptionId: " ",
      subscriberToken: "",
    })).toEqual({});
  });

  it("returns null when product change info is omitted", () => {
    expect(webBillingProductChangePayload(null)).toBeNull();
    expect(webBillingProductChangePayload(undefined)).toBeNull();
  });
});

describe("browser purchasePackage", () => {
  beforeEach(() => {
    mockPurchasePackage.mockReset();
    mockPurchasePackage.mockResolvedValue({
      productIdentifier: "premium_annual",
      customerInfo: {
        originalAppUserId: "app-user",
        entitlements: { all: {}, active: {} },
      },
      transaction: {
        transactionIdentifier: "txn",
        productIdentifier: "premium_annual",
        purchaseDate: "2021-01-01T00:00:00.000Z",
      },
    });
  });

  it("forwards an existing subscriber upgrade", async () => {
    await browserNativeModuleRNPurchases.purchasePackage(
      "monthly",
      { offeringIdentifier: "default" },
      null,
      null,
      null,
      {
        subscriptionId: "sub_monthly",
        subscriberToken: "subscriber-token",
      },
    );

    expect(mockPurchasePackage).toHaveBeenCalledWith({
      packageIdentifier: "monthly",
      presentedOfferingContext: { offeringIdentifier: "default" },
      productChangeInfo: {
        subscriptionId: "sub_monthly",
        subscriberToken: "subscriber-token",
      },
    });
  });

  it("forwards an existing subscriber downgrade", async () => {
    await browserNativeModuleRNPurchases.purchasePackage(
      "monthly",
      { offeringIdentifier: "default" },
      null,
      null,
      null,
      {
        productIdentifier: "premium_monthly",
        subscriberToken: "subscriber-token",
      },
    );

    expect(mockPurchasePackage).toHaveBeenCalledWith(expect.objectContaining({
      productChangeInfo: {
        productIdentifier: "premium_monthly",
        subscriberToken: "subscriber-token",
      },
    }));
  });

  it("omits product change information for a new purchase", async () => {
    await browserNativeModuleRNPurchases.purchasePackage(
      "monthly",
      { offeringIdentifier: "default" },
      null,
      null,
      null,
    );

    expect(mockPurchasePackage).toHaveBeenCalledWith({
      packageIdentifier: "monthly",
      presentedOfferingContext: { offeringIdentifier: "default" },
    });
  });

  it("still sends an empty product change when every field is blank", async () => {
    await browserNativeModuleRNPurchases.purchasePackage(
      "monthly",
      { offeringIdentifier: "default" },
      { oldProductIdentifier: "premium_monthly" },
      null,
      null,
      { subscriptionId: "  ", subscriberToken: "" },
    );

    expect(mockPurchasePackage).toHaveBeenCalledWith(expect.objectContaining({
      productChangeInfo: {},
    }));
    expect(mockPurchasePackage.mock.calls[0][0].productChangeInfo.oldProductIdentifier)
      .toBeUndefined();
  });
});
