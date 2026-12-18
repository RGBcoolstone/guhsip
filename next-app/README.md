# GUHSIP Next.js migration workspace

This directory is the isolated Next.js replacement being built alongside the current production app.

## Stack
- Next.js App Router + React + TypeScript
- Tailwind CSS 4 (PostCSS integration)
- Supabase Auth and database via `@supabase/ssr` and `@supabase/supabase-js`
- Vercel deployment after feature parity and verification

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Set the existing Supabase project URL and its **publishable** key. Never use a service-role or secret key in browser-visible variables.
3. In Supabase Auth URL Configuration, allow `http://localhost:3000/auth/callback` and `https://guhsip.vercel.app/auth/callback` (plus any Vercel preview callback URL used for testing).
4. Run `npm install`, then `npm run dev`.

## Migration safety
The existing static app at the repository root remains the production source while this workspace is developed. Do not change Vercel's Root Directory to `next-app` until the migrated routes, authentication flows, admin controls, sharing/API routes, PWA assets and database interactions have been tested against the existing Supabase project.

No database schema changes are required for this foundation milestone. The first migrated auth screen reuses the existing `username_free` RPC, email/password auth and Google OAuth. The legacy recovery-code reset flow, feed, profile, messaging, notifications, moderation/admin tools, sharing endpoint and PWA still need feature-by-feature migration and verification.
