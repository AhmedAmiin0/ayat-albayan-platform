import { Link } from '@tanstack/react-router';
import { Icon, t } from '@ab/web-kit';
import type { ChatLinkProps } from './ChatLink.types';
import { useChatLink } from './use-chat-link';

/** A person's chat inside the platform; an outside WhatsApp link, where kept, comes second. */
export function ChatLink(props: ChatLinkProps) {
  const chat = useChatLink(props);
  if (!chat.phone) return null;
  return (
    <Link
      to={chat.to}
      search={{ page: 1, phone: chat.phone }}
      aria-label={props.label}
      title={props.label}
      className={chat.className}
      onClick={chat.onClick}
    >
      {chat.icon ? <Icon name="chat" /> : (props.text ?? t.inbox.share.openChat)}
    </Link>
  );
}
