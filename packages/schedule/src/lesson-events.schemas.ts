import { z } from 'zod';

/** Events accepted by `POST /lessons/:id/status`; the others have their own routes. */
export const STATUS_ROUTE_EVENTS = ['complete', 'mark_late', 'mark_no_show', 'excuse'] as const;
export const statusRouteEventSchema = z.enum(STATUS_ROUTE_EVENTS);
export type StatusRouteEvent = z.infer<typeof statusRouteEventSchema>;

/** Who cancelled a lesson (CancelRequest.by). */
export const CANCEL_BY = ['teacher', 'admin', 'student'] as const;
export const cancelBySchema = z.enum(CANCEL_BY);
export type CancelBy = z.infer<typeof cancelBySchema>;
