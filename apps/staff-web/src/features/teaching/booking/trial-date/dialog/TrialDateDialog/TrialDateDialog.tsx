import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { BookingWizard } from '@/features/teaching/booking/BookingWizard';
import { BookingModeContext, ChatReturnContext } from '@/features/teaching/booking/mode';
import { HistoryToggle } from './HistoryToggle';
import type { TrialDateDialogProps } from './TrialDateDialog.types';
import { useTrialDateDialog } from './use-trial-date-dialog';

const noop = () => undefined;

/** For a student without a running subscription. */
export function TrialDateDialog(props: TrialDateDialogProps) {
  const { student, mode, onClose } = props;
  const s = useTrialDateDialog(props);
  return (
    <Dialog title={t.trialDate.title.replace('{name}', student.name)} onClose={onClose} wide>
      <div data-testid="trial-date-dialog">
        <HistoryToggle query={s.history} />
        {s.blocked && (
          <p role="status" className="rounded-md bg-sunk px-3.5 py-2.5 text-sm">
            {t.trialDate.notAllowed}
          </p>
        )}
        {s.loading && <p className="text-sm text-ink-3">{t.common.loading}</p>}
        {s.failed && (
          <FormAlert>
            {t.trialDate.loadError}{' '}
            <Button type="button" size="sm" variant="ghost" onClick={s.retry}>
              {t.trialDate.retry}
            </Button>
          </FormAlert>
        )}
        {s.start && (
          <BookingModeContext.Provider value={mode}>
            <ChatReturnContext.Provider value={onClose}>
              <BookingWizard
                initial={s.start.draft}
                primary={null}
                siblings={[]}
                onOpenStudent={noop}
                hint={s.start.hint}
              />
            </ChatReturnContext.Provider>
          </BookingModeContext.Provider>
        )}
      </div>
    </Dialog>
  );
}
