import type { ReactNode } from 'react';

export interface SendLine {
  text: string;
  glyph: ReactNode;
}

export interface SettingsScreenState {
  google: boolean;
  replies: boolean;
  sendLine: SendLine | undefined;
}
