import { Button, t } from '@ab/web-kit';
import type { LinkActionsProps } from './LinkActions.types';

const L = t.inbox.linkFamily;
const R = t.registrationCheck;

export function LinkActions({
  formId,
  picked,
  linking,
  searching,
  onLink,
  onClose,
}: LinkActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      {picked ? (
        <Button type="button" disabled={linking} onClick={() => onLink(picked.code)}>
          {linking ? L.linking : L.submit}
        </Button>
      ) : (
        <Button type="submit" form={formId} disabled={searching}>
          {searching ? R.checking : t.common.search}
        </Button>
      )}
    </>
  );
}
