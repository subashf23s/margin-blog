import test from "node:test";
import assert from "node:assert/strict";
import { ddb } from "../src/lib/dynamo.ts";
import {
  listAuthorPosts,
  listPublishedPosts,
  SUMMARY_ATTRIBUTE_NAMES,
  SUMMARY_PROJECTION,
} from "../src/lib/posts.ts";

test("summary projection aliases every attribute, including reserved status", () => {
  const tokens = SUMMARY_PROJECTION.split(",").map((token) => token.trim());

  assert.deepEqual(tokens, Object.keys(SUMMARY_ATTRIBUTE_NAMES));
  for (const token of tokens) {
    assert.match(token, /^#[A-Za-z][A-Za-z0-9]*$/);
    assert.equal(SUMMARY_ATTRIBUTE_NAMES[token], token.slice(1));
  }

  // `status` is a DynamoDB reserved word and must never be projected raw.
  assert.equal(tokens.includes("status"), false);
  assert.equal(SUMMARY_ATTRIBUTE_NAMES["#status"], "status");
});

test("list queries pass the projection aliases to DynamoDB", async () => {
  const previousTable = process.env.TABLE_NAME;
  process.env.TABLE_NAME = "test-table";

  const inputs: Array<Record<string, unknown>> = [];
  const client = ddb as unknown as {
    send: (command: { input: Record<string, unknown> }) => Promise<unknown>;
  };
  const originalSend = client.send;
  client.send = async (command) => {
    inputs.push(command.input);
    return { Items: [] };
  };

  try {
    await listPublishedPosts(10, null);
    await listAuthorPosts("user-1", 10, null);
  } finally {
    client.send = originalSend;
    if (previousTable === undefined) delete process.env.TABLE_NAME;
    else process.env.TABLE_NAME = previousTable;
  }

  assert.equal(inputs.length, 2);
  for (const input of inputs) {
    assert.equal(input.ProjectionExpression, SUMMARY_PROJECTION);
    assert.deepEqual(input.ExpressionAttributeNames, SUMMARY_ATTRIBUTE_NAMES);
  }
});
