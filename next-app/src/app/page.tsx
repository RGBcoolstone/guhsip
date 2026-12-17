"use client";

import { useState } from "react";

const circles = [
  { icon: "🎓", name: "MIVA Campus", detail: "Campus life, classes & gist", count: "2.4k" },
  { icon: "🎮", name: "Game Room", detail: "Play, compete, talk your games", count: "860" },
  { icon: "🎧", name: "Soundcheck", detail: "Music, drops & discoveries", count: "1.2k" },
  { icon: "🍜", name: "Food Plug", detail: "Reviews, cravings & hidden gems", count: "640" },
];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="home">
      <div className="home-grain" aria-hidden="true" />
      <header className="home-nav">
        <a className="home-brand" href="/" aria-label="GUHSIP home"><span className="home-brand-mark">g.</span> GUHSIP<span className="home-brand-dot">®</span></a>
        <nav className={menuOpen ? "home-links is-open" : "home-links"} aria-label="Main navigation">
          <a href="#why">Why GUHSIP</a><a href="#circles">Communities</a><a href="#how">How it works</a>
          <a className="home-mobile-join" href="/login">Join the conversation ↗</a>
        </nav>
        <div className="home-nav-actions"><a className="home-login" href="/login">Log in</a><a className="home-cta home-cta-small" href="/login">Get started <span>↗</span></a></div>
        <button className="home-menu" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span/><span/></button>
      </header>

      <section className="home-hero">
        <div className="home-hero-copy">
          <div className="home-kicker"><i/> THE CAMPUS SOCIAL SCENE, CONNECTED</div>
          <h1>Your people.<br/><em>Your place.</em><br/>Your <span>GUHSIP.</span></h1>
          <p className="home-intro">The group chat is cool. But the whole campus? That's a different conversation. Find your circle, share what’s happening and tap into the things your people care about.</p>
          <div className="home-hero-actions"><a className="home-cta" href="/login">Find your people <span>↗</span></a><a className="home-text-link" href="#why">Take a look around <span>↓</span></a></div>
          <div className="home-proof"><div className="home-avatar-stack"><b>J</b><b>K</b><b>A</b><b>+</b></div><p><strong>Made for real connections.</strong><br/>Built around campus life, not the algorithm.</p></div>
        </div>

        <div className="home-visual" aria-label="Preview of the GUHSIP campus conversation">
          <div className="home-orbit home-orbit-one"/><div className="home-orbit home-orbit-two"/>
          <div className="home-float home-float-top"><span className="home-float-icon">✳</span><span><b>Your circle is active</b><small>Conversations are moving</small></span><i/></div>
          <div className="home-phone">
            <div className="home-phone-top"><span>9:41</span><span>●●● ◔</span></div>
            <div className="home-app-head"><div><small>YOUR CAMPUS, YOUR CORNER</small><strong>What's the sip?</strong></div><span className="home-notif">✳</span></div>
            <div className="home-story-row"><div><b>+</b><small>Your story</small></div><div><b className="story-a">M</b><small>miva.life</small></div><div><b className="story-b">T</b><small>theplug</small></div><div><b className="story-c">J</b><small>jay.wav</small></div></div>
            <div className="home-feed-label"><span>THE LATEST</span><span>For you⌄</span></div>
            <article className="home-post">
              <div className="home-post-user"><b className="post-avatar">D</b><span><strong>daniel.olu</strong><small>MIVA · 12 min ago</small></span><i>•••</i></div>
              <p>Be honest… what’s the one spot on campus that never disappoints? Need new food plug recommendations 😭</p>
              <div className="home-post-tags"><span>#CampusLife</span><span>#FoodPlug</span></div>
              <div className="home-post-actions"><span>♡ 48</span><span>◯ 16 replies</span><span>↗</span></div>
            </article>
            <article className="home-post home-post-second"><div className="home-post-user"><b className="post-avatar post-avatar-alt">S</b><span><strong>softlife.simi</strong><small>Soundcheck · 28 min ago</small></span><i>•••</i></div><p>New playlist for late-night study sessions. You're welcome. 🎧</p><div className="home-mini-player"><span>♫</span><div><b>After Hours, Vol. 02</b><small>12 tracks · Simi's picks</small></div><strong>▶</strong></div></article>
            <div className="home-bottom-nav"><span className="active">⌂<small>Home</small></span><span>⌕<small>Explore</small></span><span>＋<small>Post</small></span><span>♡<small>Activity</small></span><span>◉<small>You</small></span></div>
          </div>
          <div className="home-float home-float-bottom"><span className="home-message-icon">↗</span><span><b>Not just another feed.</b><small>It's where your campus comes alive.</small></span></div>
          <div className="home-visual-caption">A LITTLE LOOK INSIDE <span>01 / 03</span></div>
        </div>
        <div className="home-scroll-cue"><span/> SCROLL TO EXPLORE</div>
      </section>

      <section className="home-marquee" aria-label="GUHSIP interests"><div><span>GIST</span> ✳ <span>COMMUNITY</span> ✳ <span>CAMPUS LIFE</span> ✳ <span>MUSIC</span> ✳ <span>GAMING</span> ✳ <span>YOUR PEOPLE</span> ✳ <span>GIST</span> ✳ <span>COMMUNITY</span> ✳ <span>CAMPUS LIFE</span> ✳</div></section>

      <section className="home-why" id="why">
        <div className="home-section-kicker"><i/> THE POINT IS CONNECTION</div>
        <div className="home-why-grid"><h2>Life happens<br/>between <em>the lectures.</em></h2><div><p className="home-section-lede">The random gist. The late-night debates. The food recommendations you actually trust. GUHSIP brings all those little moments into one place.</p><p className="home-muted">Less shouting into the void. More finding people who get it.</p></div></div>
        <div className="home-feature-grid">
          <article className="home-feature home-feature-large"><div className="feature-symbol">◉</div><span>01 / YOUR FEED</span><h3>Stay in the loop.<br/><em>Stay in the mix.</em></h3><p>Share a thought, post a moment, react to the conversation. Your feed is where campus life keeps moving.</p><div className="feature-decoration feature-lines">〰<br/>〰<br/>〰</div></article>
          <article className="home-feature"><div className="feature-symbol">✳</div><span>02 / YOUR CIRCLES</span><h3>Find your<br/><em>kind of people.</em></h3><p>Step into communities built around the things you love and the life you live.</p><div className="feature-bubbles"><b>🎮</b><b>🎧</b><b>🎓</b></div></article>
          <article className="home-feature"><div className="feature-symbol">↗</div><span>03 / YOUR DMs</span><h3>Take the chat<br/><em>somewhere.</em></h3><p>Meet someone through a post? Keep the conversation going with direct messages.</p><div className="feature-chat"><b>you up?</b><b>always 😂</b></div></article>
        </div>
      </section>

      <section className="home-circles" id="circles">
        <div className="home-circles-head"><div><div className="home-section-kicker"><i/> THERE'S A PLACE FOR YOUR INTEREST</div><h2>Find your <em>corner.</em></h2></div><a href="/login" className="home-text-link">Explore all communities ↗</a></div>
        <div className="home-circle-grid">{circles.map((circle, i) => <a className="home-circle" href="/login" key={circle.name}><div className={"circle-art circle-art-" + i}><span>{circle.icon}</span><i>↗</i></div><div className="circle-info"><div><h3>{circle.name}</h3><p>{circle.detail}</p></div><small>{circle.count} <span>members</span></small></div></a>)}</div>
      </section>

      <section className="home-how" id="how"><div className="home-how-copy"><div className="home-section-kicker"><i/> EASY DOES IT</div><h2>You're one<br/>good <em>conversation</em><br/>away.</h2><p>Getting started is simple. Make your profile, find your people and let the conversations happen.</p><a className="home-cta" href="/login">Join GUHSIP <span>↗</span></a></div><div className="home-steps"><div><b>01</b><span><strong>Make it yours</strong><small>Create your account and set up your corner of campus.</small></span><i>✳</i></div><div><b>02</b><span><strong>Find your people</strong><small>Explore communities, discover posts and follow the good stuff.</small></span><i>◎</i></div><div><b>03</b><span><strong>Join the conversation</strong><small>Post, react, message and make the space yours.</small></span><i>↗</i></div></div></section>

      <section className="home-final"><div className="home-final-glow"/><div className="home-section-kicker"><i/> YOUR CAMPUS IS TALKING</div><h2>Don't just hear<br/>about it. <em>Be in it.</em></h2><p>Your corner of GUHSIP is waiting.</p><a className="home-cta" href="/login">Come on in <span>↗</span></a><small>GUHSIP · YOUR PEOPLE, YOUR PLACE.</small></section>
      <footer className="home-footer"><a className="home-brand" href="/"><span className="home-brand-mark">g.</span> GUHSIP<span className="home-brand-dot">®</span></a><p>A campus conversation, with room for everyone.</p><div><a href="/rules">Community rules</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/login">Log in</a></div><small>© {new Date().getFullYear()} GUHSIP. Made for the conversations that matter.</small></footer>
    </main>
  );
}
