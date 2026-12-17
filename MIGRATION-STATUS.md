# GUHSIP migration status

The Next.js App Router and TypeScript migration is in progress on `migration/nextjs-typescript`.

The GitHub Actions workflow runs `npm install`, `npm run typecheck`, and `npm run build`. The initial workflow run failed during setup because npm caching was enabled before a lockfile existed; caching has been removed from the workflow. A fresh run is pending.

Production cutover remains blocked until build checks pass and the remaining legacy feature parity work is completed.
