# Margin

A small editorial blog: public reading, authenticated writing. The frontend is
Next.js 16 (App Router, Cache Components, Tailwind CSS 4) and the backend is AWS
SAM with API Gateway HTTP API, Lambda (Node.js 22, TypeScript), DynamoDB, and
Cognito.

```
Browser
  │
  ▼
Next.js (frontend/)
  │  server components · server actions · auth route handlers
  ▼
API Gateway HTTP API ── JWT authorizer ── Cognito user pool
  │
  ▼
Lambda (backend/) ── DynamoDB single table
```

## What it does

- Public archive and article pages, cached and invalidated on write.
- Cognito sign-up, email confirmation, sign-in, and sign-out.
- Authenticated authors can create, edit, unpublish, and delete their own posts.
- Drafts are private; only published posts appear in the public archive.
- Slugs are the post id, so URLs are stable and slug uniqueness is enforced by
  DynamoDB's partition key.
- Light markdown in the editor: `## headings`, `> quotes`, `- lists`, `1. lists`.

## Repository layout

```
frontend/          Next.js app (App Router, Tailwind 4)
  app/             pages, route handlers, server actions
  components/      UI components
  lib/             API client, auth, Cognito, cached content
  proxy.ts         navigation guard (not an authorization boundary)
backend/           AWS SAM app
  template.yaml    HTTP API, Lambda, DynamoDB, Cognito
  src/handlers/    Lambda entry point and route dispatch
  src/lib/         DynamoDB access, validation, mapping, responses
  tests/           Node test runner suites
  scripts/         esbuild bundle + seed sample posts
```

## Prerequisites

- Node.js 22 or newer
- AWS SAM CLI and AWS credentials
- An AWS account/region where you can create Lambda, DynamoDB, API Gateway,
  Cognito, IAM, and CloudWatch resources

## 1. Deploy the backend

```sh
cd backend
npm install
npm run lint && npm test
npm run build            # bundles src -> dist/index.js (required before sam build)

sam validate --lint
sam deploy --guided      # stack name: margin-blog
```

`FrontendOrigin` controls the API's CORS allowlist. It defaults to
`http://localhost:3000`; for a deployed frontend pass your real origin:

```sh
sam deploy --parameter-overrides FrontendOrigin=https://your-site.example
```

Read the stack outputs:

```sh
sam list stack-outputs --stack-name margin-blog
```

You need `ApiUrl`, `UserPoolClientId`, `Region`, and `TableName`.

### Optional: seed sample essays

```sh
cd backend
cp .env.example .env      # set TABLE_NAME (and AWS_REGION)
npm run seed
```

The seed is idempotent for its fixed slugs and writes posts by "Margin Editors".

## 2. Run the frontend

```sh
cd frontend
npm install
cp .env.example .env.local
# API_URL=https://<api-id>.execute-api.<region>.amazonaws.com
# COGNITO_REGION=<region>
# COGNITO_CLIENT_ID=<UserPoolClientId>

npm run dev
```

Open http://localhost:3000. Create an account, confirm the emailed code, then
use **Write** to publish an essay.

> Set the environment variables before `npm run build`. The public archive is
> cached into the static shell; building without `API_URL` produces the setup
> notice instead of posts.

## API

| Method | Path                  | Auth | Purpose                          |
| ------ | --------------------- | ---- | -------------------------------- |
| GET    | `/health`             | —    | Health check                     |
| GET    | `/posts`              | —    | Published posts (cursor + limit) |
| GET    | `/posts/{slug}`       | —    | One published post               |
| POST   | `/posts`              | JWT  | Create a draft or published post |
| PUT    | `/posts/{slug}`       | JWT  | Update own post                  |
| DELETE | `/posts/{slug}`       | JWT  | Delete own post                  |
| GET    | `/me/posts`           | JWT  | Own posts, including drafts      |
| GET    | `/me/posts/{slug}`    | JWT  | Own post by slug                 |

Errors use `{ "error": { "code": "...", "message": "..." } }`. Lists use an
opaque `nextCursor`; `limit` is 1–50 (default 10).

## Data model

Single DynamoDB table with `PK`/`SK` and two GSIs:

| Entity          | PK                | SK                     | Index                        |
| --------------- | ----------------- | ---------------------- | ---------------------------- |
| Post            | `POST#<slug>`     | `#METADATA`            | —                            |
| Published feed  | —                 | —                      | `StatusIndex`: `STATUS#PUBLISHED` / `<publishedAt>#<slug>` |
| Author's posts  | —                 | —                      | `AuthorIndex`: `AUTHOR#<userId>` / `<createdAt>#<slug>` |

Drafts have no `StatusIndex` keys, so they cannot leak into the public feed
query. Reads of the public feed and author list use the GSIs; post fetches use
`GetItem` by slug. `PutItem`/`DeleteItem` use conditions on `authorId` so an
author can only change their own posts.

## Auth and caching notes

- Cognito issues an ID token; it is stored in an httpOnly, SameSite=Lax cookie.
  `proxy.ts` decodes it for redirects only. Every write is authorized by the
  API Gateway JWT authorizer and re-checked in the Lambda handler.
- Public content uses `"use cache"` with the `posts` tag and a `days` lifetime.
  Writes call `updateTag("posts")` from the server action so the author sees
  their change immediately.
- If you self-host multiple Next.js instances, configure a shared cache handler
  (or shorten `cacheLife`) so tag invalidation is visible across instances.
- The DynamoDB table is retained when the stack is deleted. Remove it manually
  if you want a clean teardown.

## Commands

From the repository root:

```sh
npm run dev               # frontend dev server
npm run build             # frontend production build
npm run lint              # frontend tsc + backend tsc
npm run backend:build     # bundle the Lambda
npm run backend:test      # Node test runner
npm run backend:validate  # sam validate --lint
npm run backend:seed      # seed sample posts (needs backend/.env)
npm run verify            # typecheck, tests, bundles, production build
```

From `backend/`: `npm run lint`, `npm test`, `npm run build`, `sam validate --lint`.

## Known limitations

- No password-reset or "resend confirmation code" UI yet (Cognito supports both).
- Sessions last one hour (the Cognito ID token lifetime); silent token refresh is
  not wired up, so authors sign in again after expiry.
- No image uploads, comments, tags, or full-text search.
- Slugs are immutable after creation; editing a title does not change the URL.
- The editor is plain text with light markdown, not a rich-text editor.
- No app-level rate limiting; sign-in and sign-up limits come from Cognito.
