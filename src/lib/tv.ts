import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Article, TvShow, Ad, AdSlot } from "@/lib/types";

let publicClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && !url.includes("votre-projet") && !key.includes("votre-cle"));
}

export function getPublicClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!publicClient) {
    publicClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return publicClient;
}

export const PUBLIC_VISIBLE_STATUSES = ["published", "scheduled"] as const;

export function isPublicVideo(article: Article): boolean {
  const now = Date.now();
  const pub = new Date(article.published_at).getTime();
  const visibleStatus = article.status === "published" || (article.status === "scheduled" && pub <= now);
  const videoFlag = article.is_video === true || (typeof article.video_url === "string" && article.video_url.trim().length > 0);
  return visibleStatus && videoFlag;
}

export function sortByDateDesc<T extends { published_at: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
}

export async function getPublishedVideos(limit = 50): Promise<Article[]> {
  const supabase = getPublicClient();
  if (!supabase) return [];
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("is_video", true)
    .in("status", [...PUBLIC_VISIBLE_STATUSES])
    .lte("published_at", nowIso)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) {
    // fallback: no is_video column
    const { data: d2 } = await supabase
      .from("articles")
      .select("*")
      .not("video_url", "is", null)
      .in("status", [...PUBLIC_VISIBLE_STATUSES])
      .lte("published_at", nowIso)
      .order("published_at", { ascending: false })
      .limit(limit);
    return sortByDateDesc(((d2 ?? []) as Article[]).filter((a) => !!a.video_url && a.video_url.trim()));
  }
  return sortByDateDesc(((data ?? []) as Article[]).filter((a) => a.video_url && a.video_url.trim()));
}

export async function getFeaturedVideo(): Promise<Article | null> {
  const videos = await getPublishedVideos(12);
  return videos.find((v) => v.is_featured) ?? videos[0] ?? null;
}

export async function getVideoBySlug(slug: string): Promise<Article | null> {
  const supabase = getPublicClient();
  if (!supabase) return null;
  const nowIso = new Date().toISOString();
  const { data } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .in("status", [...PUBLIC_VISIBLE_STATUSES])
    .lte("published_at", nowIso)
    .maybeSingle();
  const article = (data as Article | null) ?? null;
  if (!article) return null;
  if (!article.video_url || !article.video_url.trim()) return null;
  return article;
}

export async function getVideosByShow(showId: string, limit = 24): Promise<Article[]> {
  const videos = await getPublishedVideos(100);
  return videos.filter((v) => v.tv_show_id === showId).slice(0, limit);
}

export async function getRelatedVideos(current: Article, limit = 6): Promise<Article[]> {
  const videos = await getPublishedVideos(40);
  return videos.filter((v) => v.id !== current.id && (current.tv_show_id ? v.tv_show_id === current.tv_show_id : true)).slice(0, limit)
    .concat(videos.filter((v) => v.id !== current.id).slice(0, limit))
    .filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i)
    .slice(0, limit);
}

export async function getTvShows(): Promise<TvShow[]> {
  const supabase = getPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("tv_shows")
    .select("*")
    .eq("is_visible", true)
    .order("display_order", { ascending: true });
  if (error) return [];
  return (data ?? []) as TvShow[];
}

export async function getAllTvShows(): Promise<TvShow[]> {
  const supabase = getPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("tv_shows")
    .select("*")
    .order("display_order", { ascending: true });
  if (error) return [];
  return (data ?? []) as TvShow[];
}

export async function getTvShowBySlug(slug: string): Promise<TvShow | null> {
  const supabase = getPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("tv_shows")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) return null;
  return (data as TvShow | null) ?? null;
}

export async function getActiveAd(slot: AdSlot): Promise<Ad | null> {
  const supabase = getPublicClient();
  if (!supabase) return null;
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .eq("slot", slot)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error || !data) return null;
  const ads = (data as Ad[]).filter((ad) => {
    const startsOk = !ad.starts_at || ad.starts_at <= nowIso;
    const endsOk = !ad.ends_at || ad.ends_at >= nowIso;
    return startsOk && endsOk;
  });
  return ads[0] ?? null;
}

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.replace("/", "") || null;
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return v;
      const m = u.pathname.match(/\/(embed|shorts|live)\/([^/?]+)/);
      if (m) return m[2];
    }
  } catch { /* noop */ }
  return null;
}

export function vimeoId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("vimeo.com")) {
      const m = u.pathname.match(/\/(\d+)/);
      if (m) return m[1];
    }
  } catch { /* noop */ }
  return null;
}

export function embedUrl(url: string): string | null {
  const yt = youtubeId(url);
  if (yt) return `https://www.youtube.com/embed/${yt}?autoplay=0&rel=0&modestbranding=1&color=white`;
  const vm = vimeoId(url);
  if (vm) return `https://player.vimeo.com/video/${vm}`;
  if (/\.(mp4|webm|m3u8)(\?|$)/i.test(url)) return url;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") || u.hostname.includes("vimeo.com")) return url;
  } catch { return null; }
  // HLS/other direct URLs
  if (/^https?:\/\//.test(url)) return url;
  return null;
}

export function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(url);
}

export function isLikelyImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const v = url.trim();
  if (!v) return false;
  if (/\.(jpe?g|png|webp|gif|avif|svg)(\?|#|$)/i.test(v)) return true;
  if (v.includes("/vi/")) return true;
  if (v.includes("supabase")) return true;
  return false;
}

export function thumbnailFor(article: Pick<Article, "image_url" | "video_url">): string | null {
  const img = article.image_url?.trim();
  if (img && isLikelyImageUrl(img)) return img;
  const yt = youtubeId(article.video_url ?? "");
  if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
  return null;
}
