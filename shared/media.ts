/**
 * Works out what a media URL is and how to show it. Used by the website and
 * the admin, so both agree. No dependencies.
 *
 *  - image  : an uploaded photo (or any image URL)
 *  - video  : an uploaded video file (.mp4 / .webm / .mov / .m4v)
 *  - embed  : a YouTube, TikTok, Facebook or Instagram video link
 */
export type MediaKind = 'image' | 'video' | 'embed';

export interface MediaInfo {
  kind: MediaKind;
  /** iframe src for embeds */
  embedUrl?: string;
  /** a still image to use in grids, when one can be worked out */
  thumbnail?: string;
  /** which platform an embed comes from */
  provider?: 'youtube' | 'tiktok' | 'facebook' | 'instagram';
  /** portrait embeds (TikTok, Reels) need a taller frame */
  portrait?: boolean;
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  return m ? m[1] : null;
}

export function mediaInfo(url: string | undefined | null): MediaInfo {
  const u = (url ?? '').trim();
  const yt = youtubeId(u);
  if (yt) {
    return { kind: 'embed', provider: 'youtube', embedUrl: `https://www.youtube.com/embed/${yt}?rel=0`,
      thumbnail: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, portrait: /\/shorts\//i.test(u) };
  }
  const tt = u.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i) || u.match(/tiktok\.com\/(?:embed\/v2|v)\/(\d+)/i);
  if (tt) return { kind: 'embed', provider: 'tiktok', embedUrl: `https://www.tiktok.com/embed/v2/${tt[1]}`, portrait: true };
  const ig = u.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([\w-]+)/i);
  if (ig) return { kind: 'embed', provider: 'instagram', embedUrl: `https://www.instagram.com/${ig[1] === 'reels' ? 'reel' : ig[1]}/${ig[2]}/embed`, portrait: ig[1] !== 'p' };
  if (/facebook\.com\/.+\/videos\/|facebook\.com\/(watch|reel)|fb\.watch\//i.test(u)) {
    return { kind: 'embed', provider: 'facebook', portrait: /\/reel\//i.test(u),
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false` };
  }
  if (VIDEO_EXT.test(u)) return { kind: 'video' };
  return { kind: 'image', thumbnail: u };
}

export const isVideoLike = (url: string | undefined | null) => mediaInfo(url).kind !== 'image';

/** Short labels for platform links pasted into the admin. */
export const PROVIDER_LABEL: Record<NonNullable<MediaInfo['provider']>, string> = {
  youtube: 'YouTube', tiktok: 'TikTok', facebook: 'Facebook', instagram: 'Instagram',
};
