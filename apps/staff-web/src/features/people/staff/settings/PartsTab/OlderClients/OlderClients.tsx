import { t } from '@ab/web-kit';

/** What an app or a page from before a part cannot do once it is on (docs/83-hr.md §1). */
export function OlderClients() {
  return (
    <ul className="grid list-disc gap-1 ps-5 text-sm">
      <li className="font-semibold">{t.hr.settingsPage.older.condition}</li>
      <li>{t.hr.settingsPage.older.roles}</li>
      <li>{t.hr.settingsPage.older.lessons}</li>
    </ul>
  );
}
