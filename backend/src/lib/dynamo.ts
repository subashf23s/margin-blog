import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

/**
 * One client per cold start. Lambda reuses the module scope between
 * invocations, so do not create clients inside the handler.
 */
const client = new DynamoDBClient({});

export const ddb = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export function tableName(): string {
  const name = process.env.TABLE_NAME;
  if (!name) {
    throw new Error("TABLE_NAME environment variable is not set");
  }
  return name;
}

/**
 * Access patterns (single table):
 *   Post                 PK = POST#<slug>              SK = #METADATA
 *   Published feed       GSI1PK = STATUS#PUBLISHED      GSI1SK = <publishedAt>#<slug>
 *   Author's posts       GSI2PK = AUTHOR#<authorId>     GSI2SK = <createdAt>#<slug>
 *
 * The slug is the post id, so slug uniqueness is enforced by the partition key.
 */
export const Keys = {
  post: (slug: string) => ({ PK: `POST#${slug}`, SK: "#METADATA" }),
  publishedStatus: "STATUS#PUBLISHED",
  author: (authorId: string) => `AUTHOR#${authorId}`,
  feedSort: (date: string, slug: string) => `${date}#${slug}`,
} as const;

export const STATUS_INDEX = "StatusIndex";
export const AUTHOR_INDEX = "AuthorIndex";
