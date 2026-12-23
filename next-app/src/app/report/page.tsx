import {Suspense} from "react";
import ReportClient from "./ReportClient";
export default function ReportPage(){return <Suspense fallback={<main className="g-report-shell">Preparing report…</main>}><ReportClient/></Suspense>}
