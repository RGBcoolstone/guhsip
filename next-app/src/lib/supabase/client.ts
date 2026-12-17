import { createBrowserClient } from "@supabase/ssr";

let client: ReturnType<typeof createBrowserClient> | undefined;

export function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  // Client components are pre-rendered on the server during a Next.js build.
  // Give that render a non-networking placeholder; the browser must have real
  // public Supabase configuration before any authenticated action can run.
  if (typeof window === "undefined" && (!url || !key)) {
    return createBrowserClient("http://127.0.0.1:54321", "server-render-placeholder");
  }
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }

  client ??= createBrowserClient(url, key);
  return client;
}
