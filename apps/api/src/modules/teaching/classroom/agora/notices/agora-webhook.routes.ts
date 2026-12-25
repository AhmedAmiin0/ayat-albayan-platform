import { defineRoute } from '@ab/core';
import { agoraWebhookAnswerSchema } from './agora-notice.schemas';

/**
 * Agora's notifications, which no client calls (docs/81 §6). The signature is of the raw bytes and
 * is checked before the body is read, so the route declares no body.
 */
export const agoraWebhookRoutes = {
  receive: defineRoute({
    method: 'POST',
    path: '/agora/webhook',
    response: agoraWebhookAnswerSchema,
    isPublic: true,
    tags: ['classroom'],
  }),
};
