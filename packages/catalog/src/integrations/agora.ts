import { z } from 'zod';

// Agora, the classroom's third engine (docs/82): the value checks of its keys.

/** An App ID or an App Certificate: a token signed with anything else is refused in the room. */
export const agoraHexKey = z.string().regex(/^[0-9a-f]{32}$/i, 'invalid_value');

/** The user name of the REST API's Basic header, which a colon would cut short. */
export const agoraCustomerId = z
  .string()
  .max(200)
  .regex(/^[A-Za-z0-9_-]+$/, 'invalid_value');
