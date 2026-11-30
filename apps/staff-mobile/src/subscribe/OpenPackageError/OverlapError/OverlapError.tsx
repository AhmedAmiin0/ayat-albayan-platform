import { View } from 'react-native';
import { Button, ErrorLine, space } from '@ab/mobile-kit';
import { CancelUnpaidAction } from '@/subscribe/OpenPackageError/CancelUnpaidAction';
import type { OverlapErrorProps } from './OverlapError.types';
import { overlapText, startFromLabel } from './overlap-text';

/** The start is before the current package ends (400): start later, or drop an unpaid one. */
export function OverlapError({ overlap, onStartFrom, cancelUnpaid }: OverlapErrorProps) {
  const unpaid = overlap.status === 'unpaid' ? overlap.id : undefined;
  return (
    <View style={{ gap: space[2] }}>
      <ErrorLine message={overlapText(overlap)} />
      {onStartFrom ? (
        <Button
          variant="secondary"
          label={startFromLabel(overlap.from)}
          onPress={() => onStartFrom(overlap.from)}
        />
      ) : null}
      {unpaid ? <CancelUnpaidAction id={unpaid} cancelUnpaid={cancelUnpaid} /> : null}
    </View>
  );
}
