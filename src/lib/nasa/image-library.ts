/** Cliente de la NASA Image and Video Library (images-api.nasa.gov), con caché. */
import { cacheLife, cacheTag } from "next/cache";
import { describeError, fetchJson } from "@/lib/nasa/http";
import { normalizeLibrarySearch, type RawLibrarySearch } from "@/lib/nasa/normalize";
import { ARCHIVE_QUERIES, type ArchiveQueryKey } from "@/lib/nasa/archive-queries";
import type { FetchOutcome, MarsPhoto } from "@/lib/nasa/types";

export { ARCHIVE_QUERIES, isArchiveQueryKey, type ArchiveQueryKey } from "@/lib/nasa/archive-queries";

const LIBRARY_SEARCH = "https://images-api.nasa.gov/search";

export function libraryUrl(key: ArchiveQueryKey, page = 1): string {
  const query = ARCHIVE_QUERIES[key];
  const url = new URL(LIBRARY_SEARCH);
  url.searchParams.set("q", query.q);
  url.searchParams.set("media_type", "image");
  url.searchParams.set("page", String(page));
  if (query.center) url.searchParams.set("center", query.center);
  return url.toString();
}

export async function fetchArchive(key: ArchiveQueryKey): Promise<FetchOutcome<MarsPhoto[]>> {
  "use cache";
  cacheTag("nasa-library", `archive-${key}`);
  const query = ARCHIVE_QUERIES[key];
  try {
    const raw = await fetchJson<RawLibrarySearch>(libraryUrl(key));
    cacheLife("days");
    return {
      ok: true,
      data: normalizeLibrarySearch(raw, {
        mustMatch: [...query.mustMatch],
        exclude: [...query.exclude],
        rover: query.rover,
      }),
    };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, reason: describeError(error) };
  }
}
