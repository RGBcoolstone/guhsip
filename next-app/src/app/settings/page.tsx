"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSupabase } from "@/lib/supabase/use-supabase";

type Account={username:string;avatar_url:string|null};
export default function SettingsPage(){
  const supabase=useSupabase();
  const [account,setAccount]=useState<Account|null>(null);
  const [isAdmin,setIsAdmin]=useState(false);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  useEffect(()=>{let alive=true;(async()=>{
    const {data:{user}}=await supabase.auth.getUser();
    if(!alive)return;
    if(!user){window.location.replace("/login?next=%2Fsettings");return;}
    const [p,a]=await Promise.all([
      supabase.from("profiles").select("username,avatar_url").eq("id",user.id).maybeSingle(),
      supabase.from("admins").select("user_id").eq("user_id",user.id).maybeSingle()
    ]);
    if(!alive)return;
    setAccount(p.data as Account|null);setIsAdmin(!!a.data);setLoading(false);
  })().catch(()=>{if(alive){setNotice("Couldn't load account settings.");setLoading(false);}});
  return()=>{alive=false};},[supabase]);
  async function logout(){setBusy(true);const {error}=await supabase.auth.signOut();if(error){setNotice("Couldn't sign out. Please try again.");setBusy(false);return;}window.location.replace("/login");}
  if(loading)return <main className="g-settings-shell">Loading your settings…</main>;
  return <main className="g-settings-shell">
    <header className="g-settings-header"><Link href="/feed">← GUHSIP</Link><p className="g-eyebrow">YOUR SPACE, YOUR RULES</p><h1>Settings<span>.</span></h1><p>Manage your account and how you use GUHSIP.</p></header>
    <section className="g-settings-account"><div className="g-settings-avatar">{account?.avatar_url?<img src={account.avatar_url} alt=""/>:account?.username?.slice(0,1).toUpperCase()||"G"}</div><div><b>@{account?.username||"Guhsipper"}</b><small>Your GUHSIP account</small></div><Link href="/profile?edit=1">Edit profile ↗</Link></section>
    <section className="g-settings-group"><p className="g-eyebrow">ACCOUNT</p><Link href="/profile"><span>◎</span><div><b>Your profile</b><small>View your public profile, sips and followers.</small></div><i>↗</i></Link><Link href="/profile?edit=1"><span>✎</span><div><b>Edit your profile</b><small>Change your photo, bio and links.</small></div><i>↗</i></Link><Link href="/messages"><span>✉</span><div><b>Messages</b><small>Open your private conversations.</small></div><i>↗</i></Link><Link href="/notifications"><span>♧</span><div><b>Notifications</b><small>Review follows, comments and reactions.</small></div><i>↗</i></Link></section>
    <section className="g-settings-group"><p className="g-eyebrow">COMMUNITY</p><div className="g-settings-info"><span>◇</span><div><b>Keep GUHSIP welcoming</b><small>Respect boundaries, don&apos;t harass other members, and report harmful content. Blocking a member stops direct contact.</small></div></div><Link href="/rules"><span>◇</span><div><b>Community guidelines</b><small>Read the rules that keep this space welcoming.</small></div><i>↗</i></Link><Link href="/privacy"><span>◈</span><div><b>Privacy policy</b><small>Understand what information is stored and how it is used.</small></div><i>↗</i></Link><Link href="/terms"><span>▤</span><div><b>Terms of use</b><small>Read the terms for using GUHSIP.</small></div><i>↗</i></Link></section>
    {isAdmin&&<section className="g-settings-group"><p className="g-eyebrow">ADMINISTRATION</p><Link href="/admin"><span>✦</span><div><b>Admin dashboard</b><small>Moderation and community management.</small></div><i>↗</i></Link></section>}
    <button className="g-settings-logout" disabled={busy} onClick={()=>void logout()}>{busy?"Signing out…":"Log out of GUHSIP"}</button>
    {notice&&<p className="g-settings-notice">{notice}</p>}
    <footer className="g-settings-footer">GUHSIP · A CoolStone Innovates Project</footer>
  </main>;
}
