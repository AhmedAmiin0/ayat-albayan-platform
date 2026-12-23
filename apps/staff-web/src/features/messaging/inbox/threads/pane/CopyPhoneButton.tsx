import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Icon, IconButton, Toast, t } from '@ab/web-kit';
import { copyText } from '@/features/messaging/inbox/messages/lib/save-file';

interface CopyPhoneButtonProps {
  phone: string;
  /** The header's icon (default) or a line in the more menu, where phones keep the name's room. */
  variant?: 'icon' | 'item';
  className?: string;
}

/** The toast goes to the body: from the more menu it must outlive the panel hiding on the pick. */
export function CopyPhoneButton({ phone, variant = 'icon', className }: CopyPhoneButtonProps) {
  const [said, say] = useState<boolean | null>(null);
  const done = () => say(null);
  const copy = () => void copyText(phone).then(say);
  const label = t.inbox.copy.phone;
  return (
    <>
      {variant === 'icon' ? (
        <IconButton label={label} title={label} onClick={copy} className={className}>
          <Icon name="copy" />
        </IconButton>
      ) : (
        <Button type="button" variant="ghost" onClick={copy} className={className}>
          <Icon name="copy" />
          {label}
        </Button>
      )}
      {said !== null &&
        createPortal(
          <Toast
            message={said ? t.inbox.copy.done : t.inbox.copy.failed}
            tone={said ? 'info' : 'error'}
            duration={said ? 2000 : 5000}
            onDismiss={done}
          />,
          document.body,
        )}
    </>
  );
}
