import { routePath } from '@ab/core';
import { assistantStatementRoutes, type SignedDownload } from '@ab/shared';
import { Linking } from 'react-native';
import { call } from '@ab/mobile-kit';

/** A paid statement's receipt: a short-lived signed URL from the API, opened in the browser. */
export async function openStatementReceipt(statementId: string): Promise<void> {
  const file = await call<SignedDownload>({
    path: routePath(assistantStatementRoutes.receipt, { id: statementId }),
  });
  await Linking.openURL(file.url);
}
