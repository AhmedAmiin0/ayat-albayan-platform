import { Link } from '@tanstack/react-router';
import { Cartouche, PageHead, t } from '@ab/web-kit';
import type { SubPageHeadProps } from './SubPageHead.types';

/** A page under the contacts list: the way back to it, the title, and the page's action. */
export function SubPageHead({ title, subtitle, action }: SubPageHeadProps) {
  return (
    <PageHead>
      <div className="grid gap-1">
        <Link
          to="/admin/contacts"
          className="inline-flex min-h-11 items-center text-xs text-ink-2 hover:text-lapis sm:min-h-8"
        >
          {t.crm.contacts.common.title}
        </Link>
        <Cartouche>{title}</Cartouche>
        {subtitle && <p className="text-sm text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </PageHead>
  );
}
