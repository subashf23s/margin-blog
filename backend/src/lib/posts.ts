import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  type QueryCommandInput,
} from "@aws-sdk/lib-dynamodb";
import type {
  AuthUser,
  ListResult,
  OwnPost,
  OwnPostSummary,
  PostRecord,
  PostSummary,
  PublicPost,
} from "../types/index.ts";
import { AUTHOR_INDEX, ddb, Keys, STATUS_INDEX, tableName } from "./dynamo.ts";
import { decodeCursor, encodeCursor } from "./cursor.ts";
import { AppError, badRequest, forbidden, notFound } from "./errors.ts";
import {
  fromPostItem,
  toOwnPost,
  toOwnSummaryFromItem,
  toPostItem,
  toPublicPost,
  toSummaryFromItem,
} from "./mapping.ts";
import { excerptFromContent, hasRenderableContent } from "./content.ts";
import { sanitizePostHtml } from "./sanitize.ts";
import { slugify, slugSuffix } from "./slug.ts";
import type { CreatePostInput, UpdatePostInput } from "./validation.ts";

const SUMMARY_PROJECTION =
  "#slug, #title, #excerpt, #authorName, #publishedAt, #updatedAt, #createdAt, #status";

/**
 * `status` is a DynamoDB reserved word, so projected attributes are aliased
 * rather than embedded directly in the expression.
 */
const SUMMARY_ATTRIBUTE_NAMES: Record<string, string> = {
  "#slug": "slug",
  "#title": "title",
  "#excerpt": "excerpt",
  "#authorName": "authorName",
  "#publishedAt": "publishedAt",
  "#updatedAt": "updatedAt",
  "#createdAt": "createdAt",
  "#status": "status",
};

export { SUMMARY_ATTRIBUTE_NAMES, SUMMARY_PROJECTION };

async function queryFeed(
  input: Omit<QueryCommandInput, "TableName">,
  cursor: string | null | undefined,
): Promise<{ items: Record<string, unknown>[]; nextCursor: string | null }> {
  const startKey = decodeCursor(cursor);
  if (cursor && !startKey) {
    throw badRequest("Invalid pagination cursor");
  }

  const result = await ddb.send(
    new QueryCommand({
      TableName: tableName(),
      ExclusiveStartKey: startKey,
      ...input,
    }),
  );

  return {
    items: (result.Items ?? []) as Record<string, unknown>[],
    nextCursor: encodeCursor(result.LastEvaluatedKey as Record<string, unknown> | undefined),
  };
}

export async function getPost(slug: string): Promise<PostRecord | null> {
  const result = await ddb.send(
    new GetCommand({
      TableName: tableName(),
      Key: Keys.post(slug),
      ConsistentRead: true,
    }),
  );

  return result.Item ? fromPostItem(result.Item) : null;
}

export async function getPublicPost(slug: string): Promise<PublicPost> {
  const post = await getPost(slug);
  if (!post || post.status !== "PUBLISHED") {
    throw notFound("Post not found");
  }
  return toPublicPost(post);
}

export async function getOwnPost(slug: string, userId: string): Promise<OwnPost> {
  const post = await getPost(slug);
  if (!post) throw notFound("Post not found");
  if (post.authorId !== userId) throw forbidden();
  return toOwnPost(post);
}

export async function listPublishedPosts(
  limit: number,
  cursor: string | null | undefined,
): Promise<ListResult<PostSummary>> {
  const result = await queryFeed(
    {
      IndexName: STATUS_INDEX,
      KeyConditionExpression: "GSI1PK = :status",
      ExpressionAttributeValues: { ":status": Keys.publishedStatus },
      ExpressionAttributeNames: SUMMARY_ATTRIBUTE_NAMES,
      ScanIndexForward: false,
      Limit: limit,
      ProjectionExpression: SUMMARY_PROJECTION,
    },
    cursor,
  );

  return {
    posts: result.items.map(toSummaryFromItem),
    nextCursor: result.nextCursor,
  };
}

export async function listAuthorPosts(
  authorId: string,
  limit: number,
  cursor: string | null | undefined,
): Promise<ListResult<OwnPostSummary>> {
  const result = await queryFeed(
    {
      IndexName: AUTHOR_INDEX,
      KeyConditionExpression: "GSI2PK = :author",
      ExpressionAttributeValues: { ":author": Keys.author(authorId) },
      ExpressionAttributeNames: SUMMARY_ATTRIBUTE_NAMES,
      ScanIndexForward: false,
      Limit: limit,
      ProjectionExpression: SUMMARY_PROJECTION,
    },
    cursor,
  );

  return {
    posts: result.items.map(toOwnSummaryFromItem),
    nextCursor: result.nextCursor,
  };
}

export async function createPost(input: CreatePostInput, user: AuthUser): Promise<OwnPost> {
  const now = new Date().toISOString();
  const baseSlug = slugify(input.title);
  const publishedAt = input.status === "PUBLISHED" ? now : null;
  const content = input.contentFormat === "html" ? sanitizePostHtml(input.content) : input.content;

  if (!hasRenderableContent(content, input.contentFormat)) {
    throw badRequest("content has no readable text or images");
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${slugSuffix()}`;
    const post: PostRecord = {
      slug,
      title: input.title,
      excerpt:
        input.excerpt ||
        excerptFromContent(content, input.contentFormat),
      content,
      contentFormat: input.contentFormat,
      status: input.status,
      authorId: user.userId,
      authorName: user.name,
      createdAt: now,
      updatedAt: now,
      publishedAt,
    };

    try {
      await ddb.send(
        new PutCommand({
          TableName: tableName(),
          Item: toPostItem(post),
          ConditionExpression: "attribute_not_exists(PK)",
        }),
      );
      return toOwnPost(post);
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) continue;
      throw error;
    }
  }

  throw new AppError(409, "Could not allocate a unique URL for this title", "SLUG_CONFLICT");
}

export async function updatePost(
  slug: string,
  input: UpdatePostInput,
  user: AuthUser,
): Promise<OwnPost> {
  const existing = await getPost(slug);
  if (!existing) throw notFound("Post not found");
  if (existing.authorId !== user.userId) throw forbidden();

  const now = new Date().toISOString();
  const status = input.status ?? existing.status;
  const contentFormat = input.contentFormat ?? existing.contentFormat;
  const content =
    input.content === undefined
      ? existing.content
      : contentFormat === "html"
        ? sanitizePostHtml(input.content)
        : input.content;

  if (input.content !== undefined && !hasRenderableContent(content, contentFormat)) {
    throw badRequest("content has no readable text or images");
  }

  let publishedAt = existing.publishedAt;

  if (status === "PUBLISHED" && !publishedAt) publishedAt = now;
  if (status === "DRAFT") publishedAt = null;

  const next: PostRecord = {
    ...existing,
    title: input.title ?? existing.title,
    content,
    contentFormat,
    excerpt:
      input.excerpt ||
      (input.content !== undefined
        ? excerptFromContent(content, contentFormat)
        : existing.excerpt),
    status,
    publishedAt,
    updatedAt: now,
  };

  try {
    await ddb.send(
      new PutCommand({
        TableName: tableName(),
        Item: toPostItem(next),
        ConditionExpression: "attribute_exists(PK) AND authorId = :author",
        ExpressionAttributeValues: { ":author": user.userId },
      }),
    );
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) {
      throw forbidden("Post changed or is no longer yours");
    }
    throw error;
  }

  return toOwnPost(next);
}

export async function deletePost(slug: string, user: AuthUser): Promise<void> {
  try {
    await ddb.send(
      new DeleteCommand({
        TableName: tableName(),
        Key: Keys.post(slug),
        ConditionExpression: "attribute_exists(PK) AND authorId = :author",
        ExpressionAttributeValues: { ":author": user.userId },
      }),
    );
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) {
      throw notFound("Post not found or you cannot delete it");
    }
    throw error;
  }
}

export type { PostItem } from "./mapping.ts";
