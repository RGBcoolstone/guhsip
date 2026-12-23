"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSupabase } from "@/lib/supabase/use-supabase";
type Notice={id:string;kind:string;post_id:string|null;snippet:string|null;read:boolean;created_at:string;profiles:{username:string;avatar_url:string|null;verified:boolean}|null};
type Update={id:string;title:string|null;body:string;created_at:string};
const ago=(v:string)=>{const m=Math.max(0,Math.floor((Date.now()-new Date(v).getTime())/60000));return m<1?"just now":m<60?m+"m ago":m<1440?Math.floor(m/60)+"h ago":new Date(v).toLocaleDateString();};
const icon=(kind:string)=>({surprise:"🍵",follow:"✳",comment:"💬",warning:"⚑"}[kind]||"✦");
const action=(kind:string)=>kind==="surprise"?"gave your sip a tea":kind==="follow"?"started following you":kind==="warning"?"sent you a community warning":"commented on your sip";
export default function NotificationsPage(){
 const supabase=useSupabase();
 const [items,setItems]=useState<Notice[]>([]);
 const [updates,setUpdates]=useState<Update[]>([]);
 const [filter,setFilter]=useState<"all"|"unread">("all");
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");
 const unread=items.filter(n=>!n.read).length;
 const shown=useMemo(()=>items.filter(n=>filter==="all"||!n.read),[items,filter]);
 useEffect(()=>{let alive=true;(async()=>{
  const {data:{user}}=await supabase.auth.getUser();if(!alive)return;
  if(!user){window.location.replace("/login?next=%2Fnotifications");return;}
  const [n,u]=await Promise.all([
   supabase.from("notifications").select("id,kind,post_id,snippet,read,created_at,profiles!actor_id(username,avatar_url,verified)").order("created_at",{ascending:false}).limit(75),
   supabase.from("upsips").select("id,title,body,created_at").order("created_at",{ascending:false}).limit(20)
  ]);
  if(!alive)return;
  if(n.error)setNotice("Couldn't load activity. Refresh and try again.");
  setItems((n.data||[]) as unknown as Notice[]);setUpdates((u.data||[]) as Update[]);
  setLoading(false);
 })().catch(()=>{if(alive){setNotice("Couldn't load notifications.");setLoading(false);}});
 return()=>{alive=false};},[supabase]);
 async function mark(ids:string[]){
  if(!ids.length)return;
  const {error}=await supabase.from("notifications").update({read:true}).in("id",ids);
  if(error){setNotice("Couldn't update notifications. Please try again.");return;}
  setItems(rows=>rows.map(n=>ids.includes(n.id)?{...n,read:true}:n));
  await supabase.from("profiles").update({updates_seen_at:new Date().toISOString()}).eq("id",(await supabase.auth.getUser()).data.user?.id||"");
 }
 return <main className="g-notifications-shell">
  <header className="g-notifications-header"><div><Link href="/feed">← GUHSIP</Link><p className="g-eyebrow">YOUR COMMUNITY, IN REAL TIME</p><h1>Activity <span>centre.</span></h1><p>Every follow, reaction and conversation around your sips.</p></div>{unread>0&&<button onClick={()=>void mark(items.filter(n=>!n.read).map(n=>n.id))}>Mark all read</button>}</header>
  <div className="g-notification-toolbar"><div><button className={filter==="all"?"active":""} onClick={()=>setFilter("all")}>All activity <span>{items.length}</span></button><button className={filter==="unread"?"active":""} onClick={()=>setFilter("unread")}>Unread <span>{unread}</span></button></div><small>{shown.length} updates</small></div>
  {updates.map(u=><article className="g-notification-update" key={u.id}><small>✦ GUHSIP UPDATE · {ago(u.created_at)}</small>{u.title&&<b>{u.title}</b>}<p>{u.body}</p></article>)}
  {loading?<div className="g-notification-empty">Loading your activity…</div>:shown.length?shown.map(n=>{const p=n.profiles;const target=n.kind==="follow"&&p?.username?"/profile?u="+encodeURIComponent(p.username):n.post_id?"/feed?post="+encodeURIComponent(n.post_id):"/feed";return <article className={"g-notification-item "+(!n.read?"unread":"")} key={n.id}><Link href={target} className="g-notification-main"><span className="g-notification-icon">{icon(n.kind)}</span><span className="g-notification-avatar">{p?.avatar_url?<img src={p.avatar_url} alt=""/>:(p?.username||"?").slice(0,1).toUpperCase()}</span><span className="g-notification-copy"><b>@{p?.username||"GUHSIP member"} {p?.verified&&"✓"}</b><span>{action(n.kind)}</span>{n.snippet&&<small className="g-notification-snippet">“{n.snippet}”</small>}<small>{ago(n.created_at)}</small></span></Link>{!n.read?<button className="g-mark-one" onClick={()=>void mark([n.id])}>Mark read</button>:<span className="g-read-label">Read</span>}</article>;}):<div className="g-notification-empty"><span>✦</span><b>{filter==="unread"?"You're all caught up.":"Your corner is quiet."}</b><p>{filter==="unread"?"No unread updates right now.":"When someone follows, reacts or comments, you'll see it here."}</p></div>}
  {notice&&<p className="g-notification-notice">{notice}</p>}
 </main>;
}
