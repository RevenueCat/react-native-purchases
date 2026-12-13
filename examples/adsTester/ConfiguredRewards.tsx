import React, {useEffect, useState} from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Purchases, {
  AdRewardConfiguration,
  ConfiguredAdRewards,
} from 'react-native-purchases';

function describeReward(reward: AdRewardConfiguration): string {
  switch (reward.type) {
    case 'virtual_currency':
      return `${reward.amount} ${reward.code}`;
    case 'entitlement':
      return `entitlement "${reward.identifier}" for ${reward.durationSeconds} seconds`;
    default:
      return 'Unsupported reward';
  }
}

function describeRewards(rewards: ConfiguredAdRewards | null): string {
  if (rewards === null) {
    return 'Reward configuration unavailable. You can still load and show an ad.';
  }
  if (rewards.reward === null) {
    return 'No rewards configured for this ad unit.';
  }
  return [
    `Primary: ${describeReward(rewards.reward)}`,
    ...rewards.moreRewards.map(
      (reward, index) => `Additional ${index + 1}: ${describeReward(reward)}`,
    ),
  ].join('\n');
}

export default function ConfiguredRewards({adUnitId}: {adUnitId: string}) {
  const [lookup, setLookup] = useState(0);
  const [loading, setLoading] = useState(true);
  const [description, setDescription] = useState('Looking up rewards…');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDescription('Looking up rewards…');

    async function lookUpRewards() {
      let text: string;
      try {
        text = describeRewards(await Purchases.getAdRewards(adUnitId));
      } catch (error) {
        text = `Lookup failed: ${
          error instanceof Error ? error.message : String(error)
        }`;
      }
      if (!cancelled) {
        setDescription(text);
        setLoading(false);
      }
    }

    lookUpRewards();
    return () => {
      cancelled = true;
    };
  }, [adUnitId, lookup]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Expected rewards</Text>
      <Text selectable>{adUnitId}</Text>
      <Text selectable>{description}</Text>
      <Text style={styles.note}>
        Configured rewards are for display. Earned rewards are reported
        separately.
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        disabled={loading}
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={() => setLookup(value => value + 1)}>
        <Text>Look up again</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {gap: 8},
  title: {fontSize: 14, fontWeight: '600'},
  note: {fontSize: 12, color: '#555'},
  button: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  buttonDisabled: {opacity: 0.4},
});
