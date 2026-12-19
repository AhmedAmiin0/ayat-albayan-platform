import type { TextSpan } from '@ab/core';
import type { ReactNode, Ref } from 'react';
import type { GrowingFieldHandle } from '../../../ui/form/Field';

/** One write mode over the box (a reply; later an internal note): a tab once there are two. */
export interface ComposerTab {
  key: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}

/** The text both the row and the full-screen editor show: one value, set from code too. */
export interface ComposerText {
  value: string;
  onChangeText: (text: string) => void;
  /** The box's spoken name and placeholder. */
  label: string;
  maxLength?: number;
  onSelectionChange?: (selection: TextSpan) => void;
  onBlur?: () => void;
  fieldRef?: Ref<GrowingFieldHandle | null>;
}

/** The full-screen editor's own send button: it sends, then the editor closes. */
export interface ComposerSend {
  onSend: () => void;
  disabled: boolean;
}

export interface ChatComposerProps {
  text: ComposerText;
  /** The tools under the text, in reading order (emoji, quick replies, attach, camera…). */
  tools: ReactNode;
  /** The round button at the tools row's end (send, or the microphone). */
  action: ReactNode;
  send: ComposerSend;
  /** The full-screen editor's title (a reply to the chat's name). */
  fullTitle: string;
  /** At the head row's end, before the full-screen button (the reply window). */
  hint?: ReactNode;
  /** A line over the composer (a voice note's state). */
  above?: ReactNode;
  /** Takes the text row's place (a voice recording). */
  replace?: ReactNode;
  /** The write modes; a tab row only with two or more. */
  tabs?: readonly ComposerTab[];
}

export interface FullScreenEditorProps {
  visible: boolean;
  title: string;
  text: ComposerText;
  send: ComposerSend;
  onClose: () => void;
}

export interface ComposerTabsProps {
  tabs: readonly ComposerTab[] | undefined;
}
