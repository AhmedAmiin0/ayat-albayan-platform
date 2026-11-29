import { View } from 'react-native';
import { t, Button, ErrorLine, space } from '@ab/mobile-kit';
import { CancelUnpaidAction } from '@/subscribe/OpenPackageError/CancelUnpaidAction';
import type { DuplicateErrorProps } from './DuplicateError.types';

/** The identical package is already open (409): open it, or cancel it when it was a mistake. */
export function DuplicateError({ id, onOpen, onLink, cancelUnpaid }: DuplicateErrorProps) {
  return (
    <View style={{ gap: space[2] }}>
      <ErrorLine message={t.openPackage.duplicate} />
      <Button variant="secondary" label={t.openPackage.open} onPress={() => onOpen(id)} />
      {onLink ? (
        <Button variant="secondary" label={t.paymentLinks.forPackage} onPress={() => onLink(id)} />
      ) : null}
      <CancelUnpaidAction id={id} cancelUnpaid={cancelUnpaid} />
    </View>
  );
}
