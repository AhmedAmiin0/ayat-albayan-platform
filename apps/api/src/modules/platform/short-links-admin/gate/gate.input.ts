import { notFound } from '@/common/http/errors';
import { RouteInput } from '@/common/http/route';

/** A gate route's input; a malformed code reads as an unknown link (404). */
export const gateInput = () => RouteInput({ badParam: () => notFound('short_link_not_found') });
