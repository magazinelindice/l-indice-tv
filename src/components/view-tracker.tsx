"use client";

import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function ViewTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    const key = `viewed:${articleId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    try {
      const supabase = createSupabaseBrowserClient();
      void supabase.rpc("increment_article_views", { article_id: articleId }).then(() => {});
    } catch {
      /* ignore */
    }
  }, [articleId]);
  return null;
}
