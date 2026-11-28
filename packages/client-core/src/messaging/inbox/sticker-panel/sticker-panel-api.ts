import { stickerPanelRoutes, stickerSendRoutes } from '@ab/shared';
import { type Call } from '../../../core/http';
import type { StickerPanelCalls } from './sticker-panel-api.types';

/** The emoji panel's stickers and GIFs on one api client; every answer parsed strictly. */
export function stickerPanelCalls(call: Call): StickerPanelCalls {
  return {
    list: () => call({ route: stickerPanelRoutes.list }),
    favourite: (body) => call({ route: stickerPanelRoutes.favourite, body }),
    unfavourite: (params) => call({ route: stickerPanelRoutes.unfavourite, params }),
    gifs: (query) => call({ route: stickerPanelRoutes.gifs, query }),
    sticker: ({ params, body }) => call({ route: stickerSendRoutes.sticker, params, body }),
    gif: ({ params, body }) => call({ route: stickerSendRoutes.gif, params, body }),
  };
}
