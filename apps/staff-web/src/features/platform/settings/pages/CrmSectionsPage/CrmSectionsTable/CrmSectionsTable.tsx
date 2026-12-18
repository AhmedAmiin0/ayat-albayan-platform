import { t } from '@ab/web-kit';
import type { CrmSectionsTableProps } from './CrmSectionsTable.types';
import { SectionRow, TH } from './SectionRow';

/** The ten sections in board order; the table scrolls sideways on a narrow screen. */
export function CrmSectionsTable({ view, actions }: CrmSectionsTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-rule bg-raised">
      <table className="w-full min-w-xl border-collapse text-sm">
        <caption className="sr-only">{t.crmSections.caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${TH} w-2/5`}>
              {t.crmSections.colSection}
            </th>
            <th scope="col" className={`${TH} w-1/6`}>
              {t.crmSections.colState}
            </th>
            <th scope="col" className={TH}>
              {t.crmSections.colExtra}
            </th>
          </tr>
        </thead>
        <tbody>
          {view.sections.map((row) => (
            <SectionRow key={row.section} row={row} actions={actions} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
