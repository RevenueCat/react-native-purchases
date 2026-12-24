const {NativeModules, NativeEventEmitter, Platform} = require("react-native");
const {UnsupportedPlatformError} = require("../dist/errors");
const {
  PURCHASES_ARE_COMPLETED_BY_TYPE, REFUND_REQUEST_STATUS, STOREKIT_VERSION
} = require("../dist/purchases");

const nativeEmitter = new NativeEventEmitter(NativeModules.RNPurchases);

describe("Purchases", () => {
  var Purchases;

  beforeEach(() => {
    jest.resetAllMocks();
    NativeModules.RNPurchases.isConfigured.mockResolvedValue(true);

    Purchases = require("../dist/index").default;
  });

  it("addCustomerInfoUpdateListener correctly saves listeners", () => {
    const listener = jest.fn();

    Purchases.addCustomerInfoUpdateListener(listener);

    nativeEmitter.emit("Purchases-CustomerInfoUpdated", customerInfoStub);

    expect(listener).toHaveBeenCalledWith(customerInfoStub);
  });

  it("removeCustomerInfoUpdateListener correctly removes a listener", () => {
    const listener = jest.fn();
    Purchases.addCustomerInfoUpdateListener(listener);
    Purchases.removeCustomerInfoUpdateListener(listener);

    const eventInfo = {
      customerInfo: customerInfoStub,
      error: null,
    };

    nativeEmitter.emit("Purchases-CustomerInfoUpdated", eventInfo);

    expect(listener).toHaveBeenCalledTimes(0);
  });

  it("addShouldPurchasePromoProductListener correctly saves listeners", () => {
    const listener = jest.fn();

    Purchases.addShouldPurchasePromoProductListener(listener);

    const nativeEmitter = new NativeEventEmitter(NativeModules.RNPurchases);
    const eventInfo = {
      callbackID: 1,
    };
    nativeEmitter.emit("Purchases-ShouldPurchasePromoProduct", eventInfo);

    expect(listener).toHaveBeenCalledWith(expect.any(Function));
  });

  it("shouldPurchasePromoProductListener calls deferred purchase", async () => {
    const listener = deferredPurchase => {
      this.deferredPurchase = deferredPurchase;
    };

    Purchases.addShouldPurchasePromoProductListener(listener);

    const nativeEmitter = new NativeEventEmitter(NativeModules.RNPurchases);
    const eventInfo = {
      callbackID: 1,
    };
    nativeEmitter.emit("Purchases-ShouldPurchasePromoProduct", eventInfo);

    NativeModules.RNPurchases.makeDeferredPurchase.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub
    });

    let {customerInfo, purchasedProductIdentifier} = await this.deferredPurchase();

    expect(NativeModules.RNPurchases.makeDeferredPurchase).toBeCalledWith(1);
    expect(customerInfo).toEqual(customerInfoStub);
    expect(purchasedProductIdentifier).toEqual("123");
  });

  it("removeShouldPurchasePromoProductListener correctly removes a listener", () => {
    const listener = jest.fn();
    Purchases.addShouldPurchasePromoProductListener(listener);
    Purchases.removeShouldPurchasePromoProductListener(listener);

    const nativeEmitter = new NativeEventEmitter(NativeModules.RNPurchases);

    const eventInfo = {
      callbackID: 1,
    };

    nativeEmitter.emit("Purchases-ShouldPurchasePromoProduct", eventInfo);

    expect(listener).toHaveBeenCalledTimes(0);
  });

  it("calling configure without an object throws exception", () => {
    expect(() => {
      Purchases.configure("api_key")
    }).toThrowError("Invalid API key. It must be called with an Object: configure({apiKey: \"key\"})");

    expect(() => {
      Purchases.configure("api_key", "user_id")
    }).toThrowError();

    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledTimes(0);
  });

  it("calling configure with invalid user ID type throws exception", () => {
    expect(() => {
      Purchases.configure({apiKey: "api_key", appUserID: 123})
    }).toThrowError();

    expect(() => {
      Purchases.configure({apiKey: "api_key"})
    }).not.toThrowError();

    expect(() => {
      Purchases.configure({apiKey: "api_key", appUserID: "123a"})
    }).not.toThrowError();


    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledTimes(2);
  })

  it("calling configure with a native api key works as expected", () => {
    expect(() => {
      Purchases.configure({apiKey: 'appl_a'})
    }).not.toThrow();

    expect(() => {
      Purchases.configure({apiKey: 'goog_a'})
    }).not.toThrow();

    expect(() => {
      Purchases.configure({apiKey: 'amzn_a'})
    }).not.toThrow();
  })

  it("allowing sharing store account works", async () => {
    await Purchases.setAllowSharingStoreAccount(true)

    expect(NativeModules.RNPurchases.setAllowSharingStoreAccount).toBeCalledWith(true);
    expect(NativeModules.RNPurchases.setAllowSharingStoreAccount).toBeCalledTimes(1);
  })

  it("disallowing sharing store account works", async () => {
    await Purchases.setAllowSharingStoreAccount(false)

    expect(NativeModules.RNPurchases.setAllowSharingStoreAccount).toBeCalledWith(false);
    expect(NativeModules.RNPurchases.setAllowSharingStoreAccount).toBeCalledTimes(1);
  })

  it("get offerings works", async () => {
    NativeModules.RNPurchases.getOfferings.mockResolvedValueOnce(offeringsStub);

    const offerings = await Purchases.getOfferings();

    expect(NativeModules.RNPurchases.getOfferings).toBeCalledTimes(1);
    expect(offerings).toEqual(offeringsStub);
  })

  it("get current offerings for placement works", async () => {
    NativeModules.RNPurchases.getCurrentOfferingForPlacement.mockResolvedValueOnce(currentOfferingForPlacementStub);

    const offering = await Purchases.getCurrentOfferingForPlacement("onboarding")

    expect(NativeModules.RNPurchases.getCurrentOfferingForPlacement).toBeCalledWith("onboarding")
    expect(offering).toEqual(currentOfferingForPlacementStub);
  })

  it("sync attributes and offerings if needed works", async () => {
    NativeModules.RNPurchases.syncAttributesAndOfferingsIfNeeded.mockResolvedValueOnce(offeringsStub);

    const offerings = await Purchases.syncAttributesAndOfferingsIfNeeded()

    expect(NativeModules.RNPurchases.syncAttributesAndOfferingsIfNeeded).toBeCalledTimes(1);
    expect(offerings).toEqual(offeringsStub);
  })

  it("setAppstackAttributionParams works", async () => {
    const data = { appstack_id: "test_id", appstack_campaign: "test_campaign" };
    NativeModules.RNPurchases.setAppstackAttributionParams.mockResolvedValueOnce(offeringsStub);

    const offerings = await Purchases.setAppstackAttributionParams(data);

    expect(NativeModules.RNPurchases.setAppstackAttributionParams).toBeCalledWith(data);
    expect(offerings).toEqual(offeringsStub);
  })

  it("setAppstackAttributionParams rejects when not configured", async () => {
    NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

    try {
      await Purchases.setAppstackAttributionParams({ appstack_id: "test_id" });
      fail("expected error");
    } catch (error) { }

    expect(NativeModules.RNPurchases.setAppstackAttributionParams).toBeCalledTimes(0);
  })

  it("getProducts works and gets subs by default", async () => {
    NativeModules.RNPurchases.getProductInfo.mockResolvedValueOnce(productsStub);

    let products = await Purchases.getProducts("onemonth_freetrial");

    expect(NativeModules.RNPurchases.getProductInfo).toBeCalledWith("onemonth_freetrial", "SUBSCRIPTION");
    expect(NativeModules.RNPurchases.getProductInfo).toBeCalledTimes(1);
    expect(products).toEqual(productsStub);

    NativeModules.RNPurchases.getProductInfo.mockResolvedValueOnce([]);

    products = await Purchases.getProducts("onemonth_freetrial", "NON_SUBSCRIPTION")

    expect(NativeModules.RNPurchases.getProductInfo).toBeCalledWith("onemonth_freetrial", "NON_SUBSCRIPTION");
    expect(NativeModules.RNPurchases.getProductInfo).toBeCalledTimes(2);
    expect(products).toEqual([]);
  });


  it("purchaseProduct works", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub
    });

    await Purchases.purchaseProduct("onemonth_freetrial")

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith("onemonth_freetrial", undefined, "subs", null, null, null);
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);

    await Purchases.purchaseProduct("onemonth_freetrial", {
      oldSKU: "viejo"
    }, Purchases.PRODUCT_CATEGORY.NON_SUBSCRIPTION)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith("onemonth_freetrial", {oldSKU: "viejo"}, Purchases.PRODUCT_CATEGORY.NON_SUBSCRIPTION, null, null, null);
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(2);

    await Purchases.purchaseProduct("onemonth_freetrial", {
      oldSKU: "viejo",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
    }, Purchases.PURCHASE_TYPE.INAPP)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith("onemonth_freetrial", {
      oldSKU: "viejo",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
    }, Purchases.PURCHASE_TYPE.INAPP, null, null, null);
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(3);
  });

  it("purchaseProduct with immediate_and_change_full_price proration mode sends the correct proration mode", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    await Purchases.purchasePackage(
      {
        identifier: "$rc_onemonth",
        packageType: Purchases.PACKAGE_TYPE.MONTHLY,
        product: {
          identifier: "onemonth_freetrial",
          description: "description",
          title: "title",
          price: 4.5,
          priceString: "$4.5",
          currency_code: "USD",
          introPrice: null
        },
        presentedOfferingContext: {offeringIdentifier: "offering"},
      },
      {
        oldSKU: "viejo",
        prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
      },
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith("$rc_onemonth",{offeringIdentifier: "offering"}, {
      oldSKU: "viejo",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
    }, null, null);
  });

  it("purchaseStoreProduct works", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aProduct = {
      ...productStub,
      presentedOfferingContext: {offeringIdentifier: "the-offerings"}
    }

    await Purchases.purchaseStoreProduct(aProduct)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith(aProduct.identifier, undefined, Purchases.PRODUCT_CATEGORY.SUBSCRIPTION, null, null, {offeringIdentifier: "the-offerings"});
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);
  });

  it("purchaseStoreProduct forwards StoreProductChangeInfo with replacementMode", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aProduct = {
      ...productStub,
      presentedOfferingContext: {offeringIdentifier: "the-offerings"}
    }
    const productChangeInfo = {
      oldProductIdentifier: "old_product",
      replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE
    }

    await Purchases.purchaseStoreProduct(aProduct, productChangeInfo)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith(
      aProduct.identifier,
      productChangeInfo,
      Purchases.PRODUCT_CATEGORY.SUBSCRIPTION,
      null,
      null,
      {offeringIdentifier: "the-offerings"}
    );
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);
  });

  it("purchaseStoreProduct forwards StoreProductChangeInfo with personalized price", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aProduct = {
      ...productStub,
      presentedOfferingContext: {offeringIdentifier: "the-offerings"}
    }
    const productChangeInfo = {
      oldProductIdentifier: "old_product",
      replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE
    }

    await Purchases.purchaseStoreProduct(aProduct, productChangeInfo, true)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith(
      aProduct.identifier,
      productChangeInfo,
      Purchases.PRODUCT_CATEGORY.SUBSCRIPTION,
      null,
      {isPersonalizedPrice: true},
      {offeringIdentifier: "the-offerings"}
    );
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);
  });

  it("purchaseStoreProduct still forwards legacy GoogleProductChangeInfo", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aProduct = {
      ...productStub,
      presentedOfferingContext: {offeringIdentifier: "the-offerings"}
    }
    const googleProductChangeInfo = {
      oldProductIdentifier: "old_product",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_WITH_TIME_PRORATION
    }

    await Purchases.purchaseStoreProduct(aProduct, googleProductChangeInfo)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith(
      aProduct.identifier,
      googleProductChangeInfo,
      Purchases.PRODUCT_CATEGORY.SUBSCRIPTION,
      null,
      null,
      {offeringIdentifier: "the-offerings"}
    );
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);
  });

  it("purchaseStoreProduct forwards null productChangeInfo as null", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aProduct = {
      ...productStub,
      presentedOfferingContext: {offeringIdentifier: "the-offerings"}
    }

    await Purchases.purchaseStoreProduct(aProduct, null)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith(
      aProduct.identifier,
      null,
      Purchases.PRODUCT_CATEGORY.SUBSCRIPTION,
      null,
      null,
      {offeringIdentifier: "the-offerings"}
    );
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);
  });

  it("purchasePackage works", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub,
      transaction: transactionStub
    });

    await Purchases.purchasePackage(
      {
        identifier: "$rc_onemonth",
        packageType: Purchases.PACKAGE_TYPE.MONTHLY,
        product: {
          identifier: "onemonth_freetrial",
          description: "description",
          title: "title",
          price: 4.5,
          priceString: "$4.5",
          currencyCode: "USD",
          introPrice: null
        },
        presentedOfferingContext: {offeringIdentifier: "offering"},
      });

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith("$rc_onemonth", {offeringIdentifier: "offering"}, undefined, null, null);
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(1);

    await Purchases.purchasePackage(
      {
        identifier: "$rc_onemonth",
        packageType: Purchases.PACKAGE_TYPE.MONTHLY,
        product: {
          identifier: "onemonth_freetrial",
          description: "description",
          title: "title",
          price: 4.5,
          priceString: "$4.5",
          currency_code: "USD",
          introPrice: null
        },
        presentedOfferingContext: {offeringIdentifier: "offering"},
      },
      {
        oldSKU: "viejo",
        prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
      },
    );

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith("$rc_onemonth", {offeringIdentifier: "offering"}, {
      oldSKU: "viejo",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
    }, null, null);
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(2);
    await Purchases.purchasePackage(
      {
        identifier: "$rc_onemonth",
        packageType: Purchases.PACKAGE_TYPE.MONTHLY,
        product: {
          identifier: "onemonth_freetrial",
          description: "description",
          title: "title",
          price: 4.5,
          priceString: "$4.5",
          currency_code: "USD",
          introPrice: null
        },
        presentedOfferingContext: {offeringIdentifier: "offering"},
      },
      {
        oldProductIdentifier: "viejo",
        prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
      },
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith("$rc_onemonth", {offeringIdentifier: "offering"}, {
      oldProductIdentifier: "viejo",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
    }, null, null);
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(3);
  });

  it("purchasePackage forwards StoreProductChangeInfo with replacementMode", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aPackage = {
      identifier: "$rc_onemonth",
      packageType: Purchases.PACKAGE_TYPE.MONTHLY,
      product: productStub,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    }
    const productChangeInfo = {
      oldProductIdentifier: "old_product",
      replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE
    }

    await Purchases.purchasePackage(aPackage, null, productChangeInfo)

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith(
      "$rc_onemonth",
      {offeringIdentifier: "offering"},
      productChangeInfo,
      null,
      null
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(1);
  });

  it("purchasePackage does not send web product change info to the native module", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aPackage = {
      identifier: "$rc_onemonth",
      packageType: Purchases.PACKAGE_TYPE.MONTHLY,
      product: productStub,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    };

    await Purchases.purchasePackage(aPackage, null, null, null, {
      subscriptionId: "sub_monthly",
      subscriberToken: "subscriber-token",
    });

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith(
      "$rc_onemonth",
      {offeringIdentifier: "offering"},
      null,
      null,
      null
    );
  });

  it("purchasePackage forwards StoreProductChangeInfo with personalized price", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aPackage = {
      identifier: "$rc_onemonth",
      packageType: Purchases.PACKAGE_TYPE.MONTHLY,
      product: productStub,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    }
    const productChangeInfo = {
      oldProductIdentifier: "old_product",
      replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE
    }

    await Purchases.purchasePackage(aPackage, null, productChangeInfo, true)

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith(
      "$rc_onemonth",
      {offeringIdentifier: "offering"},
      productChangeInfo,
      null,
      {isPersonalizedPrice: true}
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(1);
  });

  it("purchasePackage still forwards legacy GoogleProductChangeInfo", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aPackage = {
      identifier: "$rc_onemonth",
      packageType: Purchases.PACKAGE_TYPE.MONTHLY,
      product: productStub,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    }
    const googleProductChangeInfo = {
      oldProductIdentifier: "old_product",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_WITH_TIME_PRORATION
    }

    await Purchases.purchasePackage(aPackage, null, googleProductChangeInfo)

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith(
      "$rc_onemonth",
      {offeringIdentifier: "offering"},
      googleProductChangeInfo,
      null,
      null
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(1);
  });

  it("purchasePackage forwards null productChangeInfo as null", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const aPackage = {
      identifier: "$rc_onemonth",
      packageType: Purchases.PACKAGE_TYPE.MONTHLY,
      product: productStub,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    }

    await Purchases.purchasePackage(aPackage, null, null)

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith(
      "$rc_onemonth",
      {offeringIdentifier: "offering"},
      null,
      null,
      null
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(1);
  });

  it("purchaseSubscriptionOption works", async () => {
    Platform.OS = "android";
    NativeModules.RNPurchases.purchaseSubscriptionOption.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const billingPeriod = {
      "unit": "MONTH",
      "value": 1,
      "iso8601": "P1M"
    };
    const phase = {
      "billingPeriod": billingPeriod,
      "recurrenceMode": 1,
      "billingCycleCount": 0,
      "price": {
          "formatted": "$4.99",
          "amountMicros": 49900000,
          "currencyCode": "USD"
      },
      "offerPaymentMode": null
    };

    await Purchases.purchaseSubscriptionOption(
      {
        id: "monthly",
        storeProductId: "gold:monthly",
        productId: "gold",
        pricingPhases: [phase],
        tags: [],
        isBasePlan: true,
        billingPeriod: billingPeriod,
        isPrePaid: false,
        fullPricePhase: phase,
        freePhase: null,
        introPhase: null,
        presentedOfferingIdentifier: null
      });

    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledWith("gold", "monthly", undefined, null, null, undefined);
    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledTimes(1);

    await Purchases.purchaseSubscriptionOption(
      {
        id: "monthly",
        storeProductId: "gold:monthly",
        productId: "gold",
        pricingPhases: [phase],
        tags: [],
        isBasePlan: true,
        billingPeriod: billingPeriod,
        isPrePaid: false,
        fullPricePhase: phase,
        freePhase: null,
        introPhase: null,
        presentedOfferingContext: {offeringIdentifier: "offering"},
      },
      {
        oldProductIdentifier: "viejo",
        prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
      },
      true
    );

    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledWith("gold", "monthly", {
      oldProductIdentifier: "viejo",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_AND_CHARGE_FULL_PRICE
    }, null, {isPersonalizedPrice: true}, {offeringIdentifier: "offering"});
    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledTimes(2);
  });

  it("purchaseSubscriptionOption forwards StoreProductChangeInfo with replacementMode", async () => {
    Platform.OS = "android";
    NativeModules.RNPurchases.purchaseSubscriptionOption.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const billingPeriod = {
      "unit": "MONTH",
      "value": 1,
      "iso8601": "P1M"
    };
    const phase = {
      "billingPeriod": billingPeriod,
      "recurrenceMode": 1,
      "billingCycleCount": 0,
      "price": {
          "formatted": "$4.99",
          "amountMicros": 49900000,
          "currencyCode": "USD"
      },
      "offerPaymentMode": null
    };
    const subscriptionOption = {
      id: "monthly",
      storeProductId: "gold:monthly",
      productId: "gold",
      pricingPhases: [phase],
      tags: [],
      isBasePlan: true,
      billingPeriod: billingPeriod,
      isPrePaid: false,
      fullPricePhase: phase,
      freePhase: null,
      introPhase: null,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    };
    const productChangeInfo = {
      oldProductIdentifier: "old_product",
      replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE
    };

    await Purchases.purchaseSubscriptionOption(subscriptionOption, productChangeInfo);

    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledWith(
      "gold",
      "monthly",
      productChangeInfo,
      null,
      null,
      {offeringIdentifier: "offering"}
    );
    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledTimes(1);
  });

  it("purchaseSubscriptionOption forwards StoreProductChangeInfo with personalized price", async () => {
    Platform.OS = "android";
    NativeModules.RNPurchases.purchaseSubscriptionOption.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const billingPeriod = {
      "unit": "MONTH",
      "value": 1,
      "iso8601": "P1M"
    };
    const phase = {
      "billingPeriod": billingPeriod,
      "recurrenceMode": 1,
      "billingCycleCount": 0,
      "price": {
          "formatted": "$4.99",
          "amountMicros": 49900000,
          "currencyCode": "USD"
      },
      "offerPaymentMode": null
    };
    const subscriptionOption = {
      id: "monthly",
      storeProductId: "gold:monthly",
      productId: "gold",
      pricingPhases: [phase],
      tags: [],
      isBasePlan: true,
      billingPeriod: billingPeriod,
      isPrePaid: false,
      fullPricePhase: phase,
      freePhase: null,
      introPhase: null,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    };
    const productChangeInfo = {
      oldProductIdentifier: "old_product",
      replacementMode: Purchases.STORE_REPLACEMENT_MODE.CHARGE_FULL_PRICE
    };

    await Purchases.purchaseSubscriptionOption(subscriptionOption, productChangeInfo, true);

    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledWith(
      "gold",
      "monthly",
      productChangeInfo,
      null,
      {isPersonalizedPrice: true},
      {offeringIdentifier: "offering"}
    );
    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledTimes(1);
  });

  it("purchaseSubscriptionOption still forwards legacy GoogleProductChangeInfo", async () => {
    Platform.OS = "android";
    NativeModules.RNPurchases.purchaseSubscriptionOption.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const billingPeriod = {
      "unit": "MONTH",
      "value": 1,
      "iso8601": "P1M"
    };
    const phase = {
      "billingPeriod": billingPeriod,
      "recurrenceMode": 1,
      "billingCycleCount": 0,
      "price": {
          "formatted": "$4.99",
          "amountMicros": 49900000,
          "currencyCode": "USD"
      },
      "offerPaymentMode": null
    };
    const subscriptionOption = {
      id: "monthly",
      storeProductId: "gold:monthly",
      productId: "gold",
      pricingPhases: [phase],
      tags: [],
      isBasePlan: true,
      billingPeriod: billingPeriod,
      isPrePaid: false,
      fullPricePhase: phase,
      freePhase: null,
      introPhase: null,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    };
    const googleProductChangeInfo = {
      oldProductIdentifier: "old_product",
      prorationMode: Purchases.PRORATION_MODE.IMMEDIATE_WITH_TIME_PRORATION
    };

    await Purchases.purchaseSubscriptionOption(subscriptionOption, googleProductChangeInfo);

    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledWith(
      "gold",
      "monthly",
      googleProductChangeInfo,
      null,
      null,
      {offeringIdentifier: "offering"}
    );
    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledTimes(1);
  });

  it("purchaseSubscriptionOption forwards null productChangeInfo as null", async () => {
    Platform.OS = "android";
    NativeModules.RNPurchases.purchaseSubscriptionOption.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub,
      transaction: transactionStub
    });

    const billingPeriod = {
      "unit": "MONTH",
      "value": 1,
      "iso8601": "P1M"
    };
    const phase = {
      "billingPeriod": billingPeriod,
      "recurrenceMode": 1,
      "billingCycleCount": 0,
      "price": {
          "formatted": "$4.99",
          "amountMicros": 49900000,
          "currencyCode": "USD"
      },
      "offerPaymentMode": null
    };
    const subscriptionOption = {
      id: "monthly",
      storeProductId: "gold:monthly",
      productId: "gold",
      pricingPhases: [phase],
      tags: [],
      isBasePlan: true,
      billingPeriod: billingPeriod,
      isPrePaid: false,
      fullPricePhase: phase,
      freePhase: null,
      introPhase: null,
      presentedOfferingContext: {offeringIdentifier: "offering"},
    };

    await Purchases.purchaseSubscriptionOption(subscriptionOption, null);

    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledWith(
      "gold",
      "monthly",
      null,
      null,
      null,
      {offeringIdentifier: "offering"}
    );
    expect(NativeModules.RNPurchases.purchaseSubscriptionOption).toBeCalledTimes(1);
  });

  it("restorePurchases works", async () => {
    NativeModules.RNPurchases.restorePurchases.mockResolvedValueOnce(customerInfoStub);

    const customerInfo = await Purchases.restorePurchases();

    expect(NativeModules.RNPurchases.restorePurchases).toBeCalledTimes(1);
    expect(customerInfo).toEqual(customerInfoStub);
  })

  it("getAppUserID works", async () => {
    NativeModules.RNPurchases.getAppUserID.mockResolvedValueOnce("123");

    const appUserID = await Purchases.getAppUserID()

    expect(NativeModules.RNPurchases.getAppUserID).toBeCalledTimes(1);
    expect(appUserID).toEqual("123");
  })

  describe("when calling logIn", () => {
    it("throws an error if the appUserID is not a string", () => {
      expect(async () => {
        await Purchases.logIn(123)
      }).rejects.toThrowError();

      expect(async () => {
        await Purchases.logIn()
      }).rejects.toThrowError();

      expect(async () => {
        await Purchases.logIn(null)
      }).rejects.toThrowError();
    });

    it("returns the correct LogInResult if successful", async () => {
      const mockCreated = (Math.random() < 0.5);

      NativeModules.RNPurchases.logIn.mockResolvedValueOnce({
        created: mockCreated,
        customerInfo: customerInfoStub
      });

      const logInResult = await Purchases.logIn("myUser");

      expect(logInResult.created).toBe(mockCreated);
      expect(logInResult.customerInfo).toBe(customerInfoStub);
      expect(NativeModules.RNPurchases.logIn).toBeCalledTimes(1);
    });
  });

  describe("when calling logOut", () => {
    it("correctly passes the call to the native module and returns the value", async () => {
      NativeModules.RNPurchases.logOut.mockResolvedValueOnce(customerInfoStub);

      const customerInfo = await Purchases.logOut();

      expect(customerInfo).toBe(customerInfoStub);
      expect(NativeModules.RNPurchases.logOut).toBeCalledTimes(1);
    });
  });

  describe("IAM authentication", () => {
    const identity = {source: "google", token: "id-token"};

    it("exports IDENTITY_SOURCE as a runtime value", () => {
      const {IDENTITY_SOURCE} = require("../dist/index");
      expect(IDENTITY_SOURCE.SIGN_IN_WITH_APPLE).toEqual("apple");
      expect(Purchases.IDENTITY_SOURCE).toBe(IDENTITY_SOURCE);
    });

    it("logInWithIdentity passes the identity to the native module and returns the customer info", async () => {
      NativeModules.RNPurchases.logInWithIdentity.mockResolvedValueOnce(customerInfoStub);

      const customerInfo = await Purchases.logInWithIdentity(identity);

      expect(NativeModules.RNPurchases.logInWithIdentity).toBeCalledWith(identity);
      expect(customerInfo).toEqual(customerInfoStub);
    });

    it("logInWithIdentity rejects a missing identity", async () => {
      await expect(Purchases.logInWithIdentity(null)).rejects.toThrow("identity needs to be an object");
      expect(NativeModules.RNPurchases.logInWithIdentity).toBeCalledTimes(0);
    });

    it("logInWithIdentity normalizes native rejections", async () => {
      const nativeError = new Error("Unsupported identity source 'nope'.");
      nativeError.code = "12";
      nativeError.userInfo = {code: 12, readableErrorCode: "UNSUPPORTED_ERROR", message: nativeError.message};
      NativeModules.RNPurchases.logInWithIdentity.mockRejectedValueOnce(nativeError);

      await expect(Purchases.logInWithIdentity(identity)).rejects.toMatchObject({
        code: "12",
        readableErrorCode: "UNSUPPORTED_ERROR",
      });
    });

    it("getCurrentAccessToken returns the native token", async () => {
      NativeModules.RNPurchases.getCurrentAccessToken.mockResolvedValueOnce("access-token");
      expect(await Purchases.getCurrentAccessToken()).toEqual("access-token");
    });

    it("getCurrentAccessToken returns null when there's no token", async () => {
      NativeModules.RNPurchases.getCurrentAccessToken.mockResolvedValueOnce(undefined);
      expect(await Purchases.getCurrentAccessToken()).toBeNull();
    });

    it("authentication error listeners receive normalized errors", () => {
      const listener = jest.fn();
      Purchases.addAuthenticationErrorListener(listener);

      nativeEmitter.emit("Purchases-AuthenticationError", {
        code: 39,
        message: "The token is invalid.",
        readableErrorCode: "INVALID_CREDENTIALS_ERROR",
        underlyingErrorMessage: "",
      });

      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        code: "39",
        message: "The token is invalid.",
        readableErrorCode: "INVALID_CREDENTIALS_ERROR",
        userCancelled: false,
      }));
      expect(Purchases.removeAuthenticationErrorListener(listener)).toBe(true);
    });

    it("removing an authentication error listener only removes that listener", () => {
      const removed = jest.fn();
      const kept = jest.fn();
      Purchases.addAuthenticationErrorListener(removed);
      Purchases.addAuthenticationErrorListener(kept);
      expect(Purchases.removeAuthenticationErrorListener(removed)).toBe(true);
      expect(Purchases.removeAuthenticationErrorListener(removed)).toBe(false);

      nativeEmitter.emit("Purchases-AuthenticationError", {code: 39, message: "m"});

      expect(removed).toHaveBeenCalledTimes(0);
      expect(kept).toHaveBeenCalledTimes(1);
      expect(Purchases.removeAuthenticationErrorListener(kept)).toBe(true);
    });

    it("access token listeners receive new and cleared tokens", () => {
      const listener = jest.fn();
      Purchases.addAccessTokenUpdatedListener(listener);

      nativeEmitter.emit("Purchases-AccessTokenUpdated", {accessToken: "new-token"});
      nativeEmitter.emit("Purchases-AccessTokenUpdated", {accessToken: null});

      expect(listener).toHaveBeenNthCalledWith(1, "new-token");
      expect(listener).toHaveBeenNthCalledWith(2, null);
      expect(Purchases.removeAccessTokenUpdatedListener(listener)).toBe(true);
    });

    it("removing an access token listener only removes that listener", () => {
      const removed = jest.fn();
      const kept = jest.fn();
      Purchases.addAccessTokenUpdatedListener(removed);
      Purchases.addAccessTokenUpdatedListener(kept);
      expect(Purchases.removeAccessTokenUpdatedListener(removed)).toBe(true);
      expect(Purchases.removeAccessTokenUpdatedListener(removed)).toBe(false);

      nativeEmitter.emit("Purchases-AccessTokenUpdated", {accessToken: "new-token"});

      expect(removed).toHaveBeenCalledTimes(0);
      expect(kept).toHaveBeenCalledWith("new-token");
      expect(Purchases.removeAccessTokenUpdatedListener(kept)).toBe(true);
    });

    it("adding a non-function listener throws", () => {
      expect(() => Purchases.addAuthenticationErrorListener("nope")).toThrow();
      expect(() => Purchases.addAccessTokenUpdatedListener("nope")).toThrow();
    });
  });

  it("setDebugLogsEnabled works", () => {
    Purchases.setDebugLogsEnabled(true)

    expect(NativeModules.RNPurchases.setDebugLogsEnabled).toBeCalledWith(true);
    expect(NativeModules.RNPurchases.setDebugLogsEnabled).toBeCalledTimes(1);

    Purchases.setDebugLogsEnabled(false)

    expect(NativeModules.RNPurchases.setDebugLogsEnabled).toBeCalledWith(false);
    expect(NativeModules.RNPurchases.setDebugLogsEnabled).toBeCalledTimes(2);
  });

  it("setLogLevel verbose", () => {
    const Purchases = require("../dist/index").default;

    Purchases.setLogLevel(Purchases.LOG_LEVEL.VERBOSE);

    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledWith("VERBOSE");
    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledTimes(1);
  });

  it("setLogLevel verbose", () => {
    const Purchases = require("../dist/index").default;

    Purchases.setLogLevel(Purchases.LOG_LEVEL.VERBOSE);

    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledWith("VERBOSE");
    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledTimes(1);
  });

  it("setLogLevel debug", () => {
    const Purchases = require("../dist/index").default;

    Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);

    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledWith("DEBUG");
    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledTimes(1);
  });

  it("setLogLevel info", () => {
    const Purchases = require("../dist/index").default;

    Purchases.setLogLevel(Purchases.LOG_LEVEL.INFO);

    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledWith("INFO");
    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledTimes(1);
  });

  it("setLogLevel warning", () => {
    const Purchases = require("../dist/index").default;

    Purchases.setLogLevel(Purchases.LOG_LEVEL.WARN);

    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledWith("WARN");
    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledTimes(1);
  });

  it("setLogLevel error", () => {
    const Purchases = require("../dist/index").default;

    Purchases.setLogLevel(Purchases.LOG_LEVEL.ERROR);

    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledWith("ERROR");
    expect(NativeModules.RNPurchases.setLogLevel).toBeCalledTimes(1);
  });

  describe("setLogHandler", () => {
    const Purchases = require("../dist/index").default;

    const logDetailsStub = {logLevel: Purchases.LOG_LEVEL.INFO, message: "a message"}

    for (const logLevel of Object.keys(Purchases.LOG_LEVEL)) {
      it(`setLogHandler fires the callback for ${logLevel} logs`, () => {
        let receivedLogLevel;
        Purchases.setLogHandler((logLevel, message) => {
          receivedLogLevel = logLevel
          expect(message).toEqual(logDetailsStub.message);
        });
        nativeEmitter.emit("Purchases-LogHandlerEvent", {...logDetailsStub, logLevel});

        expect(NativeModules.RNPurchases.setLogHandler).toBeCalledTimes(1);

        expect(receivedLogLevel).toEqual(logLevel);
      });
    }

  });

  it("getCustomerInfo works", async () => {
    NativeModules.RNPurchases.getCustomerInfo.mockResolvedValueOnce(customerInfoStub);

    const customerInfo = await Purchases.getCustomerInfo();

    expect(NativeModules.RNPurchases.getCustomerInfo).toBeCalledTimes(1);
    expect(customerInfo).toEqual(customerInfoStub);
  })

  it("configure passes undefined appUserID to native when none is given", async () => {
    Purchases.configure({apiKey: "key"});
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", undefined, "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, undefined, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);
  })

  it("configure forwards deviceIdentifierCollectionMode to native", async () => {
    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      deviceIdentifierCollectionMode: Purchases.DEVICE_IDENTIFIER_COLLECTION_MODE.FUNCTIONAL,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, undefined, false, false, undefined, undefined, false, true, undefined, false, undefined, "FUNCTIONAL", undefined);
  })

  it("configure works", async () => {
    const defaultVerificationMode = undefined

    Purchases.configure({apiKey: "key", appUserID: "user"});
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      purchasesAreCompletedBy: {
        type: PURCHASES_ARE_COMPLETED_BY_TYPE.MY_APP,
        storeKitVersion: STOREKIT_VERSION.STOREKIT_1,
      },
      storeKitVersion: STOREKIT_VERSION.DEFAULT,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "MY_APP", undefined, "STOREKIT_1", false, undefined, undefined, true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      purchasesAreCompletedBy: PURCHASES_ARE_COMPLETED_BY_TYPE.REVENUECAT,
      userDefaultsSuiteName: "suite name",
      storeKitVersion: STOREKIT_VERSION.DEFAULT,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", "suite name", "DEFAULT", false, undefined, undefined, true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      purchasesAreCompletedBy: PURCHASES_ARE_COMPLETED_BY_TYPE.REVENUECAT,
      userDefaultsSuiteName: "suite name",
      storeKitVersion: STOREKIT_VERSION.DEFAULT,
      useAmazon: true,
      shouldShowInAppMessagesAutomatically: true,
      entitlementVerificationMode:
        Purchases.ENTITLEMENT_VERIFICATION_MODE.INFORMATIONAL,
      pendingTransactionsForPrepaidPlansEnabled: true,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", "suite name", "DEFAULT", true, undefined, undefined, true, Purchases.ENTITLEMENT_VERIFICATION_MODE.INFORMATIONAL, true, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      purchasesAreCompletedBy: PURCHASES_ARE_COMPLETED_BY_TYPE.REVENUECAT,
      userDefaultsSuiteName: "suite name",
      storeKitVersion: STOREKIT_VERSION.DEFAULT,
      useAmazon: true,
      shouldShowInAppMessagesAutomatically: false,
      diagnosticsEnabled: true,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", "suite name", "DEFAULT", true, undefined, undefined, false, defaultVerificationMode, false, true, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      purchasesAreCompletedBy: PURCHASES_ARE_COMPLETED_BY_TYPE.REVENUECAT,
      userDefaultsSuiteName: "suite name",
      storeKitVersion: STOREKIT_VERSION.DEFAULT,
      useAmazon: true,
      shouldShowInAppMessagesAutomatically: false,
      diagnosticsEnabled: true,
      automaticDeviceIdentifierCollectionEnabled: false,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", "suite name", "DEFAULT", true, undefined, undefined, false, defaultVerificationMode, false, true, false, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      purchasesAreCompletedBy: PURCHASES_ARE_COMPLETED_BY_TYPE.REVENUECAT,
      userDefaultsSuiteName: "suite name",
      storeKitVersion: STOREKIT_VERSION.DEFAULT,
      useAmazon: true,
      shouldShowInAppMessagesAutomatically: false,
      diagnosticsEnabled: true,
      automaticDeviceIdentifierCollectionEnabled: false,
      preferredUILocaleOverride: "es_ES",
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", "suite name", "DEFAULT", true, undefined, undefined, false, defaultVerificationMode, false, true, false, "es_ES", false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      useExternalPurchaseCustomLinks: true,
      enableExternalPurchasesInSimulator: false,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, defaultVerificationMode, false, false, undefined, undefined, true, false, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      entitlementVerificationMode:
        Purchases.ENTITLEMENT_VERIFICATION_MODE.DISABLED,
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, Purchases.ENTITLEMENT_VERIFICATION_MODE.DISABLED, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      dangerousSettings: {
        forceAllowTestStoreInReleaseBuilds: true,
      },
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, defaultVerificationMode, false, false, undefined, undefined, false, true, {forceAllowTestStoreInReleaseBuilds: true}, false, undefined, undefined, undefined);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("forceAllowTestStoreInReleaseBuilds"));
    warnSpy.mockRestore();

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      iamEnabled: true,
      keychainAccessGroup: "group.com.example",
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, undefined, undefined, true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, true, "group.com.example", undefined, undefined);

    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledTimes(11);
  })

  it("configure passes Galaxy store and billing mode through", async () => {
    const defaultVerificationMode = undefined

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      store: "GALAXY",
      galaxyBillingMode: "PRODUCTION",
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, "GALAXY", "PRODUCTION", true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      store: "GALAXY",
      galaxyBillingMode: "TEST",
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, "GALAXY", "TEST", true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    Purchases.configure({
      apiKey: "key",
      appUserID: "user",
      store: "GALAXY",
      galaxyBillingMode: "ALWAYS_FAIL",
    });
    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledWith("key", "user", "REVENUECAT", undefined, "DEFAULT", false, "GALAXY", "ALWAYS_FAIL", true, defaultVerificationMode, false, false, undefined, undefined, false, true, undefined, false, undefined, undefined, undefined);

    expect(NativeModules.RNPurchases.setupPurchases).toBeCalledTimes(3);
  })

  it("cancelled purchaseProduct sets userCancelled in the error", () => {
    NativeModules.RNPurchases.purchaseProduct.mockRejectedValueOnce({
      code: "1",
      message: "User cancelled",
      readableErrorCode: "USER_CANCELLED",
      underlyingErrorMessage: "The user cancelled",
    });

    return expect(Purchases.purchaseProduct("onemonth_freetrial")).rejects.toEqual({
      code: Purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR,
      message: "User cancelled",
      readableErrorCode: "USER_CANCELLED",
      underlyingErrorMessage: "The user cancelled",
      userCancelled: true,
      userInfo: { readableErrorCode: "USER_CANCELLED" }
    });
  });

  it("cancelled purchasePackage sets userCancelled in the error", async () => {
    NativeModules.RNPurchases.purchasePackage.mockRejectedValueOnce({
      code: "1",
      message: "User cancelled",
      readableErrorCode: "USER_CANCELLED",
      underlyingErrorMessage: "The user cancelled",
    });

    return expect(async () => {
      await Purchases.purchasePackage("onemonth_freetrial")
    }).rejects.toEqual({
      code: Purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR,
      message: "User cancelled",
      readableErrorCode: "USER_CANCELLED",
      underlyingErrorMessage: "The user cancelled",
      userCancelled: true,
      userInfo: { readableErrorCode: "USER_CANCELLED" }
    });
  });

  it("successful purchase works", () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValueOnce({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub
    });

    return expect(Purchases.purchaseProduct("onemonth_freetrial")).resolves.toEqual({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub
    });
  })

  it("syncpurchases works for android", async () => {
    Platform.OS = "android";

    await Purchases.syncPurchases();

    expect(NativeModules.RNPurchases.syncPurchases).toBeCalledTimes(1);
  })

  it("syncpurchases works for ios", async () => {
    Platform.OS = "ios";

    await Purchases.syncPurchases();

    expect(NativeModules.RNPurchases.syncPurchases).toBeCalledTimes(1);
  })

  it("syncObserverModeAmazonPurchase works for android", async () => {
    Platform.OS = "android";

    await Purchases.syncObserverModeAmazonPurchase(
      "productID_test",
      "receiptID_test",
      "amazonUserID_test",
      "isoCurrencyCode_test",
      3.4
    );

    expect(NativeModules.RNPurchases.syncObserverModeAmazonPurchase).toBeCalledTimes(1);
    expect(NativeModules.RNPurchases.syncObserverModeAmazonPurchase).toBeCalledWith(
      "productID_test",
      "receiptID_test",
      "amazonUserID_test",
      "isoCurrencyCode_test",
      3.4
    );
  });

  it("syncObserverModeAmazonPurchase throws UninitializedError if called before configuring", async () => {
    Platform.OS = "android";

    NativeModules.RNPurchases.isConfigured.mockResolvedValue(false);

    const expected = new Purchases.UninitializedPurchasesError();

    await Purchases.syncObserverModeAmazonPurchase(
      "productID_test",
      "receiptID_test",
      "amazonUserID_test",
      "isoCurrencyCode_test",
      3.4
    )
      .then(() => {
        fail(`${allPropertyNames[i]} should have failed`);
      })
      .catch((error) => {
        expect(error.name).toEqual(expected.name);
        expect(error.message).toEqual(expected.message);
      });
  });

  it("syncObserverModeAmazonPurchase throws UnsupportedPlatformError for ios", async () => {
    Platform.OS = "ios";

    try {
      await Purchases.syncObserverModeAmazonPurchase(
        "productID_test",
        "receiptID_test",
        "amazonUserID_test",
        "isoCurrencyCode_test",
        3.4
      );
      fail("expected error");
    } catch (error) {
      if (!(error instanceof UnsupportedPlatformError)) {
        fail("expected UnsupportedPlatformException");
      }
    }
  });

  const syncAmazonPurchaseOptions = {
    productID: "productID_test",
    receiptID: "receiptID_test",
    amazonUserID: "amazonUserID_test",
    isoCurrencyCode: "isoCurrencyCode_test",
    price: 3.4,
    purchaseTime: 1700000000000,
  };

  it("syncAmazonPurchase works for android", async () => {
    Platform.OS = "android";

    await Purchases.syncAmazonPurchase(syncAmazonPurchaseOptions);

    expect(NativeModules.RNPurchases.syncAmazonPurchase).toBeCalledTimes(1);
    expect(NativeModules.RNPurchases.syncAmazonPurchase).toBeCalledWith(syncAmazonPurchaseOptions);
  })

  it("syncAmazonPurchase rejects when the native module rejects", async () => {
    Platform.OS = "android";

    NativeModules.RNPurchases.syncAmazonPurchase.mockRejectedValueOnce({
      code: "InvalidArguments",
      message: "syncAmazonPurchase requires productID, receiptID, amazonUserID and purchaseTime",
    });

    await expect(Purchases.syncAmazonPurchase(syncAmazonPurchaseOptions)).rejects.toMatchObject({
      message: "syncAmazonPurchase requires productID, receiptID, amazonUserID and purchaseTime",
    });
  });

  it("syncAmazonPurchase throws UninitializedError if called before configuring", async () => {
    Platform.OS = "android";

    NativeModules.RNPurchases.isConfigured.mockResolvedValue(false);

    const expected = new Purchases.UninitializedPurchasesError();

    await Purchases.syncAmazonPurchase(syncAmazonPurchaseOptions)
      .then(() => {
        fail(`${allPropertyNames[i]} should have failed`);
      })
      .catch((error) => {
        expect(error.name).toEqual(expected.name);
        expect(error.message).toEqual(expected.message);
      });
  });

  it("syncAmazonPurchase throws UnsupportedPlatformError for ios", async () => {
    Platform.OS = "ios";

    try {
      await Purchases.syncAmazonPurchase(syncAmazonPurchaseOptions);
      fail("expected error");
    } catch (error) {
      if (!(error instanceof UnsupportedPlatformError)) {
        fail("expected UnsupportedPlatformException");
      }
    }
  });

  it("checkTrialOrIntroductoryPriceEligibility works", async () => {
    await Purchases.checkTrialOrIntroductoryPriceEligibility(["monthly"])

    expect(NativeModules.RNPurchases.checkTrialOrIntroductoryPriceEligibility).toBeCalledWith(["monthly"]);
  })

  it("getPromotionalOffer works", async () => {
    NativeModules.RNPurchases.getPromotionalOffer.mockResolvedValue(promotionalOfferStub);

    const aProduct = {
      ...productStub,
      discounts: [discountStub]
    }

    await Purchases.getPromotionalOffer(aProduct, discountStub)

    expect(NativeModules.RNPurchases.getPromotionalOffer).toBeCalledWith(aProduct.identifier, discountStub.identifier);
    expect(NativeModules.RNPurchases.getPromotionalOffer).toBeCalledTimes(1);
  });

  it("getPromotionalOffer returns undefined for Android", async () => {
    Platform.OS = "android";

    let promotionalOffer = await Purchases.getPromotionalOffer(productStub, discountStub);

    expect(promotionalOffer).toEqual(undefined)
    expect(NativeModules.RNPurchases.getPromotionalOffer).toBeCalledTimes(0);
  });

  it("getPromotionalOffer throws error when null discount", async () => {
    Platform.OS = "ios";

    await expect(Purchases.getPromotionalOffer(productStub, null))
      .rejects
      .toThrow("A discount is required");

    await expect(Purchases.getPromotionalOffer(productStub))
      .rejects
      .toThrow("A discount is required");

    expect(NativeModules.RNPurchases.getPromotionalOffer).toBeCalledTimes(0);
  });

  it("purchaseDiscountedProduct works", async () => {
    NativeModules.RNPurchases.purchaseProduct.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub
    });

    const aProduct = {
      ...productStub,
      discounts: [discountStub],
      presentedOfferingIdentifier: null
    }

    await Purchases.purchaseDiscountedProduct(aProduct, promotionalOfferStub)

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledWith(aProduct.identifier, null, null, promotionalOfferStub.timestamp.toString(), null, undefined);
    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(1);
  });

  it("purchaseDiscountedProduct throws if null or undefined discount", async () => {
    await expect(Purchases.purchaseDiscountedProduct(productStub, null))
      .rejects
      .toThrow("A discount is required");

    await expect(Purchases.purchaseDiscountedProduct(productStub))
      .rejects
      .toThrow("A discount is required");

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(0);
  });

  it("purchaseDiscountedPackage works", async () => {
    NativeModules.RNPurchases.purchasePackage.mockResolvedValue({
      purchasedProductIdentifier: "123",
      customerInfo: customerInfoStub
    });

    const aProduct = {
      ...productStub,
      discounts: [discountStub]
    }

    const aPackage = {
      ...packagestub,
      product: aProduct
    }

    await Purchases.purchaseDiscountedPackage(aPackage, promotionalOfferStub)

    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledWith(
      aPackage.identifier,
      aPackage.presentedOfferingContext,
      null,
      promotionalOfferStub.timestamp.toString(),
      null
    );
    expect(NativeModules.RNPurchases.purchasePackage).toBeCalledTimes(1);

  });

  it("purchaseDiscountedPackage throws if null or undefined discount", async () => {
    await expect(Purchases.purchaseDiscountedPackage(packagestub, null))
      .rejects
      .toThrow("A discount is required");

    await expect(Purchases.purchaseDiscountedPackage(packagestub))
      .rejects
      .toThrow("A discount is required");

    expect(NativeModules.RNPurchases.purchaseProduct).toBeCalledTimes(0);
  });

  describe("invalidate customer info cache", () => {
    describe("when invalidateCustomerInfoCache is called", () => {
      it("makes the right call to Purchases", async () => {
        await Purchases.invalidateCustomerInfoCache();

        expect(NativeModules.RNPurchases.invalidateCustomerInfoCache).toBeCalledTimes(1);
      });
    });
  });

  describe("setAttributes", () => {
    describe("when setAttributes is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributes = {band: "AirBourne", song: "Back in the game"}

        await Purchases.setAttributes(attributes);

        expect(NativeModules.RNPurchases.setAttributes).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setAttributes).toBeCalledWith(attributes);
      });
    });
  });

  describe("setEmail", () => {
    describe("when setEmail is called", () => {
      it("makes the right call to Purchases", async () => {
        const email = "garfield@revenuecat.com";

        await Purchases.setEmail(email);

        expect(NativeModules.RNPurchases.setEmail).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setEmail).toBeCalledWith(email);
      });
    });
  });

  describe("setPhoneNumber", () => {
    describe("when setPhoneNumber is called", () => {
      it("makes the right call to Purchases", async () => {
        const phoneNumber = "+123456789";

        await Purchases.setPhoneNumber(phoneNumber);

        expect(NativeModules.RNPurchases.setPhoneNumber).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setPhoneNumber).toBeCalledWith(phoneNumber);
      });
    });
  });

  describe("setDisplayName", () => {
    describe("when setDisplayName is called", () => {
      it("makes the right call to Purchases", async () => {
        const displayName = "Garfield";

        await Purchases.setDisplayName(displayName);

        expect(NativeModules.RNPurchases.setDisplayName).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setDisplayName).toBeCalledWith(displayName);
      });
    });
  });

  describe("setPushToken", () => {
    describe("when setPushToken is called", () => {
      it("makes the right call to Purchases", async () => {
        const pushToken = "65a1ds56adsgh6954asd";

        await Purchases.setPushToken(pushToken);

        expect(NativeModules.RNPurchases.setPushToken).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setPushToken).toBeCalledWith(pushToken);
      });
    });
  });

  describe("canMakePayments", () => {
    describe("when no parameters are passed", () => {
      it("calls Purchases with empty list", () => {
        Purchases.canMakePayments();

        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledWith([]);
      });
    });
    describe("when empty list is passed", () => {
      it("calls Purchases with empty list", () => {
        Purchases.canMakePayments([]);

        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledWith([]);
      });
    });
    describe("when list of parameters are passed", () => {
      it("calls Purchases with list of features", () => {
        Purchases.canMakePayments([Purchases.BILLING_FEATURE.SUBSCRIPTIONS]);

        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledWith([0]);
      });
    });
    describe("when list of parameters are passed", () => {
      it("parameters are mapped successfully", () => {
        Purchases.canMakePayments([Purchases.BILLING_FEATURE.SUBSCRIPTIONS,
          Purchases.BILLING_FEATURE.PRICE_CHANGE_CONFIRMATION,
          Purchases.BILLING_FEATURE.SUBSCRIPTIONS_ON_VR,
          Purchases.BILLING_FEATURE.SUBSCRIPTIONS_UPDATE,
          Purchases.BILLING_FEATURE.IN_APP_ITEMS_ON_VR,
        ]);

        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.canMakePayments).toBeCalledWith([0, 4, 3, 1, 2]);
      });
    });
  });

  describe("isConfigured", () => {
    describe("when Purchases is configured", () => {
      it("isConfigured returns true", async () => {
        const isConfigured = await Purchases.isConfigured();

        expect(NativeModules.RNPurchases.isConfigured).toBeCalledTimes(1);
        expect(isConfigured).toBeTruthy();
      });
    });
    describe("when Purchases is not configured", () => {
      it("isConfigured returns false", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

        const isConfigured = await Purchases.isConfigured();

        expect(NativeModules.RNPurchases.isConfigured).toBeCalledTimes(1);
        expect(isConfigured).toBeFalsy();
      });
    });
  });

  describe("UninitializedError is thrown", () => {
    function isFunction(functionToCheck) {
      return functionToCheck && {}.toString.call(functionToCheck) === '[object Function]';
    }

    Purchases = require("../dist/index").default;

    const allPropertyNames = Object.getOwnPropertyNames(Purchases);

    // This functions should skip the test since they not required an instance of Purchases
    const excludedFunctionNames = [
      "configure",
      "setSimulatesAskToBuyInSandbox",
      "addCustomerInfoUpdateListener",
      "removeCustomerInfoUpdateListener",
      "addShouldPurchasePromoProductListener",
      "removeShouldPurchasePromoProductListener",
      "setAutomaticAppleSearchAdsAttributionCollection",
      "addAttributionData",
      "setDebugLogsEnabled",
      "setLogLevel",
      "setLogHandler",
      "canMakePayments",
      "UninitializedPurchasesError",
      "UnsupportedPlatformError",
      "throwIfNotConfigured",
      "throwIfAndroidPlatform",
      "throwIfIOSPlatform",
      "convertIntToRefundRequestStatus",
      "isConfigured",
      "setProxyURL",
      "isPurchasesAreCompletedByMyApp",
      "parseAsWebPurchaseRedemption",
      "removeTrackedEventListener",
      "removeDebugEventListener",
      "addAuthenticationErrorListener",
      "removeAuthenticationErrorListener",
      "addAccessTokenUpdatedListener",
      "removeAccessTokenUpdatedListener",
    ];
    const functionsThatRequireAndroidAndInstance = [
      "syncAmazonPurchase",
      "syncObserverModeAmazonPurchase",
    ];
    const expected = new Purchases.UninitializedPurchasesError();
    for (let i = 0; i < allPropertyNames.length; i++) {
      let propertyName = allPropertyNames[i];

      const property = Purchases[propertyName];
      if (isFunction(property) && excludedFunctionNames.indexOf(propertyName) === -1) {

        it(`${propertyName} for functions that require the SDK to be configured if called before configuring`, async () => {
          NativeModules.RNPurchases.isConfigured.mockResolvedValue(false);
          if (functionsThatRequireAndroidAndInstance.indexOf(propertyName) !== -1) {
            Platform.OS = "android";
          } else {
            Platform.OS = "ios";
          }

          // Uncomment if test is failing to see which function is giving issues.
          // If function doesn't require an instance of Purchases, add it to excludedFunctionNames.
          // console.log(`Testing ${allPropertyNames[i]}`);
          await property().then(() => {
            fail(`${propertyName} should have failed`);
          }).catch(error => {
            expect(error.name).toEqual(expected.name);
            expect(error.message).toEqual(expected.message);
          });
        });
      }
    }
  });

  describe("setCleverTapID", () => {
    describe("when setCleverTapID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setCleverTapID(attributionID);

        expect(NativeModules.RNPurchases.setCleverTapID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setCleverTapID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("setMixpanelDistinctID", () => {
    describe("when setMixpanelDistinctID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setMixpanelDistinctID(attributionID);

        expect(NativeModules.RNPurchases.setMixpanelDistinctID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setMixpanelDistinctID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("setFirebaseAppInstanceID", () => {
    describe("when setFirebaseAppInstanceID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setFirebaseAppInstanceID(attributionID);

        expect(NativeModules.RNPurchases.setFirebaseAppInstanceID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setFirebaseAppInstanceID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("setTenjinAnalyticsInstallationID", () => {
    describe("when setTenjinAnalyticsInstallationID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setTenjinAnalyticsInstallationID(attributionID);

        expect(NativeModules.RNPurchases.setTenjinAnalyticsInstallationID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setTenjinAnalyticsInstallationID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("setKochavaDeviceID", () => {
    describe("when setKochavaDeviceID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setKochavaDeviceID(attributionID);

        expect(NativeModules.RNPurchases.setKochavaDeviceID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setKochavaDeviceID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("setSingularDeviceID", () => {
    describe("when setSingularDeviceID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setSingularDeviceID(attributionID);

        expect(NativeModules.RNPurchases.setSingularDeviceID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setSingularDeviceID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("setOnesignalUserID", () => {
    describe("when setOnesignalUserID is called", () => {
      it("makes the right call to Purchases", async () => {
        const attributionID = "65a1ds56adsgh6954asd";

        await Purchases.setOnesignalUserID(attributionID);

        expect(NativeModules.RNPurchases.setOnesignalUserID).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.setOnesignalUserID).toBeCalledWith(attributionID);
      });
    });
  });

  describe("showInAppMessages", () => {
    beforeEach(() => {
      Platform.OS = "ios";
    });

    describe("when Purchases is not configured", () => {
      it("it rejects", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

        try {
          await Purchases.showInAppMessages();
          fail("expected error");
        } catch (error) { }

        expect(NativeModules.RNPurchases.showInAppMessages).toBeCalledTimes(0);
      });
    });

    it("makes right calls", async () => {
      NativeModules.RNPurchases.showInAppMessages.mockResolvedValueOnce(0);

      await Purchases.showInAppMessages();

      expect(NativeModules.RNPurchases.showInAppMessages).toBeCalledTimes(1);
    });
  });

  describe("beginRefundRequest", () => {
    beforeEach(() => {
      Platform.OS = "ios";
    });

    describe("forActiveEntitlement", () => {
      it("throws UnsupportedPlatformError if called on Android", async () => {
        Platform.OS = "android";

        try {
          await Purchases.beginRefundRequestForActiveEntitlement();
          fail("expected error");
        } catch (error) {
          if (!(error instanceof UnsupportedPlatformError)) {
            fail("expected UnsupportedPlatformException");
          }
        }
      });

      it("throws UnsupportedPlatformError if native returns null", async () => {
        NativeModules.RNPurchases.beginRefundRequestForActiveEntitlement.mockResolvedValueOnce(null);

        try {
          await Purchases.beginRefundRequestForActiveEntitlement();
          fail("expected error");
        } catch (error) {
          if (!(error instanceof UnsupportedPlatformError)) {
            fail("expected UnsupportedPlatformException");
          }
        }
      });

      it("returns success if getting success from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForActiveEntitlement.mockResolvedValueOnce(0);

        let refundRequestStatus = await Purchases.beginRefundRequestForActiveEntitlement();
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.SUCCESS);
      });

      it("returns user cancelled if getting user cancelled from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForActiveEntitlement.mockResolvedValueOnce(1);

        let refundRequestStatus = await Purchases.beginRefundRequestForActiveEntitlement();
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.USER_CANCELLED);
      });

      it("returns error if getting different code from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForActiveEntitlement.mockResolvedValueOnce(2);

        let refundRequestStatus = await Purchases.beginRefundRequestForActiveEntitlement();
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.ERROR);
      });

      it("makes right calls", async () => {
        NativeModules.RNPurchases.beginRefundRequestForActiveEntitlement.mockResolvedValueOnce(0);

        await Purchases.beginRefundRequestForActiveEntitlement();

        expect(NativeModules.RNPurchases.beginRefundRequestForActiveEntitlement).toBeCalledTimes(1);
      });
    });

    describe("forEntitlement", () => {
      it("throws UnsupportedPlatformError if called on Android", async () => {
        Platform.OS = "android";

        try {
          await Purchases.beginRefundRequestForEntitlement(entitlementInfoStub);
          fail("expected error");
        } catch (error) {
          if (!(error instanceof UnsupportedPlatformError)) {
            fail("expected UnsupportedPlatformException");
          }
        }
      });

      it("throws UnsupportedPlatformError if native returns null", async () => {
        NativeModules.RNPurchases.beginRefundRequestForEntitlementId.mockResolvedValueOnce(null);

        try {
          await Purchases.beginRefundRequestForEntitlement(entitlementInfoStub);
          fail("expected error");
        } catch (error) {
          if (!(error instanceof UnsupportedPlatformError)) {
            fail("expected UnsupportedPlatformException");
          }
        }
      });

      it("returns success if getting success from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForEntitlementId.mockResolvedValueOnce(0);

        let refundRequestStatus = await Purchases.beginRefundRequestForEntitlement(entitlementInfoStub);
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.SUCCESS);
      });

      it("returns user cancelled if getting user cancelled from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForEntitlementId.mockResolvedValueOnce(1);

        let refundRequestStatus = await Purchases.beginRefundRequestForEntitlement(entitlementInfoStub);
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.USER_CANCELLED);
      });

      it("returns error if getting different code from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForEntitlementId.mockResolvedValueOnce(2);

        let refundRequestStatus = await Purchases.beginRefundRequestForEntitlement(entitlementInfoStub);
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.ERROR);
      });

      it("makes right calls", async () => {
        NativeModules.RNPurchases.beginRefundRequestForEntitlementId.mockResolvedValueOnce(0);

        await Purchases.beginRefundRequestForEntitlement(entitlementInfoStub);

        expect(NativeModules.RNPurchases.beginRefundRequestForEntitlementId).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.beginRefundRequestForEntitlementId).toBeCalledWith("entitlement_id");
      });
    });

    describe("forProduct", () => {
      it("throws UnsupportedPlatformError if called on Android", async () => {
        Platform.OS = "android";

        try {
          await Purchases.beginRefundRequestForProduct(productStub);
          fail("expected error");
        } catch (error) {
          if (!(error instanceof UnsupportedPlatformError)) {
            fail("expected UnsupportedPlatformException");
          }
        }
      });

      it("throws UnsupportedPlatformError if native returns null", async () => {
        NativeModules.RNPurchases.beginRefundRequestForProductId.mockResolvedValueOnce(null);

        try {
          await Purchases.beginRefundRequestForProduct(productStub);
          fail("expected error");
        } catch (error) {
          if (!(error instanceof UnsupportedPlatformError)) {
            fail("expected UnsupportedPlatformException");
          }
        }
      });

      it("returns success if getting success from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForProductId.mockResolvedValueOnce(0);

        let refundRequestStatus = await Purchases.beginRefundRequestForProduct(productStub);
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.SUCCESS);
      });

      it("returns user cancelled if getting user cancelled from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForProductId.mockResolvedValueOnce(1);

        let refundRequestStatus = await Purchases.beginRefundRequestForProduct(productStub);
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.USER_CANCELLED);
      });

      it("returns error if getting different code from native layer", async () => {
        NativeModules.RNPurchases.beginRefundRequestForProductId.mockResolvedValueOnce(2);

        let refundRequestStatus = await Purchases.beginRefundRequestForProduct(productStub);
        expect(refundRequestStatus).toEqual(REFUND_REQUEST_STATUS.ERROR);
      });

      it("makes right calls", async () => {
        NativeModules.RNPurchases.beginRefundRequestForProductId.mockResolvedValueOnce(0);

        await Purchases.beginRefundRequestForProduct(productStub);

        expect(NativeModules.RNPurchases.beginRefundRequestForProductId).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.beginRefundRequestForProductId).toBeCalledWith("onemonth_freetrial");
      });
    });

    describe("getting virtual currencies", () => {
      describe("when getVirtualCurrencies is called", () => {
        it("makes the right call to Purchases", async () => {
          await Purchases.getVirtualCurrencies();

          expect(NativeModules.RNPurchases.getVirtualCurrencies).toHaveBeenCalledTimes(1);
        });
      });
    });

    describe("invalidate virtual currencies cache", () => {
      describe("when invalidateVirtualCurrenciesCache is called", () => {
        it("makes the right call to Purchases", async () => {
          await Purchases.invalidateVirtualCurrenciesCache();

          expect(NativeModules.RNPurchases.invalidateVirtualCurrenciesCache).toHaveBeenCalledTimes(1);
        });
      });
    });

    describe("getting cached virtual currencies", () => {
      describe("when getCachedVirtualCurrencies is called", () => {
        it("makes the right call to Purchases", async () => {
          await Purchases.getCachedVirtualCurrencies();

          expect(NativeModules.RNPurchases.getCachedVirtualCurrencies).toHaveBeenCalledTimes(1);
        });
      });
    });
  });

  describe("trackCustomPaywallImpression", () => {
    const presentedOfferingContext = {
      offeringIdentifier: "offering",
      placementIdentifier: "onboarding",
      targetingContext: {
        revision: 7,
        ruleId: "rule_1",
      },
    };

    describe("when Purchases is not configured", () => {
      it("it rejects", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

        try {
          await Purchases.trackCustomPaywallImpression();
          fail("expected error");
        } catch (error) { }

        expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(0);
      });
    });

    it("makes right call with no params", async () => {
      await Purchases.trackCustomPaywallImpression();

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: null,
        offeringId: null,
        presentedOfferingContext: null,
      });
    });

    it("passes null values with empty params", async () => {
      await Purchases.trackCustomPaywallImpression({});

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: null,
        offeringId: null,
        presentedOfferingContext: null,
      });
    });

    it("makes right call with paywallId", async () => {
      await Purchases.trackCustomPaywallImpression({ paywallId: "my_paywall" });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: "my_paywall",
        offeringId: null,
        presentedOfferingContext: null,
      });
    });

    it("sends null value with null paywallId", async () => {
      await Purchases.trackCustomPaywallImpression({ paywallId: null });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: null,
        offeringId: null,
        presentedOfferingContext: null,
      });
    });

    it("makes right call with offeringId only", async () => {
      await Purchases.trackCustomPaywallImpression({ offeringId: "my_offering" });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: null,
        offeringId: "my_offering",
        presentedOfferingContext: null,
      });
    });

    it("sends null value with null offeringId", async () => {
      await Purchases.trackCustomPaywallImpression({ offeringId: null });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: null,
        offeringId: null,
        presentedOfferingContext: null,
      });
    });

    it("makes right call with paywallId and offeringId", async () => {
      await Purchases.trackCustomPaywallImpression({ paywallId: "my_paywall", offeringId: "my_offering" });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: "my_paywall",
        offeringId: "my_offering",
        presentedOfferingContext: null,
      });
    });

    it("derives offering id and context from an offering", async () => {
      const offering = {
        identifier: "offering",
        availablePackages: [
          {
            presentedOfferingContext,
          },
        ],
      };

      await Purchases.trackCustomPaywallImpression({
        paywallId: "paywall",
        offering,
      });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: "paywall",
        offeringId: "offering",
        presentedOfferingContext,
      });
    });

    it("preserves nullable fields in offering-derived presented offering context", async () => {
      const nullablePresentedOfferingContext = {
        offeringIdentifier: "offering",
        placementIdentifier: null,
        targetingContext: null,
      };
      const offering = {
        identifier: "offering",
        availablePackages: [
          {
            presentedOfferingContext: nullablePresentedOfferingContext,
          },
        ],
      };

      await Purchases.trackCustomPaywallImpression({
        paywallId: "paywall",
        offering,
      });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: "paywall",
        offeringId: "offering",
        presentedOfferingContext: nullablePresentedOfferingContext,
      });
    });

    it("derives offering id without context from an offering with no available packages", async () => {
      const offering = {
        identifier: "offering",
        availablePackages: [],
      };

      await Purchases.trackCustomPaywallImpression({
        paywallId: "paywall",
        offering,
      });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: "paywall",
        offeringId: "offering",
        presentedOfferingContext: null,
      });
    });

    it("prefers offering-derived data over legacy offeringId", async () => {
      const offering = {
        identifier: "offering",
        availablePackages: [
          {
            presentedOfferingContext,
          },
        ],
      };

      await Purchases.trackCustomPaywallImpression({
        paywallId: "paywall",
        offering,
        offeringId: "legacy_offering",
      });

      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.trackCustomPaywallImpression).toBeCalledWith({
        paywallId: "paywall",
        offeringId: "offering",
        presentedOfferingContext,
      });
    });

  });

  describe("generateRewardVerificationToken", () => {
    describe("when Purchases is not configured", () => {
      it("rejects", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

        try {
          await Purchases.generateRewardVerificationToken("impression_1");
          fail("expected error");
        } catch (error) {}

        expect(NativeModules.RNPurchases.generateRewardVerificationToken).toBeCalledTimes(0);
      });
    });

    it("passes the impression id and returns the token", async () => {
      const token = {
        customData: "custom_data",
        clientTransactionId: "client_transaction_1",
        appUserID: "app_user_1",
      };
      NativeModules.RNPurchases.generateRewardVerificationToken.mockResolvedValueOnce(token);

      const result = await Purchases.generateRewardVerificationToken("impression_1");

      expect(NativeModules.RNPurchases.generateRewardVerificationToken).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.generateRewardVerificationToken).toBeCalledWith("impression_1");
      expect(result).toEqual(token);
    });
  });

  describe("pollRewardVerification", () => {
    describe("when Purchases is not configured", () => {
      it("rejects", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);

        try {
          await Purchases.pollRewardVerification("client_transaction_1");
          fail("expected error");
        } catch (error) {}

        expect(NativeModules.RNPurchases.pollRewardVerification).toBeCalledTimes(0);
      });
    });

    it("passes the transaction id and returns the verification result", async () => {
      const verificationResult = {
        failed: false,
        reward: { type: "virtual_currency", code: "GOLD", amount: 100 },
        moreRewards: [
          {
            type: "entitlement",
            identifier: "premium",
            expiresAt: "2026-07-01T00:00:00Z",
            expiresAtMillis: 1782518400000,
          },
        ],
      };
      NativeModules.RNPurchases.pollRewardVerification.mockResolvedValueOnce(verificationResult);

      const result = await Purchases.pollRewardVerification("client_transaction_1");

      expect(NativeModules.RNPurchases.pollRewardVerification).toBeCalledTimes(1);
      expect(NativeModules.RNPurchases.pollRewardVerification).toBeCalledWith("client_transaction_1", undefined);
      expect(result).toEqual(verificationResult);
    });

    it("returns a failed result without rejecting", async () => {
      const verificationResult = { failed: true, moreRewards: [] };
      NativeModules.RNPurchases.pollRewardVerification.mockResolvedValueOnce(verificationResult);

      const result = await Purchases.pollRewardVerification("client_transaction_1");

      expect(result).toEqual(verificationResult);
    });
  });

  describe("adTracker", () => {
    it("forwards a disabled startup setting", () => {
      Purchases.configure({ apiKey: "key", adTrackingEnabled: false });

      const calls = NativeModules.RNPurchases.setupPurchases.mock.calls;
      expect(calls[calls.length - 1].slice(-1)).toEqual([false]);
    });

    it("reads and updates the native recording flag", async () => {
      NativeModules.RNPurchases.getAdTrackingEnabled.mockResolvedValueOnce(false);
      await expect(Purchases.adTracker.isEnabled()).resolves.toBe(false);

      NativeModules.RNPurchases.setAdTrackingEnabled.mockResolvedValueOnce(null);
      await expect(Purchases.adTracker.setEnabled(true)).resolves.toBeUndefined();
      expect(NativeModules.RNPurchases.setAdTrackingEnabled).toHaveBeenCalledWith(true);
    });

    const requiredDisplayedData = {
      mediatorName: "AdMob",
      adFormat: "banner",
      adUnitId: "unit-1",
      impressionId: "imp-1",
    };

    describe("when Purchases is not configured", () => {
      it("trackAdDisplayed rejects", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);
        try {
          await Purchases.adTracker.trackAdDisplayed(requiredDisplayedData);
          fail("expected error");
        } catch (error) { }
        expect(NativeModules.RNPurchases.trackAdDisplayed).toBeCalledTimes(0);
      });
    });

    describe("trackAdDisplayed", () => {
      it("makes right call with required fields", async () => {
        await Purchases.adTracker.trackAdDisplayed(requiredDisplayedData);
        expect(NativeModules.RNPurchases.trackAdDisplayed).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackAdDisplayed).toBeCalledWith(requiredDisplayedData);
      });

      it("makes right call with optional fields", async () => {
        const data = { ...requiredDisplayedData, networkName: "AdNetwork", placement: "home" };
        await Purchases.adTracker.trackAdDisplayed(data);
        expect(NativeModules.RNPurchases.trackAdDisplayed).toBeCalledWith(data);
      });

      it("passes null optional fields through", async () => {
        const data = { ...requiredDisplayedData, networkName: null, placement: null };
        await Purchases.adTracker.trackAdDisplayed(data);
        expect(NativeModules.RNPurchases.trackAdDisplayed).toBeCalledWith(data);
      });
    });

    describe("trackAdOpened", () => {
      it("makes right call with required fields", async () => {
        await Purchases.adTracker.trackAdOpened(requiredDisplayedData);
        expect(NativeModules.RNPurchases.trackAdOpened).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackAdOpened).toBeCalledWith(requiredDisplayedData);
      });
    });

    describe("trackAdLoaded", () => {
      it("makes right call with required fields", async () => {
        await Purchases.adTracker.trackAdLoaded(requiredDisplayedData);
        expect(NativeModules.RNPurchases.trackAdLoaded).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackAdLoaded).toBeCalledWith(requiredDisplayedData);
      });
    });

    describe("trackAdRevenue", () => {
      const revenueData = {
        mediatorName: "AdMob",
        adFormat: "rewarded",
        adUnitId: "unit-1",
        impressionId: "imp-1",
        revenueMicros: 500000,
        currency: "USD",
        precision: "estimated",
      };

      it("makes right call with required fields", async () => {
        await Purchases.adTracker.trackAdRevenue(revenueData);
        expect(NativeModules.RNPurchases.trackAdRevenue).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackAdRevenue).toBeCalledWith(revenueData);
      });

      it("passes optional fields through", async () => {
        const data = { ...revenueData, networkName: "AdNetwork", placement: "home" };
        await Purchases.adTracker.trackAdRevenue(data);
        expect(NativeModules.RNPurchases.trackAdRevenue).toBeCalledWith(data);
      });
    });

    describe("trackAdFailedToLoad", () => {
      const failedData = {
        mediatorName: "AdMob",
        adFormat: "banner",
        adUnitId: "unit-1",
      };

      it("makes right call with required fields only", async () => {
        await Purchases.adTracker.trackAdFailedToLoad(failedData);
        expect(NativeModules.RNPurchases.trackAdFailedToLoad).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackAdFailedToLoad).toBeCalledWith(failedData);
      });

      it("passes mediatorErrorCode through", async () => {
        const data = { ...failedData, mediatorErrorCode: 3 };
        await Purchases.adTracker.trackAdFailedToLoad(data);
        expect(NativeModules.RNPurchases.trackAdFailedToLoad).toBeCalledWith(data);
      });

      it("passes null mediatorErrorCode through", async () => {
        const data = { ...failedData, mediatorErrorCode: null };
        await Purchases.adTracker.trackAdFailedToLoad(data);
        expect(NativeModules.RNPurchases.trackAdFailedToLoad).toBeCalledWith(data);
      });

      it("passes placement through", async () => {
        const data = { ...failedData, placement: "home" };
        await Purchases.adTracker.trackAdFailedToLoad(data);
        expect(NativeModules.RNPurchases.trackAdFailedToLoad).toBeCalledWith(data);
      });
    });

    describe("trackAdRewardEarnedUnverified", () => {
      const rewardEarnedData = {
        mediatorName: "AdMob",
        adFormat: "rewarded",
        adUnitId: "unit-1",
        impressionId: "imp-1",
      };

      it("makes right call with required fields", async () => {
        await Purchases.adTracker.trackAdRewardEarnedUnverified(rewardEarnedData);
        expect(NativeModules.RNPurchases.trackAdRewardEarnedUnverified).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackAdRewardEarnedUnverified).toBeCalledWith(rewardEarnedData);
      });

      it("makes right call with optional fields", async () => {
        const data = { ...rewardEarnedData, networkName: "AdNetwork", placement: "home" };
        await Purchases.adTracker.trackAdRewardEarnedUnverified(data);
        expect(NativeModules.RNPurchases.trackAdRewardEarnedUnverified).toBeCalledWith(data);
      });

      it("passes null optional fields through", async () => {
        const data = { ...rewardEarnedData, networkName: null, placement: null };
        await Purchases.adTracker.trackAdRewardEarnedUnverified(data);
        expect(NativeModules.RNPurchases.trackAdRewardEarnedUnverified).toBeCalledWith(data);
      });

      it("rejects when Purchases is not configured", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);
        try {
          await Purchases.adTracker.trackAdRewardEarnedUnverified(rewardEarnedData);
          fail("expected error");
        } catch (error) { }
        expect(NativeModules.RNPurchases.trackAdRewardEarnedUnverified).toBeCalledTimes(0);
      });
    });

    describe("trackRewardedAdPromptShown", () => {
      const promptData = {
        mediatorName: "AdMob",
        adUnitId: "unit-1",
      };

      it("makes right call with required fields only", async () => {
        await Purchases.adTracker.trackRewardedAdPromptShown(promptData);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptShown).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptShown).toBeCalledWith(promptData);
      });

      it("passes placement through", async () => {
        const data = { ...promptData, placement: "home" };
        await Purchases.adTracker.trackRewardedAdPromptShown(data);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptShown).toBeCalledWith(data);
      });

      it("passes null placement through", async () => {
        const data = { ...promptData, placement: null };
        await Purchases.adTracker.trackRewardedAdPromptShown(data);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptShown).toBeCalledWith(data);
      });

      it("rejects when Purchases is not configured", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);
        try {
          await Purchases.adTracker.trackRewardedAdPromptShown(promptData);
          fail("expected error");
        } catch (error) { }
        expect(NativeModules.RNPurchases.trackRewardedAdPromptShown).toBeCalledTimes(0);
      });
    });

    describe("trackRewardedAdPromptAccepted", () => {
      const promptData = {
        mediatorName: "AdMob",
        adUnitId: "unit-1",
      };

      it("makes right call with required fields only", async () => {
        await Purchases.adTracker.trackRewardedAdPromptAccepted(promptData);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptAccepted).toBeCalledTimes(1);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptAccepted).toBeCalledWith(promptData);
      });

      it("passes placement through", async () => {
        const data = { ...promptData, placement: "home" };
        await Purchases.adTracker.trackRewardedAdPromptAccepted(data);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptAccepted).toBeCalledWith(data);
      });

      it("passes null placement through", async () => {
        const data = { ...promptData, placement: null };
        await Purchases.adTracker.trackRewardedAdPromptAccepted(data);
        expect(NativeModules.RNPurchases.trackRewardedAdPromptAccepted).toBeCalledWith(data);
      });

      it("rejects when Purchases is not configured", async () => {
        NativeModules.RNPurchases.isConfigured.mockResolvedValueOnce(false);
        try {
          await Purchases.adTracker.trackRewardedAdPromptAccepted(promptData);
          fail("expected error");
        } catch (error) { }
        expect(NativeModules.RNPurchases.trackRewardedAdPromptAccepted).toBeCalledTimes(0);
      });
    });
  });
});
