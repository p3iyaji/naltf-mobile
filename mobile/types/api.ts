/** Common API response wrapper */
export interface ApiResponse<T = unknown> {
  status?: boolean;
  success?: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

/** Auth */
export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuthData {
  user: User;
  token: string;
  token_type: string;
  expires_in?: number;
}

/** Category */
export interface Category {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  resources_count?: number;
}

/** Resource */
export interface Resource {
  id: number;
  title: string;
  slug?: string;
  category_id?: number;
  authors?: string;
  authors_affiliation?: string;
  publisher?: string;
  date_of_publication?: string;
  year_of_publication?: number | string;
  issn_isbn_doi?: string;
  edition?: string;
  volume?: string;
  issue?: string;
  abstract?: string;
  references?: string;
  tags?: string | string[];
  pages?: string;
  cover_image?: string | null;
  is_restricted?: boolean;
  view_count?: number;
  file?: string;
  file_accessible?: boolean;
  can_fetch_file?: boolean;
  file_available?: boolean;
}

/** FAQ */
export interface Faq {
  id: number;
  question: string;
  answer: string;
  order?: number;
}

/** Bill Tracker */
export interface Bill {
  id: string;
  number?: string;
  title: string;
  summary?: string;
  introduced?: string;
  status?: string;
  lastUpdated?: string;
  tags?: string[];
  sponsorName?: string;
  sponsorExternalId?: string;
  source?: string;
  firstReading?: string;
  secondReading?: string;
  thirdReading?: string;
  dateReportLaid?: string;
  billFile?: string;
  externalId?: string;
}

export interface Member {
  id: string;
  assemblyId?: string;
  name: string;
  party?: string;
  district?: string;
  state?: string;
  constituency?: string;
  chamber?: string;
  position?: string;
  gender?: string;
  isActive?: boolean;
  biography?: string;
  email?: string;
  phone?: string;
  imageUrl?: string;
}

export interface Assembly {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string | null;
  status?: string;
}

/** Promotional ad (managed in admin dashboard) */
export interface AppPromoAd {
  id: number;
  title: string;
  body?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
}

/** Upcoming event (managed in admin dashboard) */
export interface AppUpcomingEvent {
  id: number;
  title: string;
  description?: string | null;
  image_url?: string | null;
  location?: string | null;
  event_starts_at: string;
  event_ends_at?: string | null;
  link_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

/** IDs of upcoming events the current user has registered for (from my-registrations API). */
export interface MyEventRegistrationsPayload {
  event_ids: number[];
}

/** News (WordPress post) */
export interface NewsPost {
  id: number;
  type?: string;
  title: string;
  excerpt?: string;
  content?: string;
  slug?: string;
  link?: string;
  date?: string;
  modified?: string;
  author?: string;
  featured_image?: string | null;
  categories?: unknown[];
  tags?: unknown[];
}

/** Search */
export interface SearchResults {
  categories: Category[];
  resources: Resource[];
  faqs: Faq[];
  bill_tracker?: {
    bills: Bill[];
    members: Member[];
    assemblies: Assembly[];
  };
  wordpress?: {
    news: NewsPost[];
    pages?: NewsPost[];
  };
}

/** Embedded biblio when requesting `x-koha-embed: biblio` on public items. */
export interface PhysicalLibraryBiblio {
  biblio_id?: number;
  title?: string | null;
  subtitle?: string | null;
  author?: string | null;
  publisher?: string | null;
  publication_place?: string | null;
  publication_year?: number | null;
  copyright_date?: number | null;
  isbn?: string | null;
  issn?: string | null;
  pages?: string | null;
  series_title?: string | null;
  edition_statement?: string | null;
  medium?: string | null;
  abstract?: string | null;
  notes?: string | null;
}

/** Physical library catalog item (Koha / public items API). */
export interface PhysicalLibraryCatalogItem {
  item_id?: number;
  biblio_id?: number;
  biblio?: PhysicalLibraryBiblio | null;
  callnumber?: string | null;
  external_id?: string | null;
  copy_number?: string | null;
  item_type_id?: string | null;
  effective_item_type_id?: string | null;
  holding_library_id?: string | null;
  home_library_id?: string | null;
  location?: string | null;
  acquisition_date?: string | null;
  public_notes?: string | null;
  checked_out_date?: string | null;
}

export interface SearchFiltersApplied {
  year: number | null;
  month: number | null;
  category_id: number | null;
}

export interface SearchResponse {
  success: boolean;
  query: string;
  type?: string;
  results: SearchResults;
  total_count: number;
  counts?: Record<string, number>;
  filters?: SearchFiltersApplied;
}
