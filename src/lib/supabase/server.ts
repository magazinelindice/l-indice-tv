import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/client";
import type { AdminProfile } from "@/lib/types";

export async function getServerUser(): Promise<{ id: string } | null> {
  try {
    const { url, anonKey } = getSupabaseEnv();
    const cookieStore = await cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            /* server render */
          }
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    return data.user;
  } catch {
    return null;
  }
}

export type AdminSession = {
  user: User;
  profile: AdminProfile | null;
};

export const getCurrentAdminProfile = cache(async (): Promise<AdminSession | null> => {
  try {
    const { url, anonKey } = getSupabaseEnv();
    const cookieStore = await cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            /* server render */
          }
        },
      },
    });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase
      .from("admin_users")
      .select("id, email, full_name, role, is_active, created_at")
      .eq("id", user.id)
      .maybeSingle();
    return { user, profile: (profile as AdminProfile | null) ?? null };
  } catch {
    return null;
  }
});

export function createServiceRoleClient(): SupabaseClient {
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || serviceKey.includes("votre-cle")) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY non configurée.");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
