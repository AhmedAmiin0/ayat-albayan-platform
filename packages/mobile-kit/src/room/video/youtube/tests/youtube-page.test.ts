import { youtubeEmbedUrl } from '@ab/shared/video';
import { staysInPlayer, youtubePage } from '../youtube-page';

const ID = 'dQw4w9WgXcQ';

test('the page embeds only the nocookie player built from the id', () => {
  const page = youtubePage(ID);
  expect(page).toContain(`src="${youtubeEmbedUrl(ID)}"`);
  expect(page).toContain('https://www.youtube.com/iframe_api');
  expect(page?.match(/<iframe/g)).toHaveLength(1);
});

test('an id the room’s schema refuses gets no page', () => {
  expect(youtubePage('"><script>')).toBeNull();
  expect(youtubePage('dQw4w9WgXc/')).toBeNull();
  expect(youtubePage('')).toBeNull();
});

test('the web view stays on the player: YouTube’s own pages only, never a link out', () => {
  expect(staysInPlayer('about:blank')).toBe(true);
  expect(staysInPlayer(youtubeEmbedUrl(ID))).toBe(true);
  expect(staysInPlayer('https://www.youtube.com/iframe_api')).toBe(true);
  expect(staysInPlayer('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(false);
  expect(staysInPlayer('https://evil.example.com/embed/x')).toBe(false);
  expect(staysInPlayer('intent://scan/#Intent;end')).toBe(false);
});
