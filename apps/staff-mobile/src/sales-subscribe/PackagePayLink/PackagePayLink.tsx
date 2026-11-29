import { View } from 'react-native';
import { Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/more';
import { LinkCreated } from '@/sales-subscribe/payment-link/LinkCreated';
import type { PackagePayLinkProps } from './PackagePayLink.types';
import { usePackagePayLink } from './use-package-pay-link';

/** A card link for the student's unpaid package; the created link shows as after a new sale. */
export function PackagePayLink(props: PackagePayLinkProps) {
  const pay = usePackagePayLink(props);
  if (!pay.shown) return null;
  if (pay.link) return <LinkCreated link={pay.link} phone={pay.phone} onSent={pay.toChat} />;
  return (
    <View style={{ gap: 8 }}>
      <Note>{pay.note}</Note>
      {pay.error ? <ErrorLine message={pay.error} /> : null}
      <Button
        variant="secondary"
        label={pay.busy ? pay.busyLabel : pay.label}
        busy={pay.busy}
        onPress={pay.press}
      />
    </View>
  );
}
