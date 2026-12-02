/**
 * Seed sample posts into the deployed DynamoDB table.
 *
 *   npm run seed
 *
 * Requires TABLE_NAME (see .env.example) and AWS credentials with
 * dynamodb:PutItem on the table. Existing items with the same slug are
 * overwritten, so this script is safe to re-run.
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

try {
  process.loadEnvFile();
} catch {
  // No .env file; rely on exported environment variables.
}

const tableName = process.env.TABLE_NAME;
if (!tableName) {
  console.error("TABLE_NAME is not set. Copy .env.example to .env and set it.");
  process.exit(1);
}

const AUTHOR_ID = "seed-editor";
const AUTHOR_NAME = "Margin Editors";

const posts = [
  {
    slug: "the-quiet-case-for-a-slower-web",
    title: "The quiet case for a slower web",
    excerpt:
      "Not everything worth reading needs to arrive in under a second. A note on pace, attention, and the pages we return to.",
    content: `There is a kind of page that asks nothing of you. It loads, it scrolls, it ends. You leave with the vague sense of having read something, though you would struggle to say what.

Then there is the other kind: a page that seems to have been written at a desk, by a person who expected you to sit down.

## Pace is a design decision

Speed is not the only measure of a good interface. A page can be fast and still feel rushed, the way a conversation can be efficient and still leave you cold. The opposite is also true. Some of the best writing online arrives inside a layout that invites a pause.

- A single column, generously set
- One idea per screen, roughly
- Links that go somewhere worth going

> Reading is not a race against the feed. It is closer to maintenance: you return, you repair, you keep the good parts.

## What slowness buys

Slowness buys room for the sentence to land. It buys the second look at a paragraph that seemed simple until it wasn't. It buys the small, private act of finishing something.

None of this requires nostalgia for dial-up modems. It requires only that we stop treating attention as an infinite resource and start designing for the amount of it a person actually has.`,
    publishedAt: "2026-11-26T09:15:00.000Z",
    createdAt: "2026-11-24T08:00:00.000Z",
  },
  {
    slug: "notes-on-keeping-a-commonplace-book",
    title: "Notes on keeping a commonplace book",
    excerpt:
      "For four years I have copied sentences into a notebook without a plan. It has quietly become the most useful thing I own.",
    content: `A commonplace book is a simple idea: when a sentence stops you, write it down. No tags, no folder hierarchy, no app to maintain. Just a place where the good parts accumulate.

## The rules I actually follow

1. Copy the sentence by hand. The friction is the point.
2. Note who said it. Future you will want to find the rest.
3. Leave space underneath. Half of the value is the reply.

I have tried the elaborate systems. They all fail in the same way: the maintenance becomes the work, and the reading stops. A notebook with no structure has outlasted every tool I have used.

## What accumulates

After a few years the pages begin to talk to each other. A line about attention lands next to a line about craftsmanship. A paragraph about cities rhymes with one about software. You did not plan the conversation, but you can see it happening.

> The commonplace book is a record of what you noticed before you knew it mattered.

That is the whole method. Read widely, copy the good parts, and trust that meaning will gather on its own.`,
    publishedAt: "2026-11-12T10:30:00.000Z",
    createdAt: "2026-11-10T17:40:00.000Z",
  },
  {
    slug: "what-a-draft-is-for",
    title: "What a draft is for",
    excerpt:
      "A draft is not a worse version of the final thing. It is a different tool, with a different job.",
    content: `We talk about drafts as if they were practice runs. The final version is the real one; the draft is scaffolding you take down when the building is done.

I have started to think the opposite. The draft is where the thinking happens. The published piece is a report on that thinking, cleaned up for company.

## Drafts tolerate contradiction

A draft can hold two incompatible ideas for a while and see what happens. A published piece has to choose. That choice is useful, even necessary, but it is not where the interesting work occurs. The interesting work is in the mess before the choice.

- Write the paragraph you are afraid of first
- Leave the ending broken longer than feels comfortable
- Read it aloud before you decide it is done

> The purpose of a draft is to find out what you think. Everything after that is administration.

So keep the messy version. Not for posterity, but because it is the only record of the part that mattered.`,
    publishedAt: "2026-10-29T07:45:00.000Z",
    createdAt: "2026-10-27T12:00:00.000Z",
  },
  {
    slug: "reading-as-a-form-of-maintenance",
    title: "Reading as a form of maintenance",
    excerpt:
      "Not self-improvement, not optimization. Just the regular upkeep of a mind that has to live somewhere.",
    content: `There is a version of reading that is really just consumption: the next book, the next essay, the next thread. It leaves you with volume but not much else.

Then there is the reading you do the way you water a plant. Unremarkable, repeated, mostly for its own sake.

## The unglamorous version

The most useful reading I do is rereading. The same essay in a different season. The same novel at a different age. The text has not changed, which is precisely the point: you have.

This is not a productivity practice. Nothing is optimized. You will not be able to cite it at a meeting. You may not remember the specifics a month later.

> Maintenance is what keeps a thing from quietly falling apart. A mind needs some of it too.

## A small habit

Keep one book of essays near the chair. Read one essay when you have ten minutes and no screen. Do not finish it out of obligation. Return when you want to.

That is the entire program. It is not impressive. It works.`,
    publishedAt: "2026-10-09T16:20:00.000Z",
    createdAt: "2026-10-06T09:10:00.000Z",
  },
];

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));

for (const post of posts) {
  const item = {
    PK: `POST#${post.slug}`,
    SK: "#METADATA",
    GSI1PK: "STATUS#PUBLISHED",
    GSI1SK: `${post.publishedAt}#${post.slug}`,
    GSI2PK: `AUTHOR#${AUTHOR_ID}`,
    GSI2SK: `${post.createdAt}#${post.slug}`,
    ...post,
    contentFormat: "text",
    status: "PUBLISHED",
    authorId: AUTHOR_ID,
    authorName: AUTHOR_NAME,
    updatedAt: post.publishedAt,
  };

  await client.send(new PutCommand({ TableName: tableName, Item: item }));
  console.log(`seeded /posts/${post.slug}`);
}

console.log(`\nDone. Seeded ${posts.length} posts into ${tableName}.`);
