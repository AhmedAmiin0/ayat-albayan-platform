import { payoutCalls } from '@ab/client-core';
import { Linking } from 'react-native';
import { call } from '@ab/mobile-kit';

/** A paid month's receipt: a short-lived signed URL, opened in the phone's browser (no native module). */
export async function openPayoutReceipt(payoutId: string): Promise<void> {
  const file = await payoutCalls(call).receipt(payoutId);
  await Linking.openURL(file.url);
}
