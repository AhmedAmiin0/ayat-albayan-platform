import type { ThreadView } from '../../../thread-reads/thread-view.schemas';

/** The last message's fields the chats list words its preview from. */
export type ThreadLastLine = Pick<
  ThreadView,
  | 'last_body'
  | 'last_direction'
  | 'last_media_mime'
  | 'last_template_key'
  | 'last_note'
  | 'last_unsupported'
>;
