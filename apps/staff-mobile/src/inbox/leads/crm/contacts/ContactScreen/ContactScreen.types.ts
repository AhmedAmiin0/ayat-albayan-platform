import type { Href } from 'expo-router';

/** A button to today's screen of an official record. */
export interface RecordLink {
  key: string;
  label: string;
  href: Href;
}
