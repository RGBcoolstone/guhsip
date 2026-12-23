"use client";
import {useState,type FormEvent} from "react";
import Link from "next/link";
import {useSupabase} from "@/lib/supabase/use-supabase";
export default function ForgotPasswordPage(){
 const supabase=useSupabase();const [mode,setMode]=useState<"code"|"email">("code");const [username,setUsername]=useState("");const [code,setCode]=useState("");const [password,setPassword]=useState("");const [email,setEmail]=useState("");const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [success,setSuccess]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setNotice("");setSuccess(false);
  if(mode==="code"){
   if(password.length<8){setNotice("Password must be at least 8 characters.");setBusy(false);return;}
   const {data,error}=await supabase.rpc("reset_password",{uname:username.trim(),code:code.replace(/[^A-Za-z0-9]/g,"").toUpperCase(),newpw:password});
   if(error)setNotice("Couldn't reset the password. Please try again.");
   else if(data){setNotice("Password changed. You can now log in.");setSuccess(true);}
   else setNotice("Wrong username or recovery code, or too many tries. Wait 15 minutes.");
  }else{
   const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:new URL("/reset-password",window.location.origin).toString()});
   if(error)setNotice("Couldn't send the reset email. Please check the address and try again.");
   else{setNotice("If that email has an account, a reset link is on its way.");setSuccess(true);}
  }
  setBusy(false);
 }
 return <main className="g-auth-shell"><section className="g-auth-card"><Link className="g-feed-brand" href="/">GUHSI<span>P</span></Link><p className="g-eyebrow">ACCOUNT RECOVERY</p><h1>Get back <span>in.</span></h1><p className="g-auth-intro">Use your saved recovery code, or request a password reset link by email.</p><div className="g-auth-switch"><button className={mode==="code"?"active":""} onClick={()=>{setMode("code");setNotice("");}}>Recovery code</button><button className={mode==="email"?"active":""} onClick={()=>{setMode("email");setNotice("");}}>Email link</button></div><form onSubmit={submit}>{mode==="code"?<><label>Username<input value={username} onChange={e=>setUsername(e.target.value)} required placeholder="Your GUHSIP username"/></label><label>Recovery code<input value={code} onChange={e=>setCode(e.target.value)} required placeholder="XXXX-XXXX-XXXX-XXXX" autoCapitalize="characters"/></label><label>New password<input type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required placeholder="At least 8 characters"/></label></>:<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label>}<button disabled={busy}>{busy?"Please wait…":mode==="code"?"Set new password":"Send reset link"}</button></form>{notice&&<p className={success?"g-auth-success":"g-auth-notice"} role="status">{notice}</p>}{success&&mode==="code"&&<Link className="g-auth-primary-link" href="/login">Go to login</Link>}<p className="g-auth-back"><Link href="/login">Back to login</Link></p></section></main>;
}
