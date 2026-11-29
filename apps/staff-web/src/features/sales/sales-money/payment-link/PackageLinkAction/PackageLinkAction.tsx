import { Button, Toast, t } from '@ab/web-kit';
import { paymentLinkErrorText } from '@/features/sales/payment-links';
import { CreatedLink } from '@/features/sales/sales-money/payment-link/CreatedLink';
import type { PackageLinkActionProps } from './PackageLinkAction.types';
import { usePackageLinkAction } from './use-package-link-action';

/** A card link for her existing unpaid package; the sheet is the one a new link gets. */
export function PackageLinkAction(props: PackageLinkActionProps) {
  const pay = usePackageLinkAction(props);
  if (!pay.stripe) return null;
  return (
    <>
      <Button type="button" variant="secondary" size="sm" disabled={pay.pending} onClick={pay.make}>
        {t.paymentLinks.forPackage}
      </Button>
      {pay.error && (
        <Toast
          tone="error"
          message={paymentLinkErrorText(pay.error)}
          onDismiss={pay.dismissError}
        />
      )}
      {pay.link && (
        <CreatedLink
          link={pay.link}
          phone={pay.phone}
          canSend={pay.canSend}
          converted={pay.converted}
          onClose={pay.closeLink}
        />
      )}
    </>
  );
}
