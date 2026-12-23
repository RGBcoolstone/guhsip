import { Suspense } from "react";
import MessagesClient from "./MessagesClient";

export default function MessagesPage() {
  return <Suspense fallback={<main className="g-messages-shell">Loading messages…</main>}><MessagesClient /></Suspense>;
}
