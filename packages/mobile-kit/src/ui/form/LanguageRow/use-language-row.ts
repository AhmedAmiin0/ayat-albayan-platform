import { useState } from 'react';
import { locale } from '../../../lib/i18n/locale';
import { chooseLocale } from '../../../lib/i18n/profile-locale';
import { NOTE, otherLocale } from './language-row.helpers';

export function useLanguageRow() {
  const other = otherLocale(locale);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const ask = () => setAsking(true);
  const cancel = () => setAsking(false);
  const confirm = () => {
    setBusy(true);
    void chooseLocale(other).then((r) => {
      setBusy(false);
      setNote(NOTE[r]());
    });
  };
  return { other, asking, busy, note, ask, cancel, confirm };
}
