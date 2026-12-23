"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSupabase } from "@/lib/supabase/use-supabase";

type Peer={id:string;username:string;avatar_url:string|null;verified:boolean};
type Message={id:string;sender_id:string;recipient_id:string;recipient_hidden:boolean;body:string;read:boolean;created_at:string};
type Conversation={peer:Peer;latest:Message;unread:number};
const ago=(value:string)=>{const d=Math.max(0,Date.now()-new Date(value).getTime());const m=Math.floor(d/60000);return m<1?"just now":m<60?m+"m ago":m<1440?Math.floor(m/60)+"h ago":new Date(value).toLocaleDateString();};
const EMOJIS=["😀","😂","😍","🥰","😎","😭","😅","🔥","❤️","💚","🍵","👀","🙌","👏","🙏","🎉"];

export default function MessagesClient(){
  const supabase=useSupabase();
  const params=useSearchParams();
  const requested=params.get("u");
  const [me,setMe]=useState("");
  const [peer,setPeer]=useState<Peer|null>(null);
  const [conversations,setConversations]=useState<Conversation[]>([]);
  const [messages,setMessages]=useState<Message[]>([]);
  const [draft,setDraft]=useState("");
  const [loading,setLoading]=useState(true);
  const [sending,setSending]=useState(false);
  const [blocked,setBlocked]=useState(false);
  const [emojiOpen,setEmojiOpen]=useState(false);
  const [notice,setNotice]=useState("");
  const [showInbox,setShowInbox]=useState(!requested);
  const bottom=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement>(null);

  const loadInbox=useCallback(async(uid:string)=>{
    const {data,error}=await supabase.from("messages").select("id,sender_id,recipient_id,recipient_hidden,body,read,created_at").or("sender_id.eq."+uid+",recipient_id.eq."+uid).order("created_at",{ascending:false}).limit(300);
    if(error){setNotice("Couldn't load your inbox. Please refresh.");return;}
    const grouped=new Map<string,{latest:Message;unread:number}>();
    for(const row of (data||[]) as Message[]){
      if(row.recipient_id===uid&&row.recipient_hidden)continue;
      const other=row.sender_id===uid?row.recipient_id:row.sender_id;
      const item=grouped.get(other)||{latest:row,unread:0};
      if(row.sender_id!==uid&&!row.read)item.unread++;
      grouped.set(other,item);
    }
    const ids=[...grouped.keys()];
    if(!ids.length){setConversations([]);return;}
    const {data:profiles}=await supabase.from("profiles").select("id,username,avatar_url,verified").in("id",ids);
    const map = new Map<string, Peer>(((profiles ?? []) as Peer[]).map((p) => [p.id, p] as const));
    const next: Conversation[] = [...grouped].flatMap(([id, item]) => {
      const p = map.get(id);
      return p ? [{ peer: p, latest: item.latest, unread: item.unread }] : [];
    });
    setConversations(next);
  },[supabase]);

  const loadThread=useCallback(async(uid:string,pid:string,initial=false)=>{
    const {data,error}=await supabase.from("messages").select("id,sender_id,recipient_id,recipient_hidden,body,read,created_at").or("and(sender_id.eq."+uid+",recipient_id.eq."+pid+"),and(sender_id.eq."+pid+",recipient_id.eq."+uid+")").order("created_at",{ascending:true}).limit(200);
    if(error){if(initial)setNotice("Couldn't load this conversation.");return;}
    const visible=((data||[]) as Message[]).filter(m=>!(m.recipient_id===uid&&m.recipient_hidden));
    setMessages(visible);
    const unread=visible.filter(m=>m.sender_id===pid&&!m.read);
    if(unread.length)await supabase.from("messages").update({read:true}).eq("sender_id",pid).eq("recipient_id",uid).eq("read",false);
  },[supabase]);

  useEffect(()=>{let alive=true;(async()=>{
    const {data:{user}}=await supabase.auth.getUser();
    if(!alive)return;
    if(!user){window.location.replace("/login?next=%2Fmessages");return;}
    setMe(user.id);
    if(requested){
      const {data:p}=await supabase.from("profiles").select("id,username,avatar_url,verified").eq("username",requested.toLowerCase()).maybeSingle();
      if(!alive)return;
      if(!p||p.id===user.id){setNotice("That conversation isn't available.");setLoading(false);return;}
      const next=p as Peer;setPeer(next);setShowInbox(false);
      const [mine,theirs]=await Promise.all([
        supabase.from("blocks").select("blocked_id").eq("blocker_id",user.id).eq("blocked_id",next.id).maybeSingle(),
        supabase.from("blocks").select("blocked_id").eq("blocker_id",next.id).eq("blocked_id",user.id).maybeSingle()
      ]);
      setBlocked(!!mine.data||!!theirs.data);
      await loadThread(user.id,next.id,true);
    }else await loadInbox(user.id);
    if(alive)setLoading(false);
  })().catch(()=>{if(alive){setNotice("Couldn't open messages. Try refreshing.");setLoading(false);}});
  return()=>{alive=false};},[requested,supabase,loadInbox,loadThread]);

  useEffect(()=>{
    if(!me||!peer||showInbox)return;
    const timer=window.setInterval(()=>{void loadThread(me,peer.id);},6000);
    return()=>window.clearInterval(timer);
  },[me,peer,showInbox,loadThread]);

  useEffect(()=>{bottom.current?.scrollIntoView({behavior:"smooth"});},[messages.length]);

  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const body=draft.trim();if(!body||!peer||sending||blocked)return;
    setSending(true);setNotice("");
    const {data,error}=await supabase.from("messages").insert({recipient_id:peer.id,body}).select("id,sender_id,recipient_id,recipient_hidden,body,read,created_at").single();
    setSending(false);
    if(error){setNotice(/slow down/i.test(error.message)?"Slow down a little, then try again.":"Couldn't send that message. Check whether this person can receive messages.");return;}
    setDraft("");setMessages(rows=>[...rows,data as Message]);
    void loadInbox(me);
  }

  async function blockPeer(){
    if(!peer)return;
    if(!blocked&&!window.confirm("Block this person? They won&apos;t be able to message you."))return;
    const result=blocked
      ?await supabase.from("blocks").delete().match({blocker_id:me,blocked_id:peer.id})
      :await supabase.from("blocks").insert({blocked_id:peer.id});
    if(result.error){setNotice("Couldn't update the block setting.");return;}
    setBlocked(!blocked);setNotice(blocked?"You unblocked this person.":"This person is blocked.");
  }

  async function deleteMessage(message:Message){
    const own=message.sender_id===me;
    if(!window.confirm(own?"Delete this message for both of you?":"Hide this message from your chat? The sender keeps their copy."))return;
    const result=own
      ?await supabase.from("messages").delete().eq("id",message.id)
      :await supabase.from("messages").update({recipient_hidden:true,read:true}).eq("id",message.id);
    if(result.error){setNotice("Couldn't delete that message.");return;}
    setMessages(rows=>rows.filter(row=>row.id!==message.id));
  }

  if(loading)return <main className="g-messages-shell"><div className="g-message-loading">Opening your conversations…</div></main>;
  return <main className="g-messages-shell">
    <header className="g-messages-header"><div><Link href="/feed">← GUHSIP</Link><p className="g-eyebrow">PRIVATE CONVERSATIONS</p><h1>Your <span>messages.</span></h1><p>Keep the conversation going, one message at a time.</p></div><Link className="g-message-back" href="/feed">Back to feed</Link></header>
    <section className="g-messages-panel">
      <aside className={"g-inbox "+(!showInbox?"g-inbox-hidden":"")}><div className="g-inbox-title"><h2>Inbox</h2><span>{conversations.length} chats</span></div>
        {conversations.length?conversations.map(c=><Link key={c.peer.id} href={"/messages?u="+encodeURIComponent(c.peer.username)} className="g-conversation"><div className="g-message-avatar">{c.peer.avatar_url?<img src={c.peer.avatar_url} alt=""/>:c.peer.username.slice(0,1).toUpperCase()}</div><div className="g-conversation-copy"><b>@{c.peer.username} {c.peer.verified&&<span className="g-verified">✓</span>}</b><small>{c.latest.sender_id===me?"You: ":""}{c.latest.body}</small></div><time>{ago(c.latest.created_at)}</time>{!!c.unread&&<i>{c.unread}</i>}</Link>):<div className="g-inbox-empty"><span>✉</span><b>Your inbox is quiet.</b><p>Visit someone&apos;s profile and tap Message to start a conversation.</p></div>}
      </aside>
      <section className={"g-thread "+(showInbox?"g-thread-empty":"")}>
        {!peer?<div className="g-thread-welcome"><span>✉</span><h2>Pick a conversation.</h2><p>Your messages will appear here. Open a profile to start a new chat.</p></div>:<>
          <header className="g-thread-header"><button className="g-mobile-back" onClick={()=>setShowInbox(true)}>← Inbox</button><div className="g-message-avatar">{peer.avatar_url?<img src={peer.avatar_url} alt=""/>:peer.username.slice(0,1).toUpperCase()}</div><div><b>@{peer.username} {peer.verified&&<span className="g-verified">✓</span>}</b><small>GUHSIP member</small></div><div className="g-thread-actions"><button onClick={()=>void blockPeer()}>{blocked?"Unblock":"Block"}</button><Link href={"/report?u="+encodeURIComponent(peer.username)+"&dm=1"}>Report</Link></div></header>
          <div className="g-message-list">{messages.length?messages.map(m=><article key={m.id} className={"g-bubble "+(m.sender_id===me?"mine":"")}>{m.body}<footer><time>{ago(m.created_at)}</time><button onClick={()=>void deleteMessage(m)}>Delete</button></footer></article>):<div className="g-thread-welcome"><span>👋</span><h2>Say hello.</h2><p>This is the start of your conversation with @{peer.username}.</p></div>}<div ref={bottom}/></div>
          {blocked?<div className="g-block-notice">Messaging is paused while this account is blocked.</div>:<form className="g-message-compose" onSubmit={send}><div className="g-message-emoji"><button type="button" onClick={()=>setEmojiOpen(v=>!v)}>☺</button>{emojiOpen&&<div>{EMOJIS.map(e=><button key={e} type="button" onClick={()=>{setDraft(v=>v+e);setEmojiOpen(false);input.current?.focus();}}>{e}</button>)}</div>}</div><input ref={input} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={1000} placeholder="Write a message…" required/><button disabled={sending||!draft.trim()}>{sending?"Sending…":"Send"}</button></form>}
        </>}
      </section>
    </section>
    {notice&&<p className="g-message-notice" role="status">{notice}</p>}
  </main>;
}
