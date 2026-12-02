# Frontend notes

Next.js 16 App Router with Cache Components and Partial Prefetching enabled.

- Read the installed docs under `node_modules/next/dist/docs/` before using an
  unfamiliar Next.js API.
- Pages and components are Server Components by default.
- `proxy.ts` is a navigation guard. It is not the authorization boundary.
- The Cognito ID token lives in the httpOnly `margin_token` cookie. Server
  actions and server components call the API with a Bearer token.
- Public content is cached in `lib/content.ts` with the `posts` tag. After a
  write, `updateTag("posts")` runs in the server action for immediate
  read-your-own-writes behavior.
- Keep the client boundary small: `LoginForm`, `PostEditor`, and
  `DeletePostButton` are the interactive islands.
- Tailwind theme tokens live in `app/globals.css` (`paper`, `ink`, `rust`,
  `moss`, `rule`, display serif).
- Forms use `useActionState`; auth forms use `/api/auth/*` route handlers.

Validation:

```sh
npm run lint
npm run build
```
