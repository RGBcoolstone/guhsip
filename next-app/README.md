# GUHSIP Next.js migration workspace

This directory contains the Next.js replacement being built alongside the current production app.

## Stack
- Next.js App Router + React + TypeScript
- Tailwind CSS 4 (PostCSS integration)
- Supabase Auth, database and Storage through `@supabase/ssr` and `@supabase/supabase-js`
- Vercel deployment after production-readiness checks

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Set the existing Supabase project URL and its **publishable** key. Never use a service-role or secret key in browser-visible variables.
3. In Supabase Auth URL Configuration, allow:
   - `http://localhost:3000/auth/callback`
   - `https://guhsip.vercel.app/auth/callback`
   - `http://localhost:3000/reset-password`
   - `https://guhsip.vercel.app/reset-password`
   - Any Vercel preview callback/reset URLs used for testing.
4. Run `npm ci`, then `npm run dev`.

## Migrated routes and functionality

| Route | Current implementation |
|---|---|
| `/` | New GUHSIP landing page |
| `/login` | Email/password login, username login, signup, Google OAuth, destination-aware redirect |
| `/onboarding` | Profile bio and interest setup |
| `/feed` | Supabase posts, photo uploads, filters, follows, blocks, comments, tea reactions, views and admin updates; opens shared posts directly |
| `/profile` | Public profile, profile editor, avatar, bio, links, follows, block/report, recovery code and account deletion |
| `/messages` | Inbox, private threads, unread counts, polling, block/report and message deletion |
| `/notifications` | Activity feed, update cards and mark-read controls |
| `/search` | Member and post discovery |
| `/settings` | Account shortcuts, community information, legal pages and sign out |
| `/forgot-password`, `/reset-password` | Recovery-code reset and email reset link |
| `/report` | Reports for posts, comments and profiles |
| `/admin` | Admin-only moderation, reports, warnings, bans, blocked words and community broadcasts |
| `/rules`, `/privacy`, `/terms` | Community guidelines and draft legal pages |
| `/s/:id` | Open Graph/Twitter share preview, then redirect to the shared sip in the feed |

## Migration safety and remaining verification

The existing static app at the repository root remains the production source. Vercel's Root Directory has **not** been changed to `next-app`, and the production domain has **not** been switched to this migration.

The automated GitHub Actions workflow now runs `npm ci`, `next build` and ESLint. The dependency lockfile is committed. A passing build/lint check does not replace end-to-end testing against the live Supabase project.

Before switching production:
- Configure and verify the Supabase Auth redirect URLs listed above.
- Test signup, email confirmation, Google OAuth, password recovery, recovery codes and account deletion with test accounts.
- Test Storage permissions, post/comment/message RLS, block behavior and admin-only actions against the existing project.
- Verify PWA installation on target Android browsers and test share previews on WhatsApp, iMessage and social crawlers.
- Run desktop/mobile browser tests and verify the Vercel preview deployment.
- Only then change Vercel's Root Directory to `next-app`.

No Supabase database schema changes were made during this UI migration.
