import { Suspense } from "react";
import SearchClient from "./SearchClient";
export default function SearchPage(){return <Suspense fallback={<main className="g-search-shell">Loading discovery…</main>}><SearchClient/></Suspense>}
