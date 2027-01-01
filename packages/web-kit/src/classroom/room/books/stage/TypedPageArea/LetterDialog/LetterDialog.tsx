import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LetterDialogProps } from './LetterDialog.types';
import { useLetterDialog } from './use-letter-dialog';

/** The word large, one button per base letter: the picked letter gets the picked kind. */
export function LetterDialog(props: LetterDialogProps) {
  const d = useLetterDialog(props);
  if (d.word === null) return null;
  return (
    <Dialog
      title={d.title}
      layout="sheet"
      onClose={d.close}
      actions={
        <Button type="button" variant="ghost" onClick={d.close}>
          {t.bookRoom.typed.cancel}
        </Button>
      }
    >
      <p dir="rtl" lang="ar" className="text-center font-mushaf text-h1 leading-loose text-ink">
        {d.word}
      </p>
      <div dir="rtl" className="flex flex-wrap justify-center gap-2" data-testid="typed-letters">
        {d.letters.map((letter) => (
          <Button
            key={letter.l}
            type="button"
            variant="secondary"
            aria-label={letter.label}
            data-testid="typed-letter"
            className="min-h-11 min-w-11 font-mushaf text-h2"
            onClick={() => d.pick(letter.l)}
          >
            {letter.text}
          </Button>
        ))}
      </div>
    </Dialog>
  );
}
