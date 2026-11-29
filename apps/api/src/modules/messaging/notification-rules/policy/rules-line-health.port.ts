import type { LineHealthView } from '@ab/shared';

/**
 * The kept line checks the catalogue shows. A port provided by WhatsappModule (LineHealthStore),
 * so the rules never import the whatsapp module, which reads the rules back.
 */
export abstract class RulesLineHealth {
  abstract all(): Promise<LineHealthView[]>;
}
