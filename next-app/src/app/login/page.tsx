"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "email-reset" | "recovery-reset" | "recovery-save";
const fieldStyle: CSSProperties = { display:"block", width:"100%", marginTop:7, padding:"13px 14px", borderRadius:10, border:"1px solid var(--line)", background:"#090d09", color:"var(--ink)" };

export default function LoginPage() {
  const router = useRouter();
  const [mode,setMode]=useState<Mode>("login");
  const [identity,setIdentity]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [visible,setVisible]=useState(false);
  const [accepted,setAccepted]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [success,setSuccess]=useState(false);
  const [destination,setDestination]=useState("/feed");
  const [recoveryCode,setRecoveryCode]=useState("");
  const [recoveryUsername,setRecoveryUsername]=useState("");
  const [newPassword,setNewPassword]=useState("");

  useEffect(()=>{
    const requested=new URLSearchParams(window.location.search).get("next");
    const safe=requested?.startsWith("/")&&!requested.startsWith("//")?requested:"/feed";
    setDestination(safe);
    void (async()=>{const sb=getSupabaseBrowserClient();const {data:{session}}=await sb.auth.getSession();if(session){const {data:admin}=await sb.from("admins").select("user_id").eq("user_id",session.user.id).maybeSingle();router.replace(admin?"/admin":safe);}})();
  },[router]);

  const showMessage=(value:string,ok=false)=>{setMessage(value);setSuccess(ok);};
  const go=(next:Mode)=>{setMode(next);setMessage("");setSuccess(false);setBusy(false);};

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();showMessage("");
    const sb=getSupabaseBrowserClient();setBusy(true);
    try{
      if(mode==="login"){
        if(password.length<8)throw new Error("Password must be at least 8 characters.");
        const normalized=identity.trim().toLowerCase();
        const {data,error}=await sb.auth.signInWithPassword({email:normalized.includes("@")?normalized:normalized+"@guhsip.app",password});
        if(error)throw error;
        const {data:admin}=await sb.from("admins").select("user_id").eq("user_id",data.user.id).maybeSingle();
        router.replace(admin?"/admin":destination);router.refresh();return;
      }
      if(mode==="signup"){
        const username=identity.trim().toLowerCase();
        if(!/^[a-z0-9_]{3,20}$/.test(username))throw new Error("Username must be 3 to 20 letters, numbers or underscores.");
        if(password.length<8)throw new Error("Password must be at least 8 characters.");
        if(!accepted)throw new Error("Confirm that you're 18 or older and accept the community rules.");
        const {data:free,error:checkError}=await sb.rpc("username_free",{u:username});
        if(checkError)throw checkError;
        if(!free)throw new Error("That username is taken or reserved.");
        const {data,error}=await sb.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{username},emailRedirectTo:new URL("/auth/callback?next=/onboarding",window.location.origin).toString()}});
        if(error)throw error;
        if(data.user?.identities&&!data.user.identities.length)throw new Error("That email already has an account. Try logging in.");
        if(data.session){
          const bytes=crypto.getRandomValues(new Uint8Array(16));const alphabet="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
          const code=Array.from(bytes,b=>alphabet[b%alphabet.length]).join("");
          const {error:codeError}=await sb.rpc("set_recovery",{code});
          if(!codeError){setRecoveryCode(code.match(/.{4}/g)?.join("-")??code);go("recovery-save");return;}
          showMessage("Account created, but GUHSIP couldn't create your recovery code. Keep your password safe and continue.",true);
          router.replace("/onboarding");router.refresh();return;
        }
        showMessage("Almost done. Check your email and verify your account before logging in. Check spam too.",true);
        return;
      }
      if(mode==="email-reset"){
        const {error}=await sb.auth.resetPasswordForEmail(email.trim(),{redirectTo:new URL("/reset",window.location.origin).toString()});
        if(error)throw error;
        showMessage("If that email has an account, a password reset link is on its way.",true);return;
      }
      if(newPassword.length<8)throw new Error("Password must be at least 8 characters.");
      const {data,error}=await sb.rpc("reset_password",{uname:recoveryUsername.trim(),code:recoveryCode.replace(/[^A-Za-z0-9]/g,"").toUpperCase(),newpw:newPassword});
      if(error)throw error;
      if(data){showMessage("Password changed. You can now log in.",true);setTimeout(()=>go("login"),1400);}
      else showMessage("Wrong username or recovery code, or too many tries. Wait 15 minutes.");
    }catch(error){
      const raw=error instanceof Error?error.message:"";
      if(!navigator.onLine||/failed to fetch|network|load failed/i.test(raw))showMessage("You're offline. Check your connection and try again.");
      else if(/already|registered/i.test(raw))showMessage("That email already has an account. Try logging in.");
      else if(/rate|too many/i.test(raw))showMessage("Too many attempts. Wait a few minutes and try again.");
      else if(/confirm/i.test(raw))showMessage("Verify your email first. Check your inbox and spam folder.");
      else showMessage(raw||"Something went wrong. Please try again.");
    }finally{setBusy(false);}
  }

  async function googleSignIn(){
    setBusy(true);showMessage("Connecting to Google…",true);
    try{const sb=getSupabaseBrowserClient();const {error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:new URL("/auth/callback?next="+encodeURIComponent(destination),window.location.origin).toString()}});if(error)throw error;}
    catch(error){showMessage(error instanceof Error?error.message:"Google sign-in could not start.");setBusy(false);}
  }

  if(mode==="recovery-save")return <main className="shell" style={{maxWidth:520,paddingTop:72,paddingBottom:80}}><a className="brand" href="/">GUHSI<span>P</span></a><section className="preview" style={{marginTop:28,transform:"none"}}><p className="eyebrow">SAVE THIS BEFORE YOU CONTINUE</p><h1 style={{fontSize:42,marginTop:12}}>Your recovery code.</h1><p className="lede">This code is shown once. Save it somewhere private. It lets you reset your password without email.</p><div className="g-recovery-code">{recoveryCode}</div><button className="pill" type="button" onClick={()=>{void navigator.clipboard.writeText(recoveryCode);showMessage("Recovery code copied.",true);}}>Copy code</button><button className="pill" type="button" style={{marginLeft:8}} onClick={()=>{router.replace("/onboarding");router.refresh();}}>I saved it — continue</button><p role="status">{message}</p></section></main>;

  const title=mode==="signup"?"Join the circle.":mode==="email-reset"?"Reset your password.":mode==="recovery-reset"?"Reset with recovery code.":"Welcome back.";
  return <main className="shell" style={{maxWidth:520,paddingTop:72,paddingBottom:80}}>
    <a className="brand" href="/">GUHSI<span>P</span></a>
    <section className="preview" style={{marginTop:28,transform:"none"}}>
      <p className="eyebrow">YOUR PEOPLE. YOUR STORIES. YOUR SPACE.</p><h1 style={{fontSize:48,marginTop:12}}>{title}</h1>
      {(mode==="login"||mode==="signup")&&<div style={{display:"flex",gap:10,marginBottom:22}}><button className="pill" type="button" onClick={()=>go("login")}>Log in</button><button className="pill" type="button" onClick={()=>go("signup")}>Sign up</button></div>}
      <form onSubmit={submit} style={{display:"grid",gap:12}}>
        {mode==="login"||mode==="signup"?<>
          <label><span>{mode==="login"?"Email or username":"Choose a username"}</span><input required value={identity} onChange={e=>setIdentity(e.target.value)} autoComplete={mode==="login"?"username":"nickname"} style={fieldStyle}/></label>
          {mode==="signup"&&<label><span>Email address</span><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" style={fieldStyle}/></label>}
          <label><span>Password</span><div style={{display:"flex",gap:8}}><input required minLength={8} type={visible?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="login"?"current-password":"new-password"} style={fieldStyle}/><button className="g-eye-toggle" type="button" onClick={()=>setVisible(v=>!v)} aria-label={visible?"Hide password":"Show password"}>{visible?"Hide":"Show"}</button></div></label>
          {mode==="signup"&&<label style={{display:"flex",gap:10,alignItems:"flex-start",color:"var(--muted)",fontSize:13}}><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/>I am 18 or older and agree to follow the <a href="/rules" target="_blank">GUHSIP community rules</a>.</label>}
          <button className="pill" disabled={busy} type="submit">{busy?"Please wait…":mode==="login"?"Log in":"Create account"}</button>
        </>:mode==="email-reset"?<>
          <label><span>Email address</span><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" style={fieldStyle}/></label><button className="pill" disabled={busy}>{busy?"Sending…":"Send reset link"}</button>
        </>:<>
          <label><span>Username</span><input required value={recoveryUsername} onChange={e=>setRecoveryUsername(e.target.value)} style={fieldStyle}/></label>
          <label><span>Recovery code</span><input required value={recoveryCode} onChange={e=>setRecoveryCode(e.target.value)} style={fieldStyle}/></label>
          <label><span>New password</span><input required minLength={8} type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} style={fieldStyle}/></label>
          <button className="pill" disabled={busy}>{busy?"Updating…":"Set new password"}</button>
        </>}
      </form>
      <p role="status" aria-live="polite" style={{color:success?"#a3ff12":message?"#ff9b9b":"var(--muted)",minHeight:24,fontSize:13}}>{message}</p>
      {mode==="login"&&<><div style={{textAlign:"center",color:"var(--muted)",padding:"16px 0"}}>or</div><button className="pill" disabled={busy} type="button" onClick={googleSignIn}>Continue with Google</button><p style={{fontSize:12,color:"var(--muted)",marginTop:14}}>By continuing, you confirm you are 18 or older and accept the community rules.</p><p style={{fontSize:13,color:"var(--muted)"}}>Forgot your password? <button className="g-inline-link" type="button" onClick={()=>go("recovery-reset")}>Use recovery code</button> or <button className="g-inline-link" type="button" onClick={()=>go("email-reset")}>email me a reset link</button>.</p></>}
      {(mode==="email-reset"||mode==="recovery-reset")&&<button className="g-inline-link" type="button" onClick={()=>go("login")}>Back to login</button>}
    </section>
  </main>;
}
