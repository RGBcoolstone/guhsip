export default function HomePage() {
  return <main>
    <header className="shell nav"><a className="brand" href="/" aria-label="GUHSIP home">GUHSI<span>P</span></a><a className="pill" href="/login">Join GUHSIP</a></header>
    <section className="shell hero">
      <div><p className="eyebrow">THE CAMPUS CONVERSATION IS LIVE</p><h1>Your corner.<br/><span>Your people.</span></h1>
        <p className="lede">Catch up, drop a thought, find your circle and join the conversations shaping campus life. Gist, reviews, gaming, music and everything in between — it's your space.</p>
        <a className="pill" href="/login">Get into the conversation</a>
      </div>
      <aside className="preview" aria-label="Example GUHSIP conversation"><small>COMMUNITY LIVE · JUST NOW</small><p>What's the sip? Your next conversation starts here. 🍵</p><div className="tags"><span>#MIVA</span><span>#CampusLife</span><span>#YourCircle</span></div></aside>
    </section>
  </main>;
}
