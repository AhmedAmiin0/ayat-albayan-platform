import type { ShowCallParams } from './lesson-call.types';

/** The lock-screen call (docs/79 §3): the native module on Android, nothing elsewhere. */
export interface LessonCallPort {
  /** This build can draw the call (the API then sends it the data-only push). */
  readonly available: boolean;
  show(params: ShowCallParams): void;
  cancel(ringId: string): void;
  /** Android 14+ full-screen intents allowed; true below 14; false without the module. */
  canFullScreen(): Promise<boolean>;
  openFullScreenSettings(): void;
  /** The call screen's buttons, acting on the activity that shows it. */
  answer(): void;
  decline(): void;
}
