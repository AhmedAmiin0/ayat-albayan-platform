import { Button, FormAlert, t } from '@ab/web-kit';
import { dateLabel } from '@/features/teaching/schedule';
import { alertParts } from './alert-parts';
import type { OpenPackageAlertProps } from './OpenPackageAlert.types';

/** A save's failure; an open package in the way (409 duplicate, 400 overlap) offers the way out. */
export function OpenPackageAlert(props: OpenPackageAlertProps) {
  const { error, text, action, onStartFrom, onCancelUnpaid } = props;
  const { message, openId, cancelId, from } = alertParts(error, text);
  return (
    <FormAlert>
      <span className="grid justify-items-start gap-2">
        <span>{message}</span>
        <span className="flex flex-wrap gap-2">
          {openId && action?.(openId)}
          {cancelId && onCancelUnpaid && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onCancelUnpaid(cancelId)}
            >
              {t.openPackage.cancelUnpaid}
            </Button>
          )}
          {from && onStartFrom && (
            <Button type="button" variant="secondary" size="sm" onClick={() => onStartFrom(from)}>
              {t.openPackage.startFrom.replace('{from}', dateLabel(from))}
            </Button>
          )}
        </span>
      </span>
    </FormAlert>
  );
}
