"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useSupabase } from "@/lib/supabase/use-supabase";

type Profile = { username: string; avatar_url: string | null; verified: boolean };
type CommentRow = { id: string; author_id: string; body: string; created_at?: string; profiles?: { username: string } | null };
type Post = {
  id: string; author_id: string; body: string | null; image_url: string | null;
  community_id: string; post_type: string; rating: number | null; created_at: string;
  view_count: number; profiles: Profile | null; surprises: { user_id: string }[];
  comments: { count: number }[];
};
type Upsip = { id: string; title: string | null; body: string; created_at: string };
const COMMUNITIES = [
  ["miva", "MIVA", "🎓", "Campus life"], ["reviews", "Reviews", "⭐", "Honest opinions"],
  ["campus", "Campus", "🏫", "What's happening"], ["music", "Music", "🎧", "Fresh sounds"],
  ["sports", "Sports", "⚽", "Match day"], ["gaming", "Gaming", "🎮", "Play & talk"],
  ["tech", "Tech", "💻", "Build & explore"], ["entertainment", "Entertainment", "🎬", "Culture & fun"],
  ["relationships", "Relationships", "💬", "Real talk"],
] as const;
const TYPES = [["gist", "Gist"], ["review", "Review"], ["fun", "Fun"], ["question", "Question"]] as const;
const EMOJIS = "😀 😂 🤣 😍 🥰 😎 🤩 🥳 😅 😭 😱 😮 🙄 🤔 😏 🤯 🥺 😡 👍 👏 🙌 🙏 💪 🔥 💯 ✨ ❤️ 🖤 💚 🍵 ☕ 👀 🤫 🎉 🎓 📚 ⚽ 🎵".split(" ");
const SELECT = "id,body,image_url,created_at,author_id,community_id,post_type,rating,view_count,profiles!author_id(username,avatar_url,verified),surprises(user_id),comments(count)";
const communityName = (id: string) => COMMUNITIES.find((item) => item[0] === id)?.[1] ?? id;
const timeAgo = (value: string) => {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
async function compressImage(file: File) {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new Error("Choose a JPEG, PNG or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Images must be under 10 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not compress this image.")), "image/jpeg", 0.82));
  } finally { bitmap.close(); }
}

export default function FeedClient() {
  const supabase = useSupabase();
  const params = useSearchParams();
  const requestedPost = params.get("post");
  const [userId, setUserId] = useState("");
  const [username, setUsername] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [upsips, setUpsips] = useState<Upsip[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [community, setCommunity] = useState(() => params.get("c") ?? "");
  const [postType, setPostType] = useState(() => params.get("t") ?? "");
  const [tab, setTab] = useState<"for-you" | "following">(() => params.get("f") === "1" ? "following" : "for-you");
  const [composerType, setComposerType] = useState("gist");
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [selectedCommunity, setSelectedCommunity] = useState(() => params.get("c") || "miva");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState("");
  const [commentsOpen, setCommentsOpen] = useState<string | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [busyComment, setBusyComment] = useState(false);

  const loadSocialState = useCallback(async (uid: string) => {
    const [f, b, p] = await Promise.all([
      supabase.from("follows").select("following_id").eq("follower_id", uid),
      supabase.from("blocks").select("blocked_id").eq("blocker_id", uid),
      supabase.from("profiles").select("username").eq("id", uid).maybeSingle(),
    ]);
    setFollowing((f.data ?? []).map((row: { following_id: string }) => row.following_id));
    setBlocked((b.data ?? []).map((row: { blocked_id: string }) => row.blocked_id));
    setUsername(p.data?.username ?? "Guhsipper");
  }, [supabase]);

  const loadFeed = useCallback(async (followed: string[], hidden: string[]) => {
    setLoading(true); setMessage("");
    let query = supabase.from("posts").select(SELECT).eq("hidden", false).order("created_at", { ascending: false }).limit(50);
    if (tab === "following") query = followed.length ? query.in("author_id", followed) : query.eq("author_id", "00000000-0000-0000-0000-000000000000");
    if (community) query = query.eq("community_id", community);
    if (postType) query = query.eq("post_type", postType);
    const { data, error } = await query;
    if (error) setMessage(error.message);
    const safePosts = ((data ?? []) as unknown as Post[]).filter((post) => !hidden.includes(post.author_id));
    if (requestedPost && !safePosts.some((post) => post.id === requestedPost)) {
      const { data: sharedPost } = await supabase.from("posts").select(SELECT).eq("id", requestedPost).eq("hidden", false).maybeSingle();
      if (sharedPost && !hidden.includes((sharedPost as unknown as Post).author_id)) safePosts.unshift(sharedPost as unknown as Post);
    }
    setPosts(safePosts);
    if (requestedPost && safePosts.some((post) => post.id === requestedPost)) {
      window.requestAnimationFrame(() => document.getElementById("post-" + requestedPost)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
    setLoading(false);
    if (safePosts.length) {
      const ids = safePosts.map((post) => post.id);
      void supabase.rpc("record_views", { ids });
    }
  }, [community, postType, requestedPost, supabase, tab]);

  useEffect(() => {
    let alive = true;
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) { window.location.replace("/login?next=%2Ffeed"); return; }
      setUserId(user.id);
      await loadSocialState(user.id);
      const [u, f, b] = await Promise.all([
        supabase.from("upsips").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(2),
        supabase.from("follows").select("following_id").eq("follower_id", user.id),
        supabase.from("blocks").select("blocked_id").eq("blocker_id", user.id),
      ]);
      if (!alive) return;
      setUpsips((u.data ?? []) as Upsip[]);
      const followed = (f.data ?? []).map((r: { following_id: string }) => r.following_id);
      const hidden = (b.data ?? []).map((r: { blocked_id: string }) => r.blocked_id);
      setFollowing(followed); setBlocked(hidden);

    };
    void init();
    const { data: listener } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      if (!session) window.location.replace("/login?next=%2Ffeed");
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [supabase, loadSocialState]);

  useEffect(() => {
    if (!userId) return;
    // Fetching remote Supabase data is the external synchronization performed by this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadFeed(following, blocked);
  }, [userId, following, blocked, loadFeed]);

  const changeFilters = (nextCommunity: string, nextType: string, nextTab = tab) => {
    const params = new URLSearchParams();
    if (nextCommunity) params.set("c", nextCommunity);
    if (nextType) params.set("t", nextType);
    if (nextTab === "following") params.set("f", "1");
    const search = params.toString();
    window.history.replaceState({}, "", "/feed" + (search ? "?" + search : ""));
    setCommunity(nextCommunity); setSelectedCommunity(nextCommunity || "miva"); setPostType(nextType); setTab(nextTab);
  };

  const toggleFollow = async (authorId: string) => {
    if (authorId === userId) return;
    const isFollowing = following.includes(authorId);
    setFollowing((current) => isFollowing ? current.filter((id) => id !== authorId) : [...current, authorId]);
    const result = isFollowing
      ? await supabase.from("follows").delete().match({ follower_id: userId, following_id: authorId })
      : await supabase.from("follows").insert({ following_id: authorId });
    if (result.error) {
      setFollowing((current) => isFollowing ? [...current, authorId] : current.filter((id) => id !== authorId));
      setMessage(result.error.message);
    }
  };

  const toggleBlock = async (authorId: string) => {
    const active = blocked.includes(authorId);
    if (!active && !window.confirm("Block this member? Their posts and comments will be hidden from your feed.")) return;
    const next = active ? blocked.filter((id) => id !== authorId) : [...blocked, authorId];
    setBlocked(next);
    const result = active
      ? await supabase.from("blocks").delete().match({ blocker_id: userId, blocked_id: authorId })
      : await supabase.from("blocks").insert({ blocked_id: authorId });
    if (result.error) {
      setBlocked(blocked);
      setMessage("Couldn't update the block setting.");
      return;
    }
    void loadFeed(following, next);
  };

  const toggleTea = async (post: Post) => {
    const active = post.surprises.some((row) => row.user_id === userId);
    setPosts((current) => current.map((item) => item.id === post.id ? { ...item, surprises: active ? item.surprises.filter((r) => r.user_id !== userId) : [...item.surprises, { user_id: userId }] } : item));
    const result = active
      ? await supabase.from("surprises").delete().match({ post_id: post.id, user_id: userId })
      : await supabase.from("surprises").insert({ post_id: post.id });
    if (result.error) { setMessage(result.error.message); void loadFeed(following, blocked); }
  };

  const openComments = async (postId: string) => {
    if (commentsOpen === postId) { setCommentsOpen(null); return; }
    setCommentsOpen(postId); setComments([]);
    const { data, error } = await supabase.from("comments").select("id,author_id,body,created_at,profiles!author_id(username)").eq("post_id", postId).order("created_at");
    if (error) setMessage(error.message);
    setComments(((data ?? []) as unknown as CommentRow[]).filter((comment) => !blocked.includes(comment.author_id)));
  };

  const submitComment = async (event: FormEvent, postId: string) => {
    event.preventDefault();
    const value = commentDraft.trim();
    if (!value || busyComment) return;
    setBusyComment(true);
    const { error } = await supabase.from("comments").insert({ post_id: postId, body: value });
    setBusyComment(false);
    if (error) { setMessage(error.message); return; }
    setCommentDraft("");
    const { data } = await supabase.from("comments").select("id,author_id,body,created_at,profiles!author_id(username)").eq("post_id", postId).order("created_at");
    setComments(((data ?? []) as unknown as CommentRow[]).filter((comment) => !blocked.includes(comment.author_id)));
    setPosts((current) => current.map((post) => post.id === postId ? { ...post, comments: [{ count: (post.comments[0]?.count ?? 0) + 1 }] } : post));
  };

  const submitPost = async (event: FormEvent) => {
    event.preventDefault();
    if ((!body.trim() && !photo) || posting) return;
    setPosting(true); setMessage("");
    try {
      let imageUrl: string | null = null;
      if (photo) {
        const image = await compressImage(photo);
        const path = userId + "/" + Date.now() + ".jpg";
        const { error: uploadError } = await supabase.storage.from("post-images").upload(path, image, { contentType: "image/jpeg" });
        if (uploadError) throw uploadError;
        imageUrl = supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from("posts").insert({
        body: body.trim() || null, image_url: imageUrl, community_id: selectedCommunity,
        post_type: composerType, rating: composerType === "review" && rating ? rating : null,
      });
      if (error) throw error;
      setBody(""); setPhoto(null); setPhotoPreview(""); setRating(0); setComposerType("gist");
      await loadFeed(following, blocked);
      setMessage("Your sip is live.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Couldn't publish your sip. Try again.");
    } finally { setPosting(false); }
  };

  const deletePost = async (postId: string) => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) { setMessage(error.message); return; }
    setPosts((current) => current.filter((post) => post.id !== postId));
  };

  const visiblePosts = useMemo(() => posts, [posts]);

  return (
    <main className="g-feed-shell">
      <header className="g-feed-header">
        <div><Link className="g-feed-brand" href="/">GUHSI<span>P</span></Link><p className="g-eyebrow">THE CONVERSATION IS LIVE</p><h1>Your corner of <span>GUHSIP.</span></h1><p>Catch up, drop a thought, and see what your people are saying.</p></div>
        <div className="g-live"><i /> COMMUNITY LIVE <span className="g-live-count">NEW YEAR EDITION</span></div>
      </header>
      <nav className="g-app-nav" aria-label="Main navigation">
        <a className="active" href="/feed">⌂ <span>Home</span></a><a href="/search">⌕ <span>Search</span></a><a href="/notifications">♧ <span>Alerts</span></a><a href="/messages">✉ <span>Messages</span></a><a href="/profile">◉ <span>Profile</span></a><a href="/settings">⚙ <span>Settings</span></a>
      </nav>
      <div className="g-feed-grid">
        <section className="g-feed-main">
          {upsips.map((up) => <article className="g-upsip" key={up.id}><span>✦ GUHSIP UPDATE</span>{up.title && <h2>{up.title}</h2>}<p>{up.body}</p><small>{timeAgo(up.created_at)}</small></article>)}
          <div className="g-feed-tabs">
            <button className={tab === "for-you" ? "active" : ""} onClick={() => changeFilters(community, postType, "for-you")}>For you</button>
            <button className={tab === "following" ? "active" : ""} onClick={() => changeFilters(community, postType, "following")}>Following</button>
            <select aria-label="Filter community" value={community} onChange={(e) => changeFilters(e.target.value, postType)}><option value="">All communities</option>{COMMUNITIES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
            <select aria-label="Filter post type" value={postType} onChange={(e) => changeFilters(community, e.target.value)}><option value="">All types</option>{TYPES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          </div>
          <form className="g-composer" onSubmit={submitPost}>
            <div className="g-composer-title"><span className="g-spark">✳</span><div><strong>What&apos;s the sip, {username}?</strong><small>Your next conversation starts here. Keep it real.</small></div></div>
            <div className="g-type-row">{TYPES.map(([id, name]) => <button type="button" key={id} className={composerType === id ? "chosen" : ""} onClick={() => setComposerType(id)}>{name}</button>)}</div>
            {composerType === "review" && <div className="g-rating" aria-label="Choose a rating">{[1,2,3,4,5].map((n) => <button type="button" aria-label={n + " stars"} className={rating >= n ? "on" : ""} key={n} onClick={() => setRating(rating === n ? 0 : n)}>★</button>)}</div>}
            <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} placeholder="Drop the sip..." aria-label="Write your post" />
            {photoPreview && <div className="g-photo-preview"><img src={photoPreview} alt="Selected upload preview" /><span>{photo?.name}</span><button type="button" onClick={() => { setPhoto(null); setPhotoPreview(""); }}>Remove photo</button></div>}
            <div className="g-compose-bottom">
              <select aria-label="Choose community" value={selectedCommunity} onChange={(e) => setSelectedCommunity(e.target.value)}>{COMMUNITIES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
              <div className="g-compose-actions">
                <div className="g-emoji-wrap"><button type="button" className="g-emoji-button" onClick={() => setEmojiOpen(!emojiOpen)}>😊 Emoji</button>{emojiOpen && <div className="g-emoji-panel">{EMOJIS.map((emoji) => <button type="button" key={emoji} onClick={() => setBody((value) => value + emoji)}>{emoji}</button>)}</div>}</div>
                <label className="g-upload">＋ Add photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const file = e.target.files?.[0] ?? null; setPhoto(file); setPhotoPreview(file ? URL.createObjectURL(file) : ""); }} /></label>
                <button className="g-publish" disabled={posting || (!body.trim() && !photo)}>{posting ? "Posting…" : "Post sip ↗"}</button>
              </div>
            </div>
            <p className="g-compose-status" aria-live="polite">{message}</p>
          </form>
          <div className="g-post-list" aria-live="polite">
            {loading ? <div className="g-empty"><span>✦</span><h2>Loading the conversation…</h2><p>Fetching the latest sips from your circles.</p></div>
              : visiblePosts.length ? visiblePosts.map((post) => {
                const author = post.profiles?.username ?? "Guhsipper";
                const reacted = post.surprises.some((row) => row.user_id === userId);
                const count = post.surprises.length;
                return <article id={"post-" + post.id} className={"g-post" + (post.id === requestedPost ? " g-post-highlight" : "")} key={post.id}>
                  <div className="g-post-author"><div className="g-avatar">{post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} alt="" /> : author.slice(0,1).toUpperCase()}</div><div className="g-author-meta"><a href={"/profile?u=" + encodeURIComponent(author)}>@{author} {post.profiles?.verified && <span className="g-verified">✓</span>}</a><small>in {communityName(post.community_id)} · {timeAgo(post.created_at)}</small></div>{post.author_id !== userId && <><button className="g-follow" onClick={() => void toggleFollow(post.author_id)}>{following.includes(post.author_id) ? "Following" : "+ Follow"}</button><button className="g-follow" onClick={() => void toggleBlock(post.author_id)}>{blocked.includes(post.author_id) ? "Unblock" : "Block"}</button></>}</div>
                  {post.post_type !== "gist" && <span className="g-post-kind">{TYPES.find(([id]) => id === post.post_type)?.[1] ?? post.post_type}{post.rating ? " · " + "★".repeat(post.rating) + "☆".repeat(5-post.rating) : ""}</span>}
                  {post.body && <p className="g-post-body">{post.body}</p>}
                  {post.image_url && <img className="g-post-image" src={post.image_url} alt="Post attachment" loading="lazy" />}
                  <div className="g-post-actions"><button className={reacted ? "reacted" : ""} onClick={() => void toggleTea(post)}>🍵 {count} {count === 1 ? "tea" : "teas"}</button><button onClick={() => void openComments(post.id)}>💬 {post.comments?.[0]?.count ?? 0} comments</button><button onClick={async () => { const url = window.location.origin + "/s/" + post.id; try { await navigator.clipboard.writeText(url); setMessage("Post link copied."); } catch { window.prompt("Copy this link", url); } }}>↗ Share</button><a href={"/report?p=" + post.id}>Report</a>{post.author_id === userId && <button onClick={() => void deletePost(post.id)}>Delete</button>}<span>{post.view_count ?? 0} views</span></div>
                  {commentsOpen === post.id && <div className="g-comments"><div className="g-comment-list">{comments.map((comment) => <p key={comment.id}><b>@{comment.profiles?.username ?? "Guhsipper"}</b> {comment.body} {comment.author_id === userId ? <button onClick={async () => { const { error } = await supabase.from("comments").delete().eq("id", comment.id); if (!error) { setComments((rows) => rows.filter((row) => row.id !== comment.id)); setPosts((rows) => rows.map((row) => row.id === post.id ? {...row, comments:[{count:Math.max(0,(row.comments[0]?.count ?? 1)-1)}]} : row)); } }}>Delete</button> : <a href={"/report?c=" + comment.id}>Report</a>}</p>)}</div><form onSubmit={(e) => void submitComment(e, post.id)}><input maxLength={500} value={commentDraft} onChange={(e) => setCommentDraft(e.target.value)} placeholder="Add to the conversation…" required /><button disabled={busyComment}>{busyComment ? "Sending…" : "Send"}</button></form></div>}
                </article>;
              }) : <div className="g-empty"><span>🍵</span><h2>{tab === "following" ? "Your circle is quiet." : "The conversation starts with you."}</h2><p>{tab === "following" ? "Follow a few Guhsippers and their sips will show up here." : "No sips match these filters yet. Be the first to post something."}</p></div>}
          </div>
        </section>
        <aside className="g-feed-rail">
          <section className="g-rail-card"><p className="g-eyebrow">FIND YOUR CIRCLE</p><h2>Communities</h2><p>Jump into a topic and meet people on your wavelength.</p><div className="g-community-list">{COMMUNITIES.map(([id, name, icon, desc]) => <button className={community === id ? "selected" : ""} key={id} onClick={() => changeFilters(id, postType)}><span>{icon}</span><b>{name}</b><small>{desc}</small><span className="g-chevron">↗</span></button>)}</div></section>
          <section className="g-rail-card g-guidelines"><span className="g-guideline-icon">✦</span><h3>Keep the space good.</h3><p>Be curious, respect boundaries, and report content that crosses the line.</p><a href="/rules">Read community guidelines ↗</a></section>
          <section className="g-rail-card g-quick-links"><h3>Your account</h3><a href="/profile">View your profile</a><a href="/settings">Privacy & settings</a><a href="/login" onClick={async (event) => { event.preventDefault(); await supabase.auth.signOut(); window.location.href = "/login"; }}>Log out</a></section>
        </aside>
      </div>
    </main>
  );
}
