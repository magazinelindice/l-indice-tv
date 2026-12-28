export type ArticleStatus = "draft" | "published" | "scheduled";

export const ARTICLE_STATUS_LABEL: Record<ArticleStatus, string> = {
  draft: "Brouillon",
  published: "Publié",
  scheduled: "Programmé",
};

export type AdminRole = "super_admin" | "editor" | "author";
export const ADMIN_ROLE_LABEL: Record<AdminRole, string> = {
  super_admin: "Super administrateur",
  editor: "Rédacteur en chef",
  author: "Auteur",
};

export type AdminProfile = {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
};

export type Article = {
  id: string;
  slug: string;
  title: string;
  dek: string;
  category: string;
  content: string;
  author: string | null;
  author_avatar_url: string | null;
  video_url: string | null;
  video_duration: string | null;
  image_url: string | null;
  image_caption: string | null;
  is_featured: boolean;
  is_premium: boolean;
  status: ArticleStatus;
  views_count: number;
  published_at: string;
  created_at: string;
  updated_at: string;
  // TV extension (may be absent in DB; handled in app)
  tv_show_id?: string | null;
  is_video?: boolean | null;
};

export type TvShow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  host: string | null;
  schedule: string | null;
  poster_url: string | null;
  banner_url: string | null;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
};

export type AdSlot = "tv_home_banner" | "tv_player" | "tv_sidebar";
export const AD_SLOTS: AdSlot[] = ["tv_home_banner", "tv_player", "tv_sidebar"];
export const AD_SLOT_LABEL: Record<AdSlot, string> = {
  tv_home_banner: "Bannière accueil TV",
  tv_player: "Sous le lecteur vidéo",
  tv_sidebar: "Barre latérale TV",
};

export type Ad = {
  id: string;
  name: string;
  slot: AdSlot;
  image_url: string;
  image_mobile_url: string | null;
  href: string;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  impressions: number;
  clicks: number;
  created_at: string;
};

export type SiteSettings = {
  id: number;
  tv_live_enabled: boolean;
  tv_live_title: string | null;
  tv_live_url: string | null;
  updated_at: string;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  tv_live_enabled: false,
  tv_live_title: null,
  tv_live_url: null,
  updated_at: "",
};

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
