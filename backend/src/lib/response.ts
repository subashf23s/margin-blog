export interface LambdaResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const BASE_HEADERS: Record<string, string> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

export function json(
  statusCode: number,
  body: unknown,
  headers: Record<string, string> = {},
): LambdaResponse {
  return {
    statusCode,
    headers: { ...BASE_HEADERS, ...headers },
    body: JSON.stringify(body),
  };
}

export function noContent(): LambdaResponse {
  return { statusCode: 204, headers: { ...BASE_HEADERS }, body: "" };
}

/** Public read endpoints may be cached briefly at the edge. */
export function publicJson(statusCode: number, body: unknown): LambdaResponse {
  return json(statusCode, body, {
    "cache-control": "public, max-age=30, s-maxage=60",
  });
}
