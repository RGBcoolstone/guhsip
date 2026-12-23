import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <header className="shell nav">
        <Link className="brand" href="/" aria-label="GUHSIP home">GUHSI<span>P</span></Link>
        <Link className="pill" href="/login">Join GUHSIP</Link>
      </header>
      <section className="shell hero">
        <div>
          <p className="eyebrow">A NEW YEAR. A FRESH START.</p>
          <h1>Pass the<br /><span>good vibes.</span></h1>
          <p className="lede">
            A campus community for real conversations, shared interests and the people
            who make every story worth telling. Find your circle and bring your own flavour.
          </p>
          <Link className="pill" href="/login">Get into the conversation</Link>
        </div>
        <aside className="preview" aria-label="Example GUHSIP conversation">
          <small>COMMUNITY SIP · JUST NOW</small>
          <p>New year, same group chat. Who is bringing the good energy? 🎆</p>
          <div className="tags"><span>#NewYearSips</span><span>#MivaOutside</span><span>#YourPeople</span></div>
        </aside>
      </section>
    </main>
  );
}
