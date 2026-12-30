// YouTube Thumbnail Saver: shared helpers.

export const DEFAULTS = {
  size: 'max', // max (1280x720) | high (640x480) | medium (480x360)
  format: 'jpg', // jpg | webp
  pattern: '{n} - {title}', // tokens: {title} {channel} {id} {n} (position in the channel list, newest first)
  folder: 'YouTube Thumbnails/{channel}',
  removeHashtags: true,
  saveAs: false,
};
export const ACCENT = { light: '#b45309', dark: '#fbbf24' };

// Thumbnail sizes YouTube keeps for every video, biggest first. "max" only exists when the
// uploader's video is HD; a missing size falls back to the next one.
export const SIZES = {
  max: ['maxresdefault', 'sddefault', 'hqdefault'],
  high: ['sddefault', 'hqdefault'],
  medium: ['hqdefault'],
};
export const SIZE_LABEL = { maxresdefault: '1280×720', sddefault: '640×480', hqdefault: '480×360' };

export function thumbUrl(id, name, format) {
  return format === 'webp' ? `https://i.ytimg.com/vi_webp/${id}/${name}.webp` : `https://i.ytimg.com/vi/${id}/${name}.jpg`;
}

// Injected into the YouTube tab: reads the channel's name and the videos listed on the open tab
// (Videos, Shorts or Live), in page order. Works with whatever YouTube has loaded so far.
export function scanChannel() {
  const path = location.pathname;
  const tab = (path.match(/\/(videos|shorts|streams|featured)\/?$/) || [])[1] || null;
  const header = document.querySelector('yt-page-header-view-model h1, #page-header h1, ytd-c4-tabbed-header-renderer #channel-name #text, ytd-channel-name #text');
  const channel = (header && header.textContent.trim()) || document.title.replace(/\s*-\s*YouTube\s*$/, '').trim();
  const handle = (path.match(/^\/(@[^/]+)/) || [])[1] || '';
  const root = document.querySelector('ytd-browse:not([hidden])') || document;
  const found = new Map();
  const isDuration = (t) => /^\s*\d{1,2}(:\d{2}){1,2}\s*$/.test(t);
  for (const a of root.querySelectorAll('a[href*="/watch?v="], a[href*="/shorts/"]')) {
    const href = a.getAttribute('href') || '';
    const m = href.match(/[?&]v=([A-Za-z0-9_-]{11})/) || href.match(/\/shorts\/([A-Za-z0-9_-]{11})/);
    if (!m) continue;
    if (a.closest('ytd-guide-renderer, ytd-mini-guide-renderer, #masthead')) continue;
    const id = m[1];
    // How good a title this link gives: its title attribute > the title element > its text.
    let title = '';
    let rank = 0;
    const attr = (a.getAttribute('title') || '').trim();
    const titleEl = a.querySelector('#video-title, [class*="title"]');
    const text = (titleEl ? titleEl.textContent : a.textContent || '').replace(/\s+/g, ' ').trim();
    if (attr) { title = attr; rank = 3; } else if (titleEl && text) { title = text; rank = 2; } else if (text && !isDuration(text)) { title = text; rank = 1; }
    const prev = found.get(id);
    if (!prev) found.set(id, { id, title, rank, isShort: href.includes('/shorts/') || tab === 'shorts' });
    else if (rank > prev.rank) Object.assign(prev, { title, rank });
  }
  const videos = [...found.values()].map(({ rank, ...v }) => ({ ...v, title: v.title || v.id }));
  return { channel, handle, tab, url: location.href, videos };
}

// Injected: brings YouTube's "load more" marker at the end of the grid into view so it fetches the
// next batch, then waits for the new videos to appear.
export async function loadMore() {
  const count = () => document.querySelectorAll('ytd-browse:not([hidden]) a[href*="/watch?v="], ytd-browse:not([hidden]) a[href*="/shorts/"]').length;
  const before = count();
  const marker = () => document.querySelector('ytd-browse:not([hidden]) ytd-continuation-item-renderer');
  for (let round = 0; round < 2 && count() === before; round++) {
    const m = marker();
    if (m) m.scrollIntoView({ block: 'end' });
    window.scrollTo(0, document.documentElement.scrollHeight);
    for (let i = 0; i < 25 && count() === before; i++) await new Promise((r) => setTimeout(r, 400));
  }
  await new Promise((r) => setTimeout(r, 800));
  return { more: count() > before, end: !marker() };
}

export function cleanName(s, max = 150) {
  return String(s || '')
    .replace(/[\u0000-\u001f<>:"/\\|?*\u007f]+/g, ' ')
    .replace(/\s+/g, ' ').trim()
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, max).trim();
}

export function tidyTitle(title, removeHashtags = true) {
  if (!removeHashtags) return title;
  const t = String(title || '').replace(/(^|\s)#(?=[\p{N}_]*\p{L})[\p{L}\p{N}_]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return t || title;
}

// n is the video's position in the channel list (1 = newest); width pads it (001, 002...).
// tab: the channel tab the list came from; Shorts and Live get their own subfolder so their
// numbering doesn't mix with the Videos tab.
export function buildFilename(s, channel, video, n, width, ext, tab) {
  const fill = (str) => String(str || '')
    .replace(/\{title\}/g, tidyTitle(video.title, s.removeHashtags !== false))
    .replace(/\{channel\}/g, channel || 'YouTube')
    .replace(/\{id\}/g, video.id)
    .replace(/\{n\}/g, String(n).padStart(width, '0'));
  let name = fill(s.pattern || DEFAULTS.pattern).replace(/^\s*-\s*|\s*-\s*$/g, '').trim();
  if (!cleanName(name)) name = video.id;
  const sub = { shorts: 'Shorts', streams: 'Live' }[tab] || '';
  const parts = `${fill(s.folder)}/${sub}`.split(/[\\/]+/).map((p) => cleanName(p, 80)).filter(Boolean);
  return [...parts, `${cleanName(name, 180)}.${ext}`].join('/');
}
