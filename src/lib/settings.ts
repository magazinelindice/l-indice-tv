import { getPublicClient } from "@/lib/tv";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/types";

export function normalizeSiteSettings(raw: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  return {
    id: raw.id ?? 1,
    tv_live_enabled: Boolean(raw.tv_live_enabled),
    tv_live_title: typeof raw.tv_live_title === "string" && raw.tv_live_title.trim() ? raw.tv_live_title.trim() : null,
    tv_live_url: typeof raw.tv_live_url === "string" && raw.tv_live_url.trim() ? raw.tv_live_url.trim() : null,
    updated_at: raw.updated_at ?? "",
  };
}

export async function getTvSettings(): Promise<SiteSettings> {
  const supabase = getPublicClient();
  if (!supabase) return DEFAULT_SITE_SETTINGS;
  const { data, error } = await supabase
    .from("site_settings")
    .select("id,tv_live_enabled,tv_live_title,tv_live_url,updated_at")
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return DEFAULT_SITE_SETTINGS;
  return normalizeSiteSettings(data as Partial<SiteSettings>);
}
