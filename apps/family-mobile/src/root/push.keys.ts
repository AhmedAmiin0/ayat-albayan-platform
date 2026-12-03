// Registration runs once per start; no write refreshes it, so it sits outside every API root.
export const familyPushKeys = {
  registration: ['push', 'family-registration'] as const,
};
