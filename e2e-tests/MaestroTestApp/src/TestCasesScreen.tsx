import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'TestCases'>;

export default function TestCasesScreen({navigation}: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('PurchaseThroughPaywall')}
        testID="purchase-through-paywall-button">
        <Text style={styles.buttonText}>Purchase through paywall</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('PurchaseThroughPaywallFooter')}
        testID="purchase-through-paywall-footer-button">
        <Text style={styles.buttonText}>Purchase through paywall footer</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('PaywallInPager')}
        testID="paywall-in-pager-button">
        <Text style={styles.buttonText}>Paywall in pager</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('Checkpoint')}
        testID="checkpoint-button">
        <Text style={styles.buttonText}>Checkpoint</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('CustomCheckpointPresenter')}
        testID="custom-checkpoint-presenter-button">
        <Text style={styles.buttonText}>Custom checkpoint presenter</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, padding: 16},
  button: {
    padding: 16,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    marginVertical: 4,
  },
  buttonText: {color: 'white', fontSize: 16},
});
