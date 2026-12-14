import { api } from "../client";
import type { SearchResponse } from "@/types/api";

export type AdvancedSearchType =
  | "all"
  | "library"
  | "billtracker"
  | "categories"
  | "resources"
  | "faqs"
  | "bills"
  | "members"
  | "assemblies"
  | "news"
  | "pages"
  | "wordpress";

export const searchApi = {
  advanced: (params: {
    q?: string;
    type?: AdvancedSearchType;
    /** Publication / post / bill milestone year (server-side filter) */
    year?: number | string;
    /** 1–12, combined with year when both set; month-only filters dated items with that calendar month */
    month?: number | string;
    /** Nass library category — limits resources when set */
    category_id?: number | string;
  }) =>
    api.get<SearchResponse>("/search", {
      params: Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
      ) as Record<string, string>,
    }),
};
