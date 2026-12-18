"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Profile = { id: string; username: string; avatar_url: string | null; verified: boolean };
type Message = { id: string; sender_id: string; recipient_id: string; recipient_hidden: boolean; body: string; read: boolean; created_at: string };
type Conversation = { peer: Profile; latest: Message; unread: number };

const supabase = getSupabaseBrowserClient();
const ago = (value: string) => {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function MessagesClient() {
  const params = useSearchParams();
  const requestedUser = params.get("u")?.toLowerCase() ?? "";
  const [me, setMe] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [peer, setPeer] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const loadInbox = useCallback(async (uid: string) => {
    const { data, error } = await supabase.from("messages")
      .select("id,sender_id,recipient_id,recipient_hidden,body,read,created_at")
      .or(`sender_id.eq.${uid},recipient_id.eq.${uid}`)
      .order("created_at", { ascending: false }).limit(300);
    if (error) { setNotice(error.message); return; }
    const latest = new Map<string, { message: Message; unread: number }>();
    (data ?? []).filter((m: Message) => !(m.recipient_id === uid && m.recipient_hidden)).forEach((m: Message) => {
      const other = m.sender_id === uid ? m.recipient_id : m.sender_id;
      const current = latest.get(other);
      if (!current) latest.set(other, { message: m, unread: m.sender_id !== uid && !m.read ? 1 : 0 });
      else if (m.sender_id !== uid && !m.read) current.unread++;
    });
    const ids = [...latest.keys()];
    if (!ids.length) { setConversations([]); return; }
    const { data: profiles, error: profileError } = await supabase.from("profiles").select("id,username,avatar_url,verified").in("id", ids);
    if (profileError) { setNotice(profileError.message); return; }
    const byId = new Map<string, Profile>((profiles ?? []).map((p: Profile) => [p.id, p] as [string, Profile]));
    setConversations([...latest.entries()].flatMap(([id, item]) => {
      const profile = byId.get(id);
      return profile ? [{ peer: profile, latest: item.message, unread: item.unread }] : [];
    }));
  }, []);

  const loadThread = useCallback(async (uid: string, target: Profile) => {
    const { data, error } = await supabase.from("messages")
      .select("id,sender_id,recipient_id,recipient_hidden,body,read,created_at")
      .or(`and(sender_id.eq.${uid},recipient_id.eq.${target.id}),and(sender_id.eq.${target.id},recipient_id.eq.${uid})`)
      .order("created_at", { ascending: true }).limit(200);
    if (error) { setNotice(error.message); return; }
    const visible = (data ?? []).filter((m: Message) => !(m.recipient_id === uid && m.recipient_hidden));
    setMessages(visible);
    await supabase.from("messages").update({ read: true }).eq("sender_id", target.id).eq("recipient_id", uid).eq("read", false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      if (!user) { window.location.replace("/login?next=%2Fmessages"); return; }
      setMe(user.id);
      await loadInbox(user.id);
      if (requestedUser) {
        const { data: profile } = await supabase.from("profiles").select("id,username,avatar_url,verified").eq("username", requestedUser).maybeSingle();
        if (active && profile && profile.id !== user.id) {
          setPeer(profile as Profile);
          const { data: block } = await supabase.from("blocks").select("blocked_id").eq("blocker_id", user.id).eq("blocked_id", profile.id).maybeSingle();
          if (active) setBlocked(!!block);
          await loadThread(user.id, profile as Profile);
        }
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [requestedUser, loadInbox, loadThread]);

  useEffect(() => {
    if (!me || !peer) return;
    const timer = window.setInterval(() => {
      void loadThread(me, peer);
      void loadInbox(me);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [me, peer, loadInbox, loadThread]);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !peer || blocked || busy) return;
    setBusy(true); setNotice("");
    const { error } = await supabase.from("messages").insert({ recipient_id: peer.id, body });
    if (error) setNotice(/slow down/i.test(error.message) ? "Slow down a little, then try again." : "Couldn't send that message. You may not be able to message this person.");
    else { setDraft(""); await loadThread(me, peer); await loadInbox(me); }
    setBusy(false);
  }

  async function toggleBlock() {
    if (!peer) return;
    if (!blocked && !window.confirm("Block this person? They won't be able to message you.")) return;
    const result = blocked
      ? await supabase.from("blocks").delete().match({ blocker_id: me, blocked_id: peer.id })
      : await supabase.from("blocks").insert({ blocked_id: peer.id });
    if (result.error) setNotice("Couldn't update your block settings.");
    else setBlocked(!blocked);
  }

  async function removeMessage(message: Message) {
    const mine = message.sender_id === me;
    if (!window.confirm(mine ? "Delete this message for both of you?" : "Hide this message from your chat?")) return;
    const result = mine
      ? await supabase.from("messages").delete().eq("id", message.id)
      : await supabase.from("messages").update({ recipient_hidden: true, read: true }).eq("id", message.id);
    if (result.error) setNotice("Couldn't delete that message.");
    else if (peer) await loadThread(me, peer);
  }

  if (loading) return <main className="g-messages"><p>Loading conversations…</p></main>;

  return <main className="g-messages">
    <header className="g-message-head"><Link className="g-brand" href="/feed">GUHSI<span>P</span></Link><nav><Link href="/feed">Feed</Link><Link href="/profile">Profile</Link><Link href="/messages" aria-current="page">Messages</Link></nav></header>
    <section className="g-message-layout">
      <aside className={peer ? "g-inbox g-inbox-hidden" : "g-inbox"}>
        <div className="g-inbox-title"><div><p className="g-eyebrow">YOUR PEOPLE</p><h1>Messages</h1></div><span>{conversations.length} chats</span></div>
        {conversations.length ? conversations.map((item) => <Link key={item.peer.id} className={peer?.id === item.peer.id ? "g-chat-row selected" : "g-chat-row"} href={"/messages?u=" + encodeURIComponent(item.peer.username)}>
          <span className="g-avatar">{item.peer.avatar_url ? <img src={item.peer.avatar_url} alt="" /> : item.peer.username.slice(0,1).toUpperCase()}</span>
          <span className="g-chat-copy"><b>@{item.peer.username} {item.peer.verified ? "✓" : ""}</b><small>{item.latest.sender_id === me ? "You: " : ""}{item.latest.body}</small></span>
          <span className="g-chat-meta"><small>{ago(item.latest.created_at)}</small>{item.unread > 0 && <i>{item.unread}</i>}</span>
        </Link>) : <p className="g-empty">No conversations yet. Visit someone's profile and tap Message to start a chat.</p>}
      </aside>
      <section className={peer ? "g-thread" : "g-thread g-thread-empty"}>
        {peer ? <>
          <header className="g-thread-head"><Link className="g-back" href="/messages">←</Link><span className="g-avatar">{peer.avatar_url ? <img src={peer.avatar_url} alt="" /> : peer.username.slice(0,1).toUpperCase()}</span><div><b>@{peer.username} {peer.verified ? "✓" : ""}</b><small>GUHSIP member</small></div><button className="g-quiet" onClick={() => void toggleBlock()}>{blocked ? "Unblock" : "Block"}</button><Link className="g-quiet" href={"/report?u=" + encodeURIComponent(peer.username) + "&dm=1"}>Report</Link></header>
          <div className="g-message-list">{messages.map((m) => <article key={m.id} className={m.sender_id === me ? "g-bubble mine" : "g-bubble"}><p>{m.body}</p><footer>{ago(m.created_at)} <button onClick={() => void removeMessage(m)}>Delete</button>{m.sender_id === me && m.read ? " · Seen" : ""}</footer></article>)}</div>
          {blocked ? <p className="g-blocked">You blocked this person. Unblock them to send messages.</p> : <form className="g-message-compose" onSubmit={send}><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder="Message…" autoComplete="off" /><button disabled={busy || !draft.trim()}>{busy ? "Sending…" : "Send"}</button></form>}
        </> : <div className="g-thread-welcome"><span>✳</span><h2>Your conversations live here.</h2><p>Pick a chat to catch up, or visit a profile to start something new.</p></div>}
        {notice && <p className="g-message-notice" role="status">{notice}</p>}
      </section>
    </section>
  </main>;
}
