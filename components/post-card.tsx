'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { timeAgo } from '@/lib/types';

type Profile = { username?: string; avatar_url?: string | null; verified?: boolean };
type Comment = { id: string; author_id: string; body: string; profiles?: Profile | null };
type Post = {
  id: string; body: string | null; image_url: string | null; created_at: string;
  author_id: string; community_id: string; post_type: string; rating: number | null;
  view_count?: number; profiles?: Profile | null;
  surprises: { user_id: string }[]; comments: { count: number }[];
};

export function PostCard({ post, userId, onRefresh }: { post: Post; userId: string; onRefresh: () => void }) {
  const sb = createClient();
  const cardRef = useRef<HTMLElement | null>(null);
  const viewed = useRef(false);
  const [liked, setLiked] = useState(post.surprises.some(x => x.user_id === userId));
  const [teas, setTeas] = useState(post.surprises.length);
  const [commentCount, setCommentCount] = useState(post.comments?.[0]?.count || 0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [following, setFollowing] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    sb.from('follows').select('following_id').eq('follower_id', userId).eq('following_id', post.author_id).maybeSingle()
      .then(({ data }) => setFollowing(!!data));
  }, [post.author_id, sb, userId]);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || viewed.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || viewed.current) return;
      viewed.current = true;
      observer.disconnect();
      sb.rpc('record_views', { ids: [post.id] }).then(({ error }) => {
        if (error) console.warn('Could not record post view:', error.message);
      });
    }, { threshold: 0.5 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [post.id, sb]);

  async function toggleLike() {
    if (busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setTeas(value => Math.max(0, value + (next ? 1 : -1)));
    const result = next
      ? await sb.from('surprises').insert({ post_id: post.id })
      : await sb.from('surprises').delete().match({ post_id: post.id, user_id: userId });
    if (result.error) {
      setLiked(!next);
      setTeas(value => Math.max(0, value + (next ? -1 : 1)));
      setNotice(result.error.message);
    }
    setBusy(false);
  }

  async function toggleFollow() {
    const next = !following;
    setFollowing(next);
    const result = next
      ? await sb.from('follows').insert({ following_id: post.author_id })
      : await sb.from('follows').delete().match({ follower_id: userId, following_id: post.author_id });
    if (result.error) {
      setFollowing(!next);
      setNotice(result.error.message);
    }
  }

  async function toggleComments() {
    if (!commentsOpen && comments.length === 0) {
      const result = await sb.from('comments')
        .select('id,author_id,body,profiles!author_id(username)')
        .eq('post_id', post.id).order('created_at');
      if (result.error) { setNotice(result.error.message); return; }
      setComments((result.data || []) as unknown as Comment[]);
    }
    setCommentsOpen(value => !value);
  }

  async function addComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = commentText.trim();
    if (!body) return;
    setBusy(true);
    const result = await sb.from('comments').insert({ post_id: post.id, body }).select('id,author_id,body,profiles!author_id(username)').single();
    if (result.error) setNotice(result.error.message);
    else {
      setComments(current => [...current, result.data as unknown as Comment]);
      setCommentCount(value => value + 1);
      setCommentText('');
      setCommentsOpen(true);
    }
    setBusy(false);
  }

  async function deleteComment(id: string) {
    if (!window.confirm('Delete your comment?')) return;
    const result = await sb.from('comments').delete().eq('id', id);
    if (result.error) setNotice(result.error.message);
    else {
      setComments(current => current.filter(comment => comment.id !== id));
      setCommentCount(value => Math.max(0, value - 1));
    }
  }

  async function blockAuthor() {
    if (!window.confirm('Block this person? Their posts and comments will be hidden from you.')) return;
    const result = await sb.from('blocks').insert({ blocked_id: post.author_id });
    if (result.error) setNotice(result.error.message);
    else onRefresh();
  }

  async function share() {
    const url = location.origin + '/s/' + post.id;
    try {
      if (navigator.share) await navigator.share({ title: 'GUHSIP', text: post.body || 'A sip on GUHSIP', url });
      else { await navigator.clipboard.writeText(url); setNotice('Link copied.'); }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNotice('Could not share this link.');
    }
  }

  const username = post.profiles?.username || 'student';
  return (
    <article className='post-card' ref={cardRef}>
      <div className='post-author'>
        <span className='avatar'>{post.profiles?.avatar_url ? <img src={post.profiles.avatar_url} alt=''/> : username[0]?.toUpperCase()}</span>
        <div><b><Link href={'/profile?u=' + encodeURIComponent(username)}>@{username}</Link> {post.profiles?.verified && <span className='verified'>✓</span>}</b><p className='muted tiny'>in {post.community_id} · {timeAgo(post.created_at)}</p></div>
        {post.author_id !== userId && <button className='secondary-button' onClick={toggleFollow}>{following ? 'Following' : 'Follow'}</button>}
      </div>
      {post.post_type !== 'gist' && <span className='post-tag'>{post.post_type}{post.rating ? ' · ' + '★'.repeat(post.rating) : ''}</span>}
      {post.body && <p className='post-body'>{post.body}</p>}
      {post.image_url && <img className='post-image' src={post.image_url} alt='Post attachment' loading='lazy'/>}
      <div className='post-actions'>
        <button onClick={toggleLike} disabled={busy}>{liked ? '🍵' : '♧'} {teas} teas</button>
        <button onClick={toggleComments}>Comments · {commentCount}</button>
        <button onClick={share}>Share</button>
        <Link href={'/report?p=' + post.id}>Report</Link>
        {post.author_id === userId ? <button onClick={async () => { if (window.confirm('Delete this post?')) { const result = await sb.from('posts').delete().eq('id', post.id); if (result.error) setNotice(result.error.message); else onRefresh(); } }}>Delete</button> : <button onClick={blockAuthor}>Block</button>}
        <small className='muted'>{post.view_count || 0} views</small>
      </div>
      {commentsOpen && <section className='comment-thread'>
        {comments.map(comment => <p className='comment-row' key={comment.id}>
          <Link href={'/profile?u=' + encodeURIComponent(comment.profiles?.username || '')}>@{comment.profiles?.username || 'student'}</Link> {comment.body}
          {comment.author_id === userId ? <button onClick={() => deleteComment(comment.id)}>Delete</button> : <Link href={'/report?c=' + comment.id}>Report</Link>}
        </p>)}
        <form className='message-compose' onSubmit={addComment}>
          <input value={commentText} onChange={event => setCommentText(event.target.value)} maxLength={500} placeholder='Add a comment…' required/>
          <button className='primary-button' disabled={busy}>Send</button>
        </form>
      </section>}
      {notice && <p className='status' role='status'>{notice}</p>}
    </article>
  );
}
