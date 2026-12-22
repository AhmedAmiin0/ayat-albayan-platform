import { Link } from '@tanstack/react-router';
import { Button, Cartouche, PageHead, t } from '@ab/web-kit';
import type { ContactsHeadProps } from './ContactsHead.types';

/** The title, the board's subtitle, and each header action whose key the viewer holds. */
export function ContactsHead({ can, onCreate }: ContactsHeadProps) {
  const W = t.crm.contacts.web.list;
  return (
    <PageHead>
      <div className="grid gap-1">
        <Cartouche>{t.crm.contacts.common.title}</Cartouche>
        <p className="text-sm text-ink-2">{W.subtitle}</p>
      </div>
      <div className="ms-auto flex flex-wrap gap-2">
        {can.tags && (
          <Button asChild variant="ghost">
            <Link to="/admin/contacts/tags">{W.tags}</Link>
          </Button>
        )}
        {can.fields && (
          <Button asChild variant="ghost">
            <Link to="/admin/contacts/fields">{W.fields}</Link>
          </Button>
        )}
        {can.import && (
          <Button asChild variant="secondary">
            <Link to="/admin/contacts/import">{W.import}</Link>
          </Button>
        )}
        {can.create && <Button onClick={onCreate}>{W.create}</Button>}
      </div>
    </PageHead>
  );
}
