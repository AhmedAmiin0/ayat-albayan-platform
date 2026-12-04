import type { BodySlot, TemplateParamsInput, TemplateView, ThreadLesson } from '@ab/shared';
import type { Outgoing } from '@/inbox/thread/hooks/use-thread';

export type Position = BodySlot;

export interface TemplateFormProps {
  template: TemplateView;
  lessons: readonly ThreadLesson[];
  /** Thread display name (guardian ?? lead's WhatsApp name ?? teacher): contact_name's default. */
  contactName?: string | null;
  onBack: () => void;
  onSend: (out: Outgoing) => void;
  /** The draft fills the free-text slot, overriding the prefill. */
  initial?: TemplateParamsInput | undefined;
}
