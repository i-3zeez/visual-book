import { prepare, type PreparedEntry, type SearchEntry } from "@/lib/search";

/** فهرس البحث يُحمَّل مرة واحدة في الجلسة ويُشارك بين نافذة الترويسة وخانة الرئيسية */
let indexPromise: Promise<PreparedEntry[]> | null = null;
export function loadSearchIndex() {
  indexPromise ??= fetch("/search-index.json")
    .then((r) => (r.ok ? (r.json() as Promise<SearchEntry[]>) : Promise.reject(r.status)))
    .then(prepare)
    .catch((e) => { indexPromise = null; throw e; });
  return indexPromise;
}
