import React, {useEffect, useState} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Purchases, {CustomerInfo, PurchasesOffering} from 'react-native-purchases';
import RevenueCatUI from 'react-native-purchases-ui';

// The footer only supports original-template paywalls, and the current offering has a V2 paywall.
const FOOTER_OFFERING_ID = 'paywall_v1';

export default function PurchaseThroughPaywallFooterScreen() {
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [entitlements, setEntitlements] = useState<string>('none');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const updateEntitlements = (info: CustomerInfo) => {
      setEntitlements(info.entitlements.active['pro'] ? 'pro' : 'none');
    };
    const reportError = (e: unknown) => {
      const message = e instanceof Error ? e.message : String(e);
      console.error('Failed to load the footer paywall:', message);
      setError(message);
    };
    Purchases.addCustomerInfoUpdateListener(updateEntitlements);
    Purchases.getCustomerInfo().then(updateEntitlements).catch(reportError);
    Purchases.getOfferings()
      .then(offerings => {
        const footerOffering = offerings.all[FOOTER_OFFERING_ID];
        if (footerOffering) {
          setOffering(footerOffering);
        } else {
          setError(`Offering ${FOOTER_OFFERING_ID} not found`);
        }
      })
      .catch(reportError);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(updateEntitlements);
    };
  }, []);

  const errorLabel = error && (
    <Text testID="error-message" style={styles.error}>
      Error: {error}
    </Text>
  );

  if (!offering) {
    return <View style={styles.content}>{errorLabel}</View>;
  }

  return (
    <RevenueCatUI.OriginalTemplatePaywallFooterContainerView options={{offering}}>
      <View style={styles.content}>
        <Text testID="entitlements-label" style={styles.label}>
          Entitlements: {entitlements}
        </Text>
        {errorLabel}
      </View>
    </RevenueCatUI.OriginalTemplatePaywallFooterContainerView>
  );
}

const styles = StyleSheet.create({
  content: {padding: 16, alignItems: 'center'},
  label: {fontSize: 18},
  error: {fontSize: 14, color: 'red', marginTop: 20, textAlign: 'center'},
});
