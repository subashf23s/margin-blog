# Frontend notes

Next.js 16 App Router with Cache Components and Partial Prefetching enabled.

- Read the installed docs under `node_modules/next/dist/docs/` before using an
  unfamiliar Next.js API.
- Pages and components are Server Components by default.
- `proxy.ts` is a navigation guard. It is not the authorization boundary.
- The Cognito ID token lives in the httpOnly `margin_token` cookie. Server
  actions and server components call the API with a Bearer token.
- The editor is Tiptap in `components/editor/RichTextEditor.tsx`. It saves
  sanitized HTML through a hidden `content` field; legacy `text` posts are
  converted with `lib/content-html.ts` when opened.
- Images upload from the browser straight to S3 using a presigned POST from
  `/api/uploads`; the returned CloudFront URL is inserted as an image node.
  Image bytes must not be proxied through Next.js.
- Public content is cached in `lib/content.ts` with the `posts` tag. After a
  write, `updateTag("posts")` runs in the server action for immediate
  read-your-own-writes behavior.
- Stored HTML is sanitized by the backend before it reaches DynamoDB, so
  `PostBody` can render it with `dangerouslySetInnerHTML`. Do not render
  unsanitized HTML from any other source.
- Keep the client boundary small: `LoginForm`, `PostEditor`, `RichTextEditor`,
  and `DeletePostButton` are the interactive islands.
- Tailwind theme tokens live in `app/globals.css` (`paper`, `ink`, `rust`,
  `moss`, `rule`, display serif).
- Forms use `useActionState`; auth forms use `/api/auth/*` route handlers.

Validation:

```sh
npm run lint
npm run build
```
