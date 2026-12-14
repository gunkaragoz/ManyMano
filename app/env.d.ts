/// <reference types="vite/client" />

// Workers runtime globals (D1Database, ExecutionContext, ...) come from
// worker-configuration.d.ts, which `wrangler types` generates (it runs as
// part of `pnpm run typecheck`). Cloudflare binding types used by the app
// live in app/utils/cloudflare-context.ts (CloudflareEnv).
