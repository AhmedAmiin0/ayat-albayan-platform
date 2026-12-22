import { Button, FormAlert, QueryState, t } from '@ab/web-kit';
import type { ImportLoadProps } from './ImportLoad.types';

/**
 * The import's step once read; before that the wait, or the failure: a retry, or not found with
 * a way to start again from a new file.
 */
export function ImportLoad({ read, gone, onRestart, children }: ImportLoadProps) {
  return (
    <QueryState
      query={read}
      rows={4}
      error={
        gone ? (
          <div className="grid justify-items-start gap-3">
            <FormAlert>{t.common.notFound}</FormAlert>
            <Button variant="ghost" onClick={onRestart}>
              {t.crm.contacts.web.import.newFile}
            </Button>
          </div>
        ) : undefined
      }
    >
      {() => children}
    </QueryState>
  );
}
