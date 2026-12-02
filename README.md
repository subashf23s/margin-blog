# Margin

A small editorial blog: public reading, authenticated writing. The frontend is
Next.js 16 (App Router, Cache Components, Tailwind CSS 4) with a Tiptap editor.
The backend is AWS SAM with API Gateway HTTP API, Lambda (Node.js 22,
TypeScript), DynamoDB, Cognito, S3, and CloudFront.

```
Browser (Tiptap editor)
  │
  ├─ pages and writes ──▶ Next.js (frontend/)
  │                       server components · actions · route handlers
  │                            │
  │                            ▼
  │                       API Gateway HTTP API ── JWT authorizer ── Cognito
  │                            │
  │                            ▼
  │                       Lambda (backend/) ── DynamoDB single table
  │
  └─ image bytes ──▶ presigned S3 POST ──▶ CloudFront ──▶ <img src="https://cdn/…">
```

## What it does

- Public archive and article pages, cached and invalidated on write.
- A Tiptap rich-text editor: headings, bold/italic/strike, lists, quotes, code,
  links, dividers, and inline images.
- Images upload directly from the browser to S3 via a short-lived presigned
  POST and are served from CloudFront.
- Cognito sign-up, email confirmation, sign-in, and sign-out.
- Authenticated authors can create, edit, unpublish, and delete their own posts.
- Drafts are private; only published posts appear in the public archive.
- Slugs are the post id, so URLs are stable and slug uniqueness is enforced by
  DynamoDB's partition key.
- Posts are stored as sanitized HTML. Older markdown-lite posts still render and
  are converted to HTML the next time they are opened in the editor.

## Repository layout

```
frontend/          Next.js app (App Router, Tailwind 4)
  app/             pages, route handlers, server actions
  components/      UI components, including components/editor/
  lib/             API client, auth, Cognito, cached content, uploads
  proxy.ts         navigation guard (not an authorization boundary)
backend/           AWS SAM app
  template.yaml    HTTP API, Lambda, DynamoDB, Cognito, S3, CloudFront
  src/handlers/    Lambda entry point and route dispatch
  src/lib/         DynamoDB access, validation, sanitization, uploads
  tests/           Node test runner suites
  scripts/         esbuild bundle + seed sample posts
```

## Prerequisites

- Node.js 22 or newer
- AWS SAM CLI and AWS credentials
- An AWS account/region where you can create Lambda, DynamoDB, API Gateway,
  Cognito, IAM, CloudFront, S3, and CloudWatch resources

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
`ImagesDomain` (CloudFront) and `ImagesBucketName` are informational; the
frontend receives image URLs from the API, so it needs no image configuration.

CloudFront distribution creation adds several minutes to the first deploy. The
S3 bucket must have a globally unique name; it is derived from the stack name and
account id, so keep the stack name lowercase (for example `margin-blog`).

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
| POST   | `/uploads`            | JWT  | Presigned S3 POST for an image   |

Errors use `{ "error": { "code": "...", "message": "..." } }`. Lists use an
opaque `nextCursor`; `limit` is 1–50 (default 10).

Post content is sent as `content` plus `contentFormat` (`html` or, for legacy
records, `text`). HTML is sanitized on write: only editorial tags, safe links,
and images hosted on the stack's CloudFront distribution survive. Content is
capped at 200 KB.

### Image uploads

`POST /uploads` accepts `{ filename, contentType, size }` and returns:

```json
{
  "upload": {
    "url": "https://<bucket>.s3.<region>.amazonaws.com",
    "fields": { "key": "images/<userId>/2026/<uuid>.jpg", "Content-Type": "image/jpeg", "...": "..." },
    "key": "images/<userId>/2026/<uuid>.jpg",
    "publicUrl": "https://<distribution>.cloudfront.net/images/…",
    "maxBytes": 5242880,
    "expiresIn": 300
  }
}
```

The browser posts a `multipart/form-data` body to `upload.url` (fields first,
then `file`), then inserts `publicUrl` into the editor. The presigned POST pins
the key, content type, and a 1 byte–5 MB range. Allowed types are JPEG, PNG,
WebP, AVIF, and GIF; SVG is rejected. Image bytes never pass through the
Next.js server or the Lambda, only the short-lived signature does.

The bucket is private and reachable only through CloudFront (origin access
control). Keys include the author id and a UUID, so images are immutable and
cache-friendly.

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

Post items also store `contentFormat` (`text` for pre-rich-text records, `html`
for editor writes). Records without the field are read as `text`.

## Auth and caching notes

- Cognito issues an ID token; it is stored in an httpOnly, SameSite=Lax cookie.
  `proxy.ts` decodes it for redirects only. Every write is authorized by the
  API Gateway JWT authorizer and re-checked in the Lambda handler.
- Public content uses `"use cache"` with the `posts` tag and a `days` lifetime.
  Writes call `updateTag("posts")` from the server action so the author sees
  their change immediately.
- If you self-host multiple Next.js instances, configure a shared cache handler
  (or shorten `cacheLife`) so tag invalidation is visible across instances.
- The DynamoDB table and the images bucket are retained when the stack is
  deleted. Remove them manually if you want a clean teardown.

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
- No comments, tags, or full-text search.
- Slugs are immutable after creation; editing a title does not change the URL.
- Images are not resized or re-encoded; browsers upload the original file up to
  5 MB. Large photos stay large.
- Deleting a post does not delete its images. Add an orphan sweep or an S3
  lifecycle rule if storage growth matters. Automatic deletion would break an
  image reused across posts.
- Draft images are public at unguessable CloudFront URLs. If draft privacy is
  required, switch to signed CloudFront URLs and accept weaker caching.
- Pasting a remote image inserts it locally, but the sanitizer drops non-CDN
  image sources on save; upload the file instead.
- No app-level rate limiting; sign-in and sign-up limits come from Cognito.
