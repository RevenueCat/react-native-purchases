/**
 * Web Billing details for changing the customer's current subscription.
 *
 * Pass this to `Purchases.purchasePackage` on web. purchases-js then starts a
 * product change instead of a second subscription. The dashboard product
 * change path decides whether that change applies now or at the end of the
 * period. Ignored on iOS and Android.
 */
export interface WebBillingProductChangeInfo {
  /**
   * RevenueCat subscription id (`sub…`) of the subscription to change.
   */
  subscriptionId?: string;
  /**
   * Product identifier of the subscription to change.
   * This is the identifier on `CustomerInfo.activeSubscriptions`.
   */
  productIdentifier?: string;
  /**
   * Short-lived subscriber token minted by your backend.
   */
  subscriberToken?: string;
}

/**
 * Fields purchases-js reads. Blank values are left out. An empty object means
 * the caller asked for a product change but did not supply a usable field.
 * Null means the caller did not ask.
 */
export function webBillingProductChangePayload(
  value: WebBillingProductChangeInfo | null | undefined,
): Record<string, string> | null {
  if (value == null) {
    return null;
  }
  const payload: Record<string, string> = {};
  const fields = ["subscriptionId", "productIdentifier", "subscriberToken"] as const;
  for (const field of fields) {
    const raw = value[field];
    if (typeof raw !== "string") {
      continue;
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      continue;
    }
    payload[field] = trimmed;
  }
  return payload;
}
