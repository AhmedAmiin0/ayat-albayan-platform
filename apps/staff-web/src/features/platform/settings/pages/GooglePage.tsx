import { useState } from 'react';
import { Toast, t } from '@ab/web-kit';
import {
  GoogleSection,
  type GoogleSectionProps,
} from '@/features/platform/google-sync/GoogleSection';
import { ModuleHead } from './ModuleHead';

/** docs/26b §3; the route owns the open tab (`?tab=`). */
export function GooglePage({ tab, onTab }: Omit<GoogleSectionProps, 'onNote'>) {
  const [note, setNote] = useState<string | null>(null);
  return (
    <>
      <ModuleHead title={t.settingsPages.google} />
      <GoogleSection tab={tab} onTab={onTab} onNote={setNote} />
      {note && <Toast message={note} onDismiss={() => setNote(null)} />}
    </>
  );
}
