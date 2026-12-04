// Server-side helpers for reading content from the Payload CMS REST API.
// Types come straight from the CMS so they stay in sync after `bun run --filter cms generate:types`.
import type { Config } from "../../../cms/src/payload-types";

type Collections = Config["collections"];
type CollectionSlug = keyof Collections;

export interface PaginatedDocs<T> {
  docs: T[];
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const CMS_URL = import.meta.env.CMS_URL ?? "http://localhost:3000";

async function cmsFetch<T>(
  path: string,
  params: Record<string, string | number> = {},
): Promise<T> {
  const url = new URL(`/api/${path}`, CMS_URL);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`CMS request failed: ${res.status} ${res.statusText} (${url})`);
  }
  return res.json() as Promise<T>;
}

/** List documents in a collection, e.g. `await find("media", { limit: 20, sort: "-createdAt" })`. */
export function find<S extends CollectionSlug>(
  collection: S,
  params: Record<string, string | number> = {},
) {
  return cmsFetch<PaginatedDocs<Collections[S]>>(collection, params);
}

/** Fetch one document by id. */
export function findById<S extends CollectionSlug>(
  collection: S,
  id: string | number,
  params: Record<string, string | number> = {},
) {
  return cmsFetch<Collections[S]>(`${collection}/${id}`, params);
}
