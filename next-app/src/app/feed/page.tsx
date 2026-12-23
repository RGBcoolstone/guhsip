import { Suspense } from "react";
import FeedClient from "@/components/feed/feed-client";

export default function FeedPage() {
  return <Suspense fallback={<main className="g-feed-shell">Loading your feed…</main>}><FeedClient /></Suspense>;
}
