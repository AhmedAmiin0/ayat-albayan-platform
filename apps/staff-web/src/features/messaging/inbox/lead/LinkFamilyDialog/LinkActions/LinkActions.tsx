import { Button, t } from '@ab/web-kit';
import type { LinkActionsProps } from './LinkActions.types';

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
          {linking ? t.inbox.linkFamily.linking : t.inbox.linkFamily.submit}
        </Button>
      ) : (
        <Button type="submit" form={formId} disabled={searching}>
          {searching ? t.registrationCheck.checking : t.common.search}
        </Button>
      )}
    </>
  );
}
