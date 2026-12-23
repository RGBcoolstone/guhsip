"use client";

import { useEffect,useMemo,useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSupabase } from "@/lib/supabase/use-supabase";
type Person={id:string;username:string;avatar_url:string|null;verified:boolean;bio:string|null};
type Sip={id:string;author_id:string;body:string|null;image_url:string|null;created_at:string;community_id:string;post_type:string;profiles:{username:string;avatar_url:string|null;verified:boolean}|null;surprises:{user_id:string}[];comments:{count:number}[]};
const topics=[["gaming","🎮 Gaming"],["music","🎧 Music"],["tech","💻 Tech"],["campus","🎓 Campus"],["sports","⚽ Sports"],["relationships","💬 Relationships"]];
const ago=(v:string)=>{const m=Math.max(0,Math.floor((Date.now()-new Date(v).getTime())/60000));return m<1?"just now":m<60?m+"m ago":m<1440?Math.floor(m/60)+"h ago":new Date(v).toLocaleDateString();};
export default function SearchClient(){
 const supabase=useSupabase();const params=useSearchParams();
 const [query,setQuery]=useState(params.get("q")||"");const [people,setPeople]=useState<Person[]>([]);const [sips,setSips]=useState<Sip[]>([]);
 const [me,setMe]=useState("");const [following,setFollowing]=useState<string[]>([]);const [blocked,setBlocked]=useState<string[]>([]);
 const [loading,setLoading]=useState(false);const [searched,setSearched]=useState(false);const [notice,setNotice]=useState("");
 useEffect(()=>{let alive=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!alive)return;if(!user){window.location.replace("/login?next=%2Fsearch");return;}setMe(user.id);const [f,b]=await Promise.all([supabase.from("follows").select("following_id").eq("follower_id",user.id),supabase.from("blocks").select("blocked_id").eq("blocker_id",user.id)]);if(!alive)return;setFollowing((f.data||[]).map((r:{following_id:string})=>r.following_id));setBlocked((b.data||[]).map((r:{blocked_id:string})=>r.blocked_id));})();return()=>{alive=false}},[supabase]);
 async function search(value=query){
  const term=value.trim();setQuery(value);if(term.length<2){setPeople([]);setSips([]);setSearched(false);setNotice("");return;}
  setLoading(true);setNotice("");setSearched(true);
  const safe=term.replace(/[%_\\]/g,"\\$&");
  const [p,s]=await Promise.all([
   supabase.from("profiles").select("id,username,avatar_url,verified,bio").ilike("username","%"+safe+"%").limit(12),
   supabase.from("posts").select("id,author_id,body,image_url,created_at,community_id,post_type,profiles!author_id(username,avatar_url,verified),surprises(user_id),comments(count)").eq("hidden",false).ilike("body","%"+safe+"%").order("created_at",{ascending:false}).limit(30)
  ]);
  if(p.error&&s.error)setNotice("Couldn't search right now. Please try again.");
  setPeople(((p.data||[]) as Person[]).filter(x=>!blocked.includes(x.id)));setSips(((s.data||[]) as unknown as Sip[]).filter(x=>!blocked.includes(x.author_id)));setLoading(false);
 }
 async function toggleFollow(id:string){
  const active=following.includes(id);setFollowing(rows=>active?rows.filter(x=>x!==id):[...rows,id]);
  const r=active?await supabase.from("follows").delete().match({follower_id:me,following_id:id}):await supabase.from("follows").insert({following_id:id});
  if(r.error){setFollowing(rows=>active?[...rows,id]:rows.filter(x=>x!==id));setNotice("Couldn't update your follow. Try again.");}
 }
 const resultCount=people.length+sips.length;
 return <main className="g-search-shell">
  <header className="g-search-hero"><Link href="/feed">← GUHSIP</Link><p className="g-eyebrow">THE COMMUNITY IS YOURS</p><h1>Find your people.<br/><span>Follow the conversation.</span></h1><p>Search Guhsippers and discover sips from across the community.</p></header>
  <form className="g-search-box" onSubmit={e=>{e.preventDefault();void search();}}><span>⌕</span><input value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value.trim().length<2){setPeople([]);setSips([]);setSearched(false);}}} type="search" placeholder="Search people or sips…" aria-label="Search GUHSIP"/>{query&&<button type="button" onClick={()=>{setQuery("");setPeople([]);setSips([]);setSearched(false);}}>Clear</button>}<button type="submit" disabled={loading||query.trim().length<2}>{loading?"Searching…":"Search"}</button></form>
  <div className="g-search-topics">{topics.map(([q,label])=><button key={q} onClick={()=>void search(q)}>{label}</button>)}</div>
  {loading?<div className="g-search-empty">Looking through the community…</div>:!searched?<div className="g-search-empty"><span>⌕</span><b>What's on your mind?</b><p>Search a username, a topic, or a phrase to get started.</p></div>:resultCount===0?<div className="g-search-empty"><span>✦</span><b>No matches yet.</b><p>Try another username, topic or phrase.</p></div>:<>
   {!!people.length&&<><h2 className="g-search-section-title">People <small>{people.length}</small></h2><div className="g-people-grid">{people.map(p=><article className="g-person-card" key={p.id}><div className="g-search-avatar">{p.avatar_url?<img src={p.avatar_url} alt=""/>:p.username.slice(0,1).toUpperCase()}</div><div><Link href={"/profile?u="+encodeURIComponent(p.username)}><b>@{p.username} {p.verified&&<span className="g-verified">✓</span>}</b></Link><p>{p.bio||"GUHSIP member"}</p></div><button disabled={p.id===me} onClick={()=>void toggleFollow(p.id)}>{p.id===me?"You":following.includes(p.id)?"Following":"+ Follow"}</button></article>)}</div></>}
   {!!sips.length&&<><h2 className="g-search-section-title">Sips <small>{sips.length}</small></h2>{sips.map(s=><article className="g-search-sip" key={s.id}><header><Link href={"/profile?u="+encodeURIComponent(s.profiles?.username||"")}><b>@{s.profiles?.username||"Guhsipper"}</b></Link><small>{s.community_id} · {ago(s.created_at)}</small></header>{s.body&&<p>{s.body}</p>}{s.image_url&&<img src={s.image_url} alt="Post attachment"/>}<footer><span>🍵 {s.surprises.length} teas</span><span>💬 {s.comments[0]?.count||0} comments</span><Link href={"/feed?post="+s.id}>Open conversation ↗</Link></footer></article>)}</>}
  </>}
  {notice&&<p className="g-search-notice">{notice}</p>}
 </main>;
}
