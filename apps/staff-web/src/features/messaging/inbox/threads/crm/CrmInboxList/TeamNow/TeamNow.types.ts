export interface TeamNowProps {
  /** The person the list is filtered by; undefined = the whole team. */
  assignee: string | undefined;
  /** A person's chats, or null for the whole team. */
  onPerson: (id: string | null) => void;
  onUnassigned: () => void;
}
