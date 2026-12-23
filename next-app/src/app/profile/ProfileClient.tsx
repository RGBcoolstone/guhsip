"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSupabase } from "@/lib/supabase/use-supabase";

type Profile = { id:string; username:string; created_at:string; avatar_url:string|null; bio:string|null; links:string[]|null; verified:boolean };
type Sip = { id:string; body:string|null; image_url:string|null; created_at:string; community_id:string; post_type:string; rating:number|null; view_count:number; surprises:{user_id:string}[]; comments:{count:number}[] };
const safeLink = (value:string) => /^https?:\/\/\S+$/i.test(value);
const ago = (value:string) => { const n=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/60000)); return n<1?"just now":n<60?n+"m ago":n<1440?Math.floor(n/60)+"h ago":Math.floor(n/1440)+"d ago"; };

export default function ProfileClient() {
  const supabase=useSupabase();
  const params=useSearchParams();
  const username=params.get("u");
  const shouldEdit=params.get("edit")==="1";
  const [me,setMe]=useState("");
  const [profile,setProfile]=useState<Profile|null>(null);
  const [sips,setSips]=useState<Sip[]>([]);
  const [sipCount,setSipCount]=useState(0);
  const [loading,setLoading]=useState(true);
  const [followers,setFollowers]=useState(0);
  const [following,setFollowing]=useState(0);
  const [isFollowing,setIsFollowing]=useState(false);
  const [isBlocked,setIsBlocked]=useState(false);
  const [editing,setEditing]=useState(false);
  const [bio,setBio]=useState("");
  const [links,setLinks]=useState(["","",""]);
  const [photo,setPhoto]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [recoveryCode,setRecoveryCode]=useState("");
  const [recoveryBusy,setRecoveryBusy]=useState(false);
  const [deleteBusy,setDeleteBusy]=useState(false);

  useEffect(()=>{let alive=true;(async()=>{
    const {data:{user}}=await supabase.auth.getUser(); if(!alive)return;
    if(!user){window.location.href="/login?next=/profile";return;} setMe(user.id);
    const cols="id,username,created_at,avatar_url,bio,links,verified";
    let q=supabase.from("profiles").select(cols);
    q=username?q.eq("username",username.toLowerCase()):q.eq("id",user.id);
    const {data}=await q.maybeSingle(); if(!alive)return;
    if(!data){setMessage("We couldn't find that Guhsipper.");setLoading(false);return;}
    const p=data as Profile;setProfile(p);setBio(p.bio||"");setLinks([...(p.links||[]),"","",""].slice(0,3));if(shouldEdit&&p.id===user.id)setEditing(true);
    const [posts,argumentsCount,followersCount,followingCount,followRow,blockRow]=await Promise.all([
      supabase.from("posts").select("id,body,image_url,created_at,community_id,post_type,rating,view_count,surprises(user_id),comments(count)").eq("author_id",p.id).order("created_at",{ascending:false}).limit(30),
      supabase.from("posts").select("id",{count:"exact",head:true}).eq("author_id",p.id),
      supabase.from("follows").select("follower_id",{count:"exact",head:true}).eq("following_id",p.id),
      supabase.from("follows").select("following_id",{count:"exact",head:true}).eq("follower_id",p.id),
      p.id===user.id?Promise.resolve({data:null}):supabase.from("follows").select("following_id").eq("follower_id",user.id).eq("following_id",p.id).maybeSingle(),
      p.id===user.id?Promise.resolve({data:null}):supabase.from("blocks").select("blocked_id").eq("blocker_id",user.id).eq("blocked_id",p.id).maybeSingle()
    ]);
    if(!alive)return;setSips((posts.data||[]) as Sip[]);setSipCount((argumentsCount.count)||0);setLoading(false);setFollowers(followersCount.count||0);setFollowing(followingCount.count||0);setIsFollowing(!!followRow.data);setIsBlocked(!!blockRow.data);
  })().catch((error)=>{if(alive){setMessage(error instanceof Error?error.message:"Couldn't load this profile.");setLoading(false);}});return()=>{alive=false}},[username,shouldEdit,supabase]);

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!profile||profile.id!==me)return;setBusy(true);setMessage("");
    try{
      const cleanLinks=links.map(x=>x.trim()).filter(Boolean);
      if(cleanLinks.some(x=>!safeLink(x)))throw new Error("Links must begin with http:// or https://.");
      const update:{bio:string|null;links:string[];avatar_url?:string}={bio:bio.trim()||null,links:cleanLinks};
      if(photo){
        if(!/^image\/(jpeg|png|webp)$/i.test(photo.type)||photo.size>10*1024*1024)throw new Error("Choose a JPEG, PNG or WebP image under 10 MB.");
        const ext=photo.type.split("/")[1];const path=me+"/avatar-"+Date.now()+"."+ext;
        const upload=await supabase.storage.from("post-images").upload(path,photo,{contentType:photo.type});
        if(upload.error)throw upload.error;
        update.avatar_url=supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
      }
      const {error}=await supabase.from("profiles").update(update).eq("id",me);if(error)throw error;
      setProfile({...profile,...update});setEditing(false);setPhoto(null);setMessage("Profile updated.");
    }catch(e){setMessage(e instanceof Error?e.message:"Couldn't update your profile.");}
    finally{setBusy(false);}
  }
  async function makeRecoveryCode(){
    if(recoveryBusy)return;
    if(!window.confirm("A new recovery code replaces your current one. Continue?"))return;
    setRecoveryBusy(true);setMessage("");
    const alphabet="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    const code=Array.from(bytes,b=>alphabet[b%alphabet.length]).join("");
    const {error}=await supabase.rpc("set_recovery",{code});
    setRecoveryBusy(false);
    if(error){setMessage("Couldn't create a recovery code. Please try again.");return;}
    setRecoveryCode(code.match(/.{4}/g)?.join("-")||code);
  }
  async function deleteAccount(){
    if(deleteBusy)return;
    if(window.prompt("This permanently deletes your account, sips, comments and messages. Type DELETE to confirm.")!=="DELETE")return;
    setDeleteBusy(true);setMessage("");
    const {error}=await supabase.rpc("delete_my_account");
    if(error){setMessage("Couldn't delete your account. Please try again.");setDeleteBusy(false);return;}
    await supabase.auth.signOut();
    window.location.replace("/");
  }
  async function follow(){
    if(!profile)return;setIsFollowing(v=>!v);
    const result=isFollowing?await supabase.from("follows").delete().match({follower_id:me,following_id:profile.id}):await supabase.from("follows").insert({following_id:profile.id});
    if(result.error)setIsFollowing(v=>!v);else setFollowers(n=>Math.max(0,n+(isFollowing?-1:1)));
  }
  async function toggleBlock(){
    if(!profile||profile.id===me)return;
    if(!isBlocked&&!window.confirm("Block @"+profile.username+"? Their sips and comments will be hidden from your feed."))return;
    const result=isBlocked?await supabase.from("blocks").delete().match({blocker_id:me,blocked_id:profile.id}):await supabase.from("blocks").insert({blocked_id:profile.id});
    if(result.error){setMessage("Couldn't update the block setting.");return;}
    setIsBlocked(!isBlocked);
  }
  if(!profile)return <main className="g-profile-shell"><p className="g-profile-note">{message||"Loading profile…"}</p></main>;
  const own=profile.id===me;
  return <main className="g-profile-shell">
    <header className="g-profile-top"><Link href="/feed">← Back to the conversation</Link><span className="g-eyebrow">GUHSIP MEMBER</span></header>
    <section className="g-profile-card">
      <div className="g-profile-main"><div className="g-profile-avatar">{profile.avatar_url?<img src={profile.avatar_url} alt="" />:profile.username.slice(0,1).toUpperCase()}</div><div className="g-profile-name"><h1>@{profile.username} {profile.verified&&<span className="g-verified">✓</span>}</h1><p>On GUHSIP since {new Date(profile.created_at).toLocaleDateString(undefined,{month:"long",year:"numeric"})}</p></div>
      <div className="g-profile-actions">{own?<button onClick={()=>setEditing(v=>!v)}>{editing?"Close editor":"Edit profile"}</button>:<><button onClick={()=>void follow()}>{isFollowing?"Following":"＋ Follow"}</button><Link href={"/messages?u="+encodeURIComponent(profile.username)}>Message</Link><Link href={"/report?u="+encodeURIComponent(profile.username)}>Report</Link><button onClick={()=>void toggleBlock()}>{isBlocked?"Unblock":"Block"}</button></>}</div></div>
      <div className="g-profile-stats"><span><b>{sipCount}</b> sips</span><span><b>{followers}</b> Guhsippers</span><span><b>{following}</b> following</span></div>
      <p className="g-profile-bio">{profile.bio|| (own?"Add a bio so people know your vibe.":"No bio yet.")}</p>
      {!!profile.links?.length&&<div className="g-profile-links">{profile.links.filter(safeLink).map(link=><a key={link} href={link} target="_blank" rel="noopener noreferrer nofollow">{link.replace(/^https?:\/\/(www\.)?/i,"").slice(0,42)} ↗</a>)}</div>}
      {editing&&own&&<form className="g-profile-editor" onSubmit={save}><label>Profile photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/></label><label>Bio<textarea maxLength={200} value={bio} onChange={e=>setBio(e.target.value)} placeholder="Tell people a little about yourself."/></label>{links.map((link,i)=><label key={i}>Link {i+1}<input value={link} onChange={e=>setLinks(old=>old.map((v,j)=>j===i?e.target.value:v))} placeholder="https://…"/></label>)}<button disabled={busy}>{busy?"Saving…":"Save profile"}</button><div className="g-profile-security"><h3>Account recovery</h3><p>Create a one-time recovery code so you can reset your password without email. Creating a new code replaces the old one.</p><button type="button" disabled={recoveryBusy} onClick={()=>void makeRecoveryCode()}>{recoveryBusy?"Creating…":"Generate recovery code"}</button>{recoveryCode&&<div className="g-recovery-code"><code>{recoveryCode}</code><button type="button" onClick={()=>void navigator.clipboard.writeText(recoveryCode)}>Copy code</button><small>Save this code somewhere private. It will only be shown here once.</small></div>}<h3>Delete account</h3><p>Permanently remove your account, sips, comments and messages. This cannot be undone.</p><button type="button" className="g-delete-account" disabled={deleteBusy} onClick={()=>void deleteAccount()}>{deleteBusy?"Deleting account…":"Delete my account"}</button></div></form>}
    </section>
    <div className="g-profile-feed-heading"><h2>Recent sips</h2><span>{sips.length} shown</span></div>
    {loading?<div className="g-profile-empty">Loading sips…</div>:sips.length===0?<div className="g-profile-empty">No sips here yet.</div>:sips.map(s=><article className="g-profile-sip" key={s.id}><small>{s.community_id} · {ago(s.created_at)}</small>{s.body&&<p>{s.body}</p>}{s.image_url&&<img src={s.image_url} alt="Post attachment"/>}<div><span>🍵 {s.surprises.length} teas</span><span>💬 {s.comments[0]?.count||0} comments</span><span>{s.view_count||0} views</span></div></article>)}
    {message&&<p className="g-profile-note" role="status">{message}</p>}
  </main>;
}
