import type { Permission } from '@ab/catalog';
import type { CrmInboxPreviewRole } from '@ab/shared';
import type { StoreApi } from 'zustand/vanilla';

/** A chat opened from the gated list: its conversation and the page's server time. */
export interface CrmOpenedChat {
  id: string;
  serverNow: string;
}

/** The gated side of the chat on screen; a null id: no conversation the viewer may see. */
export interface CrmGatedChat {
  id: string | null;
  serverNow: string | null;
}

/** What decides whether the chat on screen is looked up by its thread key. */
export interface CrmChatLookup {
  on: boolean;
  opened: CrmOpenedChat | null;
  preview: CrmInboxPreviewRole | undefined;
  can: (key: Permission) => boolean;
}

export interface CrmInboxScope {
  /** Preview as (inbox.preview_as): every read asks `as`, and nothing writes. */
  preview: CrmInboxPreviewRole | undefined;
  /** The chats opened from the gated list, by the key they open with (phone or teacher ref). */
  opened: Readonly<Record<string, CrmOpenedChat>>;
  setPreview: (as: CrmInboxPreviewRole | undefined) => void;
  open: (chat: CrmOpenedChat & { thread: string }) => void;
  clear: () => void;
}

export type CrmInboxScopeStore = StoreApi<CrmInboxScope>;
