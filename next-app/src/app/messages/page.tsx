import { Suspense } from "react";
import MessagesClient from "./messages-client";

export default function MessagesPage() {
  return <Suspense fallback={<main className="g-messages"><p>Loading your conversations…</p></main>}><MessagesClient /></Suspense>;
}
