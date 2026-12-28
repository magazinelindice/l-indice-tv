"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; session: Session };

export function useAdminAuth() {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void (async () => {
      let supabase;
      try {
        supabase = createSupabaseBrowserClient();
      } catch (error) {
        if (active) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Supabase n'est pas configuré.",
          });
        }
        return;
      }

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        if (!session) {
          router.replace("/admin/login");
          return;
        }
        setState({ status: "ready", session });
      });
      unsubscribe = () => subscription.unsubscribe();
      if (!active) { unsubscribe(); return; }

      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (!data.session) { router.replace("/admin/login"); return; }
      setState({ status: "ready", session: data.session });
    })();

    return () => { active = false; unsubscribe?.(); };
  }, [router]);

  const signOut = useCallback(async () => {
    try { await createSupabaseBrowserClient().auth.signOut(); }
    finally { router.replace("/admin/login"); router.refresh(); }
  }, [router]);

  return { ...state, signOut };
}
