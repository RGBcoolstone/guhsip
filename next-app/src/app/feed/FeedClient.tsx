"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Profile = { username: string; avatar_url: string | null; verified: boolean };
type Comment = { id: string; body: string; author_id: string; profiles: { username: string } | null };
type Post = {
  id: string; body: string | null; image_url: string | null; created_at: string;
  author_id: string; community_id: string; post_type: string; rating: number | null;
  view_count: number; profiles: Profile | null;
  surprises: { user_id: string }[]; comments: { count: number }[];
};
const communities = [
  ["miva", "MIVA", "🎓", "Campus life"], ["gaming", "Gaming", "🎮", "Play & talk"],
  ["music", "Music", "🎧", "Fresh sounds"], ["tech", "Tech", "💻", "Build & explore"],
  ["sports", "Sports", "⚽", "Match day"], ["relationships", "Relationships", "💬", "Real talk"],
  ["campus", "Campus", "🏫", "Everything campus"], ["entertainment", "Entertainment", "🎬", "Pop culture"],
  ["reviews", "Reviews", "⭐", "Your honest takes"],
] as const;
const types = [["gist", "Gist"], ["review", "Review"], ["fun", "Fun"], ["question", "Question"]] as const;
const emojis = ["😀","😂","🤣","😍","🥰","😎","🤩","🥳","😭","🤔","😏","🔥","💯","✨","❤️","🖤","💚","🍵","👀","🎉","🎓","⚽","🎵"];
const supabase = getSupabaseBrowserClient();
const timeAgo = (value: string) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return mins + "m ago";
  if (mins < 1440) return Math.floor(mins / 60) + "h ago";
  return Math.floor(mins / 1440) + "d ago";
};
const initials = (name?: string) => (name || "?").slice(0, 1).toUpperCase();

export default function FeedClient() {
  const [userId, setUserId] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [community, setCommunity] = useState("");
  const [postType, setPostType] = useState("");
  const [tab, setTab] = useState<"for-you" | "following">("for-you");
  const [kind, setKind] = useState("gist");
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [commentText, setCommentText] = useState("");

  const load = useCallback(async (uid = userId, comm = community, type = postType, feedTab = tab) => {
    if (!uid) return;
    let query = supabase.from("posts").select("id,body,image_url,created_at,author_id,community_id,post_type,rating,view_count,profiles!author_id(username,avatar_url,verified),surprises(user_id),comments(count)").order("created_at", { ascending: false }).limit(50);
    if (comm) query = query.eq("community_id", comm);
    if (type) query = query.eq("post_type", type);
    if (feedTab === "following") {
      const f = await supabase.from("follows").select("following_id").eq("follower_id", uid);
      const ids = (f.data || []).map((x: {following_id:string}) => x.following_id);
      setFollowing(ids);
      if (!ids.length) { setPosts([]); return; }
      query = query.in("author_id", ids);
    }
    const { data, error } = await query;
    if (error) { setNotice("Couldn't load the conversation. Please refresh and try again."); return; }
    const blocked = await supabase.from("blocks").select("blocked_id").eq("blocker_id", uid);
    const hidden = new Set((blocked.data || []).map((x: {blocked_id:string}) => x.blocked_id));
    setPosts(((data || []) as unknown as Post[]).filter(p => !hidden.has(p.author_id)));
    setNotice("");
  }, [userId, community, postType, tab]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!alive) return;
      if (data.user) setUserId(data.user.id);
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => { if (userId) void load(userId, community, postType, tab); }, [userId, community, postType, tab, load]);

  const selectedCommunity = useMemo(() => communities.find(c => c[0] === community)?.[1] || "All communities", [community]);

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() && !photo) return;
    setBusy(true); setNotice("");
    let imageUrl: string | null = null;
    try {
      if (photo) {
        if (!/^image\/(jpeg|png|webp)$/i.test(photo.type) || photo.size > 10 * 1024 * 1024) throw new Error("Choose a JPEG, PNG or WebP image under 10 MB.");
        const path = userId + "/" + Date.now() + ".jpg";
        const upload = await supabase.storage.from("post-images").upload(path, photo, { contentType: photo.type, upsert: false });
        if (upload.error) throw upload.error;
        imageUrl = supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from("posts").insert({
        body: body.trim() || null, image_url: imageUrl, community_id: community || "miva",
        post_type: kind, rating: kind === "review" ? rating || null : null,
      });
      if (error) throw error;
      setBody(""); setPhoto(null); setPreview(""); setKind("gist"); setRating(0);
      await load(userId, community, postType, tab);
      setNotice("Your sip is live.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Couldn't publish your sip. Try again.");
    } finally { setBusy(false); }
  }

  async function react(post: Post) {
    const mine = post.surprises.some(s => s.user_id === userId);
    setPosts(current => current.map(p => p.id === post.id ? { ...p, surprises: mine ? p.surprises.filter(s => s.user_id !== userId) : [...p.surprises, {user_id:userId}] } : p));
    const result = mine
      ? await supabase.from("surprises").delete().match({ post_id: post.id, user_id: userId })
      : await supabase.from("surprises").insert({ post_id: post.id });
    if (result.error) await load();
  }

  async function toggleFollow(authorId: string) {
    const isFollowing = following.includes(authorId);
    const next = isFollowing ? following.filter(id => id !== authorId) : [...following, authorId];
    setFollowing(next);
    const result = isFollowing
      ? await supabase.from("follows").delete().match({ follower_id: userId, following_id: authorId })
      : await supabase.from("follows").insert({ following_id: authorId });
    if (result.error) { setFollowing(following); setNotice("Couldn't update your follows."); }
  }

  async function showComments(postId: string) {
    if (openComments === postId) { setOpenComments(null); return; }
    setOpenComments(postId);
    const { data, error } = await supabase.from("comments").select("id,body,author_id,profiles!author_id(username)").eq("post_id", postId).order("created_at");
    if (!error) setComments(current => ({ ...current, [postId]: (data || []) as Comment[] }));
  }
  async function sendComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    if (!commentText.trim()) return;
    const { error } = await supabase.from("comments").insert({ post_id: postId, body: commentText.trim() });
    if (error) { setNotice("Couldn't send that comment."); return; }
    setCommentText("");
    const { data } = await supabase.from("comments").select("id,body,author_id,profiles!author_id(username)").eq("post_id", postId).order("created_at");
    setComments(current => ({ ...current, [postId]: (data || []) as typeof current[string] }));
    setPosts(current => current.map(p => p.id === postId ? {...p, comments:[{count:(p.comments[0]?.count || 0)+1}]} : p));
  }
  async function share(post: Post) {
    const url = window.location.origin + "/s/" + post.id;
    try {
      if (navigator.share) await navigator.share({ title:"GUHSIP", text:post.body || "A sip on GUHSIP", url });
      else { await navigator.clipboard.writeText(url); setNotice("Link copied."); }
    } catch { /* Share sheet dismissed. */ }
  }
  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    setPhoto(file);
    setPreview(file ? URL.createObjectURL(file) : "");
  }

  return (
    <main className="g-feed-shell">
      <header className="g-feed-header">
        <div><p className="g-eyebrow">THE CONVERSATION IS LIVE</p><h1>Your corner of <span>GUHSIP.</span></h1><p>Catch up, drop a thought, and see what your people are saying.</p></div>
        <div className="g-live"><i /> COMMUNITY LIVE</div>
      </header>
      <div className="g-feed-grid">
        <section className="g-feed-main">
          <div className="g-feed-tabs">
            <button className={tab === "for-you" ? "active" : ""} onClick={() => setTab("for-you")}>For you</button>
            <button className={tab === "following" ? "active" : ""} onClick={() => setTab("following")}>Following</button>
            <select aria-label="Filter community" value={community} onChange={e => setCommunity(e.target.value)}>
              <option value="">All communities</option>{communities.map(c => <option key={c[0]} value={c[0]}>{c[1]}</option>)}
            </select>
            <select aria-label="Filter post type" value={postType} onChange={e => setPostType(e.target.value)}>
              <option value="">All types</option>{types.map(t => <option key={t[0]} value={t[0]}>{t[1]}</option>)}
            </select>
          </div>
          <form className="g-composer" onSubmit={submitPost}>
            <div className="g-composer-title"><span className="g-spark">✳</span><div><strong>What’s the sip?</strong><small>Your next conversation starts here.</small></div></div>
            <div className="g-type-row">{types.map(t => <button type="button" key={t[0]} className={kind === t[0] ? "chosen" : ""} onClick={() => setKind(t[0])}>{t[1]}</button>)}</div>
            {kind === "review" && <div className="g-rating" aria-label="Rating">{[1,2,3,4,5].map(n => <button type="button" key={n} onClick={() => setRating(n)} aria-label={n + " stars"} className={rating >= n ? "on" : ""}>★</button>)}</div>}
            <textarea value={body} onChange={e => setBody(e.target.value)} maxLength={1000} placeholder="What's on your mind? Drop the sip..." />
            {preview && <div className="g-photo-preview"><img src={preview} alt="Selected post preview" /><button type="button" onClick={() => {setPhoto(null);setPreview("");}}>Remove photo</button></div>}
            <div className="g-compose-bottom">
              <select aria-label="Choose community" value={community || "miva"} onChange={e => setCommunity(e.target.value)}>{communities.map(c => <option key={c[0]} value={c[0]}>{c[1]}</option>)}</select>
              <div className="g-compose-actions"><label className="g-upload">＋ Add photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} /></label><button className="g-publish" disabled={busy || (!body.trim() && !photo)}>{busy ? "Posting…" : "Post sip ↗"}</button></div>
            </div>
          </form>
          {notice && <p className="g-notice" role="status">{notice}</p>}
          <div className="g-post-list">
            {posts.length === 0 ? <div className="g-empty"><span>🍵</span><h2>{tab === "following" ? "Your circle is still growing." : "The first sip is yours."}</h2><p>{tab === "following" ? "Follow people whose energy you like and their posts will appear here." : "Start a conversation. Someone out there has something to say back."}</p></div> :
              posts.map(post => {
                const mine = post.surprises.some(s => s.user_id === userId);
                return <article className="g-post" key={post.id}>
                  <div className="g-post-author"><div className="g-avatar">{post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} alt="" /> : initials(post.profiles?.username)}</div><div className="g-author-meta"><Link href={"/profile?u=" + encodeURIComponent(post.profiles?.username || "")}>@{post.profiles?.username || "guhsipper"} {post.profiles?.verified && <span className="g-verified">✓</span>}</Link><small>{communities.find(c => c[0] === post.community_id)?.[1] || post.community_id} · {timeAgo(post.created_at)}</small></div>{post.author_id !== userId && <button className="g-follow" onClick={() => toggleFollow(post.author_id)}>{following.includes(post.author_id) ? "Following" : "+ Follow"}</button>}</div>
                  {post.post_type !== "gist" && <span className="g-post-kind">{types.find(t => t[0] === post.post_type)?.[1] || post.post_type}{post.rating ? " · " + "★".repeat(post.rating) : ""}</span>}
                  {post.body && <p className="g-post-body">{post.body}</p>}
                  {post.image_url && <img className="g-post-image" src={post.image_url} alt="Post attachment" loading="lazy" />}
                  <div className="g-post-actions"><button className={mine ? "reacted" : ""} onClick={() => react(post)}>🍵 {post.surprises.length} tea{post.surprises.length === 1 ? "" : "s"}</button><button onClick={() => void showComments(post.id)}>💬 {post.comments[0]?.count || 0} comments</button><button onClick={() => void share(post)}>↗ Share</button><span>{post.view_count || 0} views</span></div>
                  {openComments === post.id && <div className="g-comments">{(comments[post.id] || []).map(c => <p key={c.id}><b>@{c.profiles?.username || "member"}</b> {c.body}</p>)}<form onSubmit={e => void sendComment(e, post.id)}><input value={commentText} onChange={e => setCommentText(e.target.value)} maxLength={500} placeholder="Add to the conversation…" /><button disabled={!commentText.trim()}>Send</button></form></div>}
                </article>;
              })}
          </div>
        </section>
        <aside className="g-feed-rail">
          <section className="g-rail-card"><p className="g-eyebrow">FIND YOUR CIRCLE</p><h2>Communities</h2><p>Jump into a topic and meet people on your wavelength.</p><div className="g-community-list">{communities.slice(0,6).map(c => <button key={c[0]} onClick={() => setCommunity(c[0])} className={community === c[0] ? "selected" : ""}><span>{c[2]}</span><b>{c[1]}</b><small>{c[3]}</small><span className="g-chevron">↗</span></button>)}</div></section>
          <section className="g-rail-card g-guidelines"><span className="g-guideline-icon">✦</span><h3>Keep the space good.</h3><p>Be curious, respect boundaries, and report content that crosses the line.</p><Link href="/rules">Community guidelines ↗</Link></section>
          <section className="g-rail-card g-quick-links"><h3>Your GUHSIP</h3><Link href="/profile">View profile</Link><Link href="/settings">Settings</Link><Link href="/messages">Messages</Link></section>
        </aside>
      </div>
    </main>
  );
}
