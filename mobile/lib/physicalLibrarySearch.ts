import type { PhysicalLibraryCatalogItem } from "@/types/api";

function catalogItemKey(it: PhysicalLibraryCatalogItem): string {
  if (it.item_id != null) {
    return `item:${it.item_id}`;
  }
  if (it.external_id) {
    return `ext:${it.external_id}`;
  }
  if (it.biblio_id != null) {
    return `bib:${it.biblio_id}`;
  }
  return "";
}

/** Merge server results, avoiding duplicates (new matches first). */
export function mergePhysicalLibraryItems(
  base: PhysicalLibraryCatalogItem[],
  extra: PhysicalLibraryCatalogItem[],
): PhysicalLibraryCatalogItem[] {
  const seen = new Set<string>();
  const out: PhysicalLibraryCatalogItem[] = [];
  for (const it of extra) {
    const k = catalogItemKey(it);
    if (k && !seen.has(k)) {
      seen.add(k);
      out.push(it);
    }
  }
  for (const it of base) {
    const k = catalogItemKey(it);
    if (k && !seen.has(k)) {
      seen.add(k);
      out.push(it);
    }
  }
  return out;
}

function haystackForItem(it: PhysicalLibraryCatalogItem): string {
  const b = it.biblio;
  const parts: (string | number | null | undefined)[] = [
    b?.title,
    b?.subtitle,
    b?.author,
    b?.publisher,
    b?.publication_place,
    b?.isbn,
    b?.issn,
    b?.series_title,
    b?.notes,
    b?.pages,
    b?.edition_statement,
    b?.medium,
    it.callnumber,
    it.external_id,
    it.copy_number,
    it.location,
    it.public_notes,
    it.effective_item_type_id,
    it.item_type_id,
    it.holding_library_id,
    it.home_library_id,
    it.biblio_id,
    it.item_id,
  ];
  return parts
    .filter((p) => p != null && String(p).trim() !== "")
    .map((p) => String(p).toLowerCase())
    .join(" ");
}

export function physicalLibraryItemMatchesQuery(it: PhysicalLibraryCatalogItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return haystackForItem(it).includes(needle);
}

/** Barcode-style tokens (Koha external_id) — server lookup via `external_id` query param. */
export function looksLikePhysicalLibraryBarcodeQuery(q: string): boolean {
  const t = q.trim();
  if (t.length < 3 || t.length > 64) {
    return false;
  }
  if (/\s/.test(t)) {
    return false;
  }
  return /^[\dA-Za-z][\dA-Za-z._-]*$/.test(t);
}
