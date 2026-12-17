"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import type { AuthChangeEvent } from "@supabase/supabase-js";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
const sb=getSupabaseBrowserClient();
export default function ResetPage(){const [ready,setReady]=useState(false);const [password,setPassword]=useState("");const [notice,setNotice]=useState("Checking your password reset link…");const [busy,setBusy]=useState(false);
useEffect(()=>{const {data}=sb.auth.onAuthStateChange((event: AuthChangeEvent)=>{if(event==="PASSWORD_RECOVERY"){setReady(true);setNotice("");}});const timer=window.setTimeout(()=>{if(!ready)setNotice("This link may be invalid or expired. Request a new password reset from the login page.");},5000);return()=>{data.subscription.unsubscribe();window.clearTimeout(timer);}},[ready]);
async function save(e:FormEvent){e.preventDefault();if(password.length<8){setNotice("Password must be at least 8 characters.");return;}setBusy(true);const {error}=await sb.auth.updateUser({password});if(error)setNotice(error.message);else window.location.href="/feed";setBusy(false);}
return <main className="g-utility"><header className="g-utility-head"><Link className="g-brand" href="/">GUHSI<span>P</span></Link></header><p className="g-eyebrow">ACCOUNT SECURITY</p><h1>Choose a new <span>password.</span></h1>{ready?<form className="g-report-form" onSubmit={save}><label>New password<input className="g-search-input" type="password" minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button disabled={busy}>{busy?"Saving…":"Save password"}</button></form>:<p className="g-muted">{notice}</p>}</main>}
