"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useSupabase} from "@/lib/supabase/use-supabase";
const reasons=["Harassment or bullying","Hate or threats","Nudes or sexual content","Private info or doxxing","Targets a named person","Spam or scam","Other"];
export default function ReportClient(){
 const supabase=useSupabase();const params=useSearchParams();const postId=params.get("p");const username=params.get("u");const commentId=params.get("c");const isDm=params.get("dm")==="1";
 const [userId,setUserId]=useState("");const [target,setTarget]=useState("");const [reason,setReason]=useState(reasons[0]);const [detail,setDetail]=useState("");const [busy,setBusy]=useState(false);const [done,setDone]=useState(false);const [duplicate,setDuplicate]=useState(false);const [notice,setNotice]=useState("");
 useEffect(()=>{let alive=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!alive)return;if(!user){window.location.replace("/login?next=%2Freport");return;}setUserId(user.id);
  if(postId){const {data}=await supabase.from("posts").select("body,profiles!author_id(username)").eq("id",postId).maybeSingle();if(alive)setTarget(data?"Reporting @"+((data.profiles as {username:string}|null)?.username||"member")+"'s sip: "+(data.body||"[image]").slice(0,90):"Reporting a sip.");}
  else if(commentId)setTarget("Reporting a comment.");
  else if(username)setTarget("Reporting the profile @"+username);
  else setTarget("Choose a post, comment or profile to report.");
 })().catch(()=>{if(alive)setNotice("Couldn't load the report target.");});return()=>{alive=false}},[supabase,postId,username,commentId]);
 async function submit(e:FormEvent){e.preventDefault();if(busy||!userId)return;setBusy(true);setNotice("");
  const row:{reason:string;post_id?:string;comment_id?:string;profile_id?:string}={reason:reason+(detail.trim()?": "+detail.trim():"")};
  if(postId)row.post_id=postId;else if(commentId)row.comment_id=commentId;else if(username){const {data}=await supabase.from("profiles").select("id").eq("username",username.toLowerCase()).maybeSingle();if(!data){setNotice("We couldn't find that profile.");setBusy(false);return;}row.profile_id=data.id;}else{setNotice("This report has no valid target.");setBusy(false);return;}
  if(isDm&&username){const {data:p}=await supabase.from("profiles").select("id").eq("username",username.toLowerCase()).maybeSingle();if(p){const {data:m}=await supabase.from("messages").select("body").eq("sender_id",p.id).eq("recipient_id",userId).order("created_at",{ascending:false}).limit(5);const recentMessages=(m??[]) as Array<{body:string}>;if(recentMessages.length)row.reason+=" | Recent messages: "+recentMessages.map((message)=>message.body).reverse().join(" / ").slice(0,1500);}}
  const {error}=await supabase.from("reports").insert(row);if(error&&/duplicate|unique/i.test(error.message)){setDuplicate(true);setDone(true);}else if(error)setNotice("Couldn't send your report. Please try again.");else setDone(true);
  setBusy(false);
 }
 return <main className="g-report-shell"><header><Link href="/feed">← GUHSIP</Link><p className="g-eyebrow">HELP KEEP THE COMMUNITY SAFE</p><h1>Report <span>content.</span></h1><p>Reports are reviewed by the GUHSIP moderation team.</p></header><section className="g-report-card">{done?<div className="g-report-success"><span>✓</span><h2>{duplicate?"Already reported":"Thanks for reporting."}</h2><p>{duplicate?<span>You&apos;ve already reported this item. It&apos;s under review.</span>:"Your report has been sent to the moderation team. Thank you for helping keep GUHSIP safe."}</p><Link href="/feed">Back to the conversation</Link></div>:<form onSubmit={submit}><p className="g-report-target">{target||"Loading report target…"}</p><label>What&apos;s the issue?<select value={reason} onChange={e=>setReason(e.target.value)}>{reasons.map(x=><option key={x}>{x}</option>)}</select></label><label>Anything else we should know? <small>(optional)</small><textarea maxLength={300} value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Add useful context for the moderators…"/></label>{notice&&<p className="g-report-notice">{notice}</p>}<button disabled={busy||!target}>{busy?"Sending report…":"Submit report"}</button></form>}</section></main>;
}
