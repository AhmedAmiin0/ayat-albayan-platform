import { Button, t } from '@ab/web-kit';
import { BackButton } from './BackButton';
import type { WizardFooterProps } from './WizardFooter.types';

/** Back (or the caller's exit) and next; the review step books instead of «next». */
export function WizardFooter({ index, step, ready, exit, go }: WizardFooterProps) {
  return (
    <div className="mt-6 flex items-center justify-between gap-3 border-t border-rule pt-4">
      <BackButton first={index === 0} exit={exit} onBack={() => go(index - 1)} />
      {step !== 'review' && (
        <Button type="button" disabled={!ready} onClick={() => go(index + 1)}>
          {t.booking.next}
        </Button>
      )}
    </div>
  );
}
