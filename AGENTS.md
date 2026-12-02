# AGENTS.md

Margin is a blog with a Next.js 16 frontend and an AWS SAM backend.

## Ground rules

- Read `README.md` first for architecture, deploy steps, and API contracts.
- Keep the frontend API paths (`frontend/lib/api.ts`) aligned with
  `backend/src/handlers/blog.ts` and `backend/template.yaml`.
- Authorization lives in the backend: API Gateway JWT authorizer plus handler
  checks. `frontend/proxy.ts` and decoded JWT claims are presentation/navigation
  logic only.
- Do not deploy, seed, or modify live AWS resources unless the user explicitly
  asks and the target environment is clear.

## Commands

```sh
npm run dev               # frontend
npm run build             # frontend production build
npm run lint              # frontend + backend typecheck
npm run backend:test
npm run backend:build
npm run backend:validate
```

Always set `frontend/.env.local` (`API_URL`, `COGNITO_REGION`,
`COGNITO_CLIENT_ID`) before a production build.

## Style

- TypeScript strict mode in both apps.
- Server Components by default; add `"use client"` only for real interaction.
- Public content is cached with `"use cache"` + `cacheTag("posts")`; invalidate
  with `updateTag("posts")` after writes in server actions.
- Backend code uses `.ts` import extensions (Node type stripping for tests,
  esbuild for the Lambda bundle).
