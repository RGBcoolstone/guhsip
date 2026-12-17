import { Suspense } from "react";
import ReportClient from "./ReportClient";
export default function ReportPage(){return <Suspense fallback={<main className="g-utility">Loading report form…</main>}><ReportClient /></Suspense>;}
