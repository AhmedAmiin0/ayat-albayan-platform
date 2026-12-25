/** The phase 5 migrations (docs/77-crm-pipeline-plan Task 2), in order. */
export const PIPELINE_MIGRATIONS = [
  '20261230000100_pipeline_cards.sql',
  '20261230000110_lead_status_event.sql',
  '20261230000120_lead_move.sql',
] as const;
