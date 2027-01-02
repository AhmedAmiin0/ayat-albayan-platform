/** The phase 5 migrations (docs/77-crm-pipeline-plan Task 2), in order. */
export const PIPELINE_MIGRATIONS = [
  '20270102000100_pipeline_cards.sql',
  '20270102000110_lead_status_event.sql',
  '20270102000120_lead_move.sql',
] as const;
