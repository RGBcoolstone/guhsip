"use client";
import {useEffect,useState,type FormEvent} from "react";
import type {AuthChangeEvent,Session} from "@supabase/supabase-js";
import Link from "next/link";
import {useSupabase} from "@/lib/supabase/use-supabase";
export default function ResetPasswordPage(){
 const supabase=useSupabase();const [ready,setReady]=useState(false);const [password,setPassword]=useState("");const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");
 useEffect(()=>{let alive=true;const {data:listener}=supabase.auth.onAuthStateChange((event:AuthChangeEvent,session:Session|null)=>{if(alive&&event==="PASSWORD_RECOVERY"&&session)setReady(true);});supabase.auth.getSession().then((result:{data:{session:Session|null}})=>{if(alive&&result.data.session)setReady(true);});const timer=window.setTimeout(()=>{if(alive&&!ready)setNotice("This reset link is invalid or expired. Request a new one.");},5000);return()=>{alive=false;window.clearTimeout(timer);listener.subscription.unsubscribe();};},[supabase,ready]);
 async function save(e:FormEvent){e.preventDefault();if(password.length<8){setNotice("Password must be at least 8 characters.");return;}setBusy(true);const {error}=await supabase.auth.updateUser({password});setBusy(false);if(error){setNotice(error.message);return;}window.location.replace("/feed");}
 return <main className="g-auth-shell"><section className="g-auth-card"><Link className="g-feed-brand" href="/">GUHSI<span>P</span></Link><p className="g-eyebrow">PASSWORD RESET</p><h1>Choose a new <span>password.</span></h1>{ready?<form onSubmit={save}><label>New password<input type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="new-password" placeholder="At least 8 characters"/></label><button disabled={busy}>{busy?"Saving…":"Save password"}</button></form>:<p className="g-auth-intro">Checking your reset link…</p>}{notice&&<p className="g-auth-notice" role="status">{notice}</p>}{notice.includes("expired")&&<Link className="g-auth-primary-link" href="/forgot-password">Request another reset link</Link>}</section></main>;
}
