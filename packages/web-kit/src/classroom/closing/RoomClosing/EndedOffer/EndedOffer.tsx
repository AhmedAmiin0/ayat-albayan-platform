import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { EndedOfferProps } from './EndedOffer.types';
import { useEndedOffer } from './use-ended-offer';

/** Ended for everyone: reopen (teacher, admin) or retry (family) while the lesson time runs. */
export function EndedOffer(props: EndedOfferProps) {
  const offer = useEndedOffer(props);
  return (
    <>
      <h1 role="status" className="text-xl font-bold">
        {t.classroom.closedHint}
      </h1>
      <p className="text-sm text-ink-2">{offer.detail}</p>
      {offer.failure && <FormAlert className="w-full text-start">{offer.failure}</FormAlert>}
      <div className="grid w-full gap-2.5">
        {offer.again && (
          <Button type="button" size="lg" disabled={offer.busy} onClick={offer.again.onPress}>
            {offer.busy ? t.roomReopen.reopening : offer.again.label}
          </Button>
        )}
        {props.onBack && (
          <Button
            type="button"
            size="lg"
            variant={offer.again ? 'secondary' : 'primary'}
            onClick={props.onBack}
          >
            {t.mobileRoom.back}
          </Button>
        )}
      </div>
    </>
  );
}
