import { Suspense } from "react";
import ProfileClient from "./ProfileClient";
export default function ProfilePage(){return <Suspense fallback={<main className="g-profile-shell">Loading profile…</main>}><ProfileClient /></Suspense>}
