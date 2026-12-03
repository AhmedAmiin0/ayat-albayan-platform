import { Link } from '@tanstack/react-router';
import { Button, buttonVariants, t } from '@ab/web-kit';
import type { BackToChatProps } from './BackToChat.types';

export function BackToChat({ backToChat, chatPhone, sales }: BackToChatProps) {
  if (backToChat) {
    return (
      <Button type="button" variant="ghost" onClick={backToChat}>
        {t.inbox.subscription.backToChat}
      </Button>
    );
  }
  if (!chatPhone) return null;
  return (
    <Link
      to={sales ? '/sales/inbox' : '/admin/inbox'}
      search={{ phone: chatPhone, page: 1 }}
      className={buttonVariants({ variant: 'ghost' })}
    >
      {t.inbox.subscription.backToChat}
    </Link>
  );
}
