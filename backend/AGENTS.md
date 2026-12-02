# Backend notes

AWS SAM app: HTTP API, one Lambda, DynamoDB single table, Cognito JWT authorizer.

- `template.yaml` is the source of truth for routes, auth, IAM, and env vars.
- `src/handlers/blog.ts` dispatches on `event.routeKey`; keep routes aligned
  with `frontend/lib/api.ts`.
- `src/lib/dynamo.ts` owns clients, table name, keys, and index names.
- `src/lib/posts.ts` owns access patterns and conditional writes.
- `src/lib/sanitize.ts` is the HTML security boundary. It allowlists editorial
  tags and schemes and rejects images not hosted on the stack's CloudFront
  distribution. Never store editor HTML without it.
- `src/lib/images.ts` validates upload requests and signs S3 POSTs. Allowed
  types are JPEG/PNG/WebP/AVIF/GIF, max 5 MB; keys are scoped to the author.
- Post id is the slug: `POST#<slug>` / `#METADATA`. Drafts never get
  `GSI1PK`/`GSI1SK`, so they stay out of the public feed index.
- Legacy posts may omit `contentFormat`; readers must default it to `text`.
- Validate input in `src/lib/validation.ts`; return errors with `AppError` and
  the helpers in `src/lib/response.ts`.
- Never log tokens or sensitive payloads.

## Build and test

```sh
npm run lint      # tsc --noEmit
npm test          # node --test tests/*.test.ts
npm run build     # esbuild bundle -> dist/index.js
sam validate --lint
```

`sam deploy` requires `dist/index.js`, so run `npm run build` first.
