import Link from "next/link";
const groups=[
 ["Don't post",["Threats, harassment, bullying or hate.","Nudes or sexual content.","Anyone&apos;s private details (doxxing).","Rumours targeting named students, staff or private people.","Illegal content or scams."]],
 ["Who can join",["You must be 18 or older to use GUHSIP."]],
 ["Reports and moderation",["Use Report on posts, comments or profiles. Reports are reviewed by the moderation team.","Posts that receive multiple reports may be hidden while they are reviewed.","Content that breaks these rules may be removed. Repeated or serious violations can lead to account restrictions or bans. This includes harassment in direct messages."]],
 ["Your privacy",["Your email address is private and is not shown on public profiles.","Your public profile and posts are visible to the GUHSIP community.","Do not share your own or another person's sensitive personal information."]],
 ["Your responsibility",["You are responsible for what you post and share.","Anonymous or pseudonymous participation does not make harmful conduct consequence-free.","If you feel unsafe, block the account and report the content."]]
];
export default function RulesPage(){return <main className="g-rules-shell"><header><Link href="/feed">← GUHSIP</Link><p className="g-eyebrow">THE COMMUNITY AGREEMENT</p><h1>GUHSIP <span>rules.</span></h1><p>A place for gist, news and conversation. Let's keep it welcoming.</p></header><section className="g-rules-card">{groups.map(([title,items])=><article key={title as string}><h2>{title}</h2><ul>{(items as string[]).map(item=><li key={item}>{item}</li>)}</ul></article>)}<footer><Link href="/report">Report a problem</Link><Link href="/feed">Back to the conversation</Link></footer></section></main>}
