export interface BackToChatProps {
  /** Set when the wizard runs inside a chat: returning just closes it. */
  backToChat: (() => void) | null;
  chatPhone: string | null | undefined;
  sales: boolean;
}
