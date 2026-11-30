import { Button, t } from '@ab/web-kit';
import type { SheetFactsProps } from './SheetFacts.types';
import { useSheetFacts } from './use-sheet-facts';

export function SheetFacts(props: SheetFactsProps) {
  const { defaultLine, lastLine, canReset, reset } = useSheetFacts(props);
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
        {defaultLine}
        {canReset && (
          <Button size="sm" variant="ghost" onClick={reset}>
            {t.settingsValues.resetDefault}
          </Button>
        )}
      </p>
      <p className="text-sm text-ink-2">{lastLine}</p>
    </>
  );
}
