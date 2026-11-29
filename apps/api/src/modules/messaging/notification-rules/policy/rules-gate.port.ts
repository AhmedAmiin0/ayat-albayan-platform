import type { SendGateView } from '@ab/shared';

/**
 * Is sending on, and if not why: the catalogue's gate reason. A port provided by WhatsappModule
 * (the SendGate), so the rules never import the whatsapp module, which reads the rules back.
 */
export abstract class RulesGate {
  abstract state(): Promise<Omit<SendGateView, 'queued'>>;
}
