# NASS Mobile API Project Features and Functionality

This document summarizes the implemented features across the backend API, admin web panel, and mobile app.

## 1) Platform Overview

- Backend API built with Laravel, exposing versioned routes under `/api/v1`.
- Admin web portal under `/admin` for content and registration management.
- Mobile app built with Expo React Native (TypeScript), consuming the Laravel API plus external content providers.
- Multi-source content aggregation from:
  - NASS library service data (resources, categories, FAQs, auth/profile, reading list),
  - BillTracker service (bills, members, assemblies),
  - WordPress service (news/posts/pages),
  - Koha public items API for physical library holdings preview.

## 2) Authentication and User Account

### API endpoints

- `POST /api/v1/register`
- `POST /api/v1/login`
- `POST /api/v1/token/refresh`
- `GET /api/v1/profile`
- `PUT /api/v1/profile`
- `POST /api/v1/logout`

### Behavior

- Token-based authentication for protected mobile features.
- Profile retrieval and update support.
- Token refresh flow for session continuity.

## 3) E-Library Content (API)

### Categories

- `GET /api/v1/categories`
- `GET /api/v1/categories/{id}`

### Resources

- `GET /api/v1/resources`
- `GET /api/v1/resources/{id}`
- `GET /api/v1/resources/{id}/file`

### Resource access model

- Public and authenticated resource retrieval.
- Authentication-aware file exposure for restricted content.
- File endpoint enforces auth for restricted resources.

### Reading List

- `GET /api/v1/my-reading-list`
- `POST /api/v1/resources/{id}/reading-list`
- `DELETE /api/v1/resources/{id}/reading-list`

### FAQs

- `GET /api/v1/faqs`
- `GET /api/v1/faqs/{id}`

## 4) Physical Library Visit and Materials

### Visit registration API

- `POST /api/v1/library-visit-registrations`
- Captures personal details, contact info, nationality/state of origin, and optional government ID upload.
- Stores uploaded ID documents in public storage.
- Returns:
  - internal `id`,
  - user-facing `registration_number` (formatted as `LVR-XXXXXX`),
  - `next_steps` guidance lines.

### Mobile physical library visit screen

- Collapsible registration form (toggle expand/collapse).
- In-screen success notification flow:
  - detailed alert with registration number and next steps,
  - local device notification (via `expo-notifications`) when available.
- Materials section positioned below the form.
- Materials fetched from Koha public items API with headers:
  - `Accept: application/json`
  - `x-koha-embed: biblio`
- Rich material cards showing relevant bibliographic + holdings details:
  - title/subtitle/author,
  - publication metadata,
  - ISBN/ISSN/pages/series (when present),
  - call number/barcode/copy/library/location,
  - acquisition/availability/notes.
- Materials search:
  - local text filtering over loaded holdings,
  - barcode-style server lookup via `external_id`,
  - deduped merge of lookup hits into list.

## 5) Promotional Ads and Upcoming Events

### Public API

- `GET /api/v1/ads`
  - serves active ads ordered by sort order.
- `GET /api/v1/upcoming-events`
  - serves active upcoming events ordered by event date and sort order.

### Event registration API

- `GET /api/v1/upcoming-events/my-registrations`
  - returns event IDs user already registered for (by resolved/normalized email).
- `POST /api/v1/upcoming-events/{event}/register`
  - supports authenticated users (auto identity resolution) and guest fallback payload,
  - prevents duplicate registration for same event/email,
  - returns registration confirmation payload.

## 6) Bill Tracker API Features

Routes under `GET /api/v1/billtracker/...`:

- Bills:
  - `/bills`
  - `/bills/{id}`
  - `/bills/status/{status}`
  - `/bills/sponsor`
- Members:
  - `/members`
  - `/members/state/{state}`
  - `/members/party/{party}`
  - `/members/chamber/{chamber}`
  - `/members/{id}`
- Assemblies:
  - `/assemblies`
  - `/assemblies/{id}`
  - `/assemblies/active`

Service logic supports pagination-aware retrieval and resilient normalization for upstream variability.

## 7) WordPress Content API Features

Routes under `GET /api/v1/wordpress/...`:

- News/posts:
  - `/news` (latest news)
  - `/posts`
  - `/posts/{id}`
- Pages:
  - `/pages`
  - `/pages/{id}`

## 8) Search Features (API)

### Advanced search

- `GET /api/v1/search`
- Searches across:
  - categories, resources, FAQs,
  - bill tracker bills/members/assemblies,
  - WordPress news/pages.
- Supports scoped `type` values (for example: `all`, `library`, `billtracker`, etc.).
- Supports date/category refinement (`year`, `month`, `category_id`) with data-source-aware filtering rules.
- Returns grouped results, per-section counts, filters, and total count.

### Unified search

- `GET /api/v1/search/unified`
- Returns normalized cross-source result rows with relevance scoring and source metadata.

### Latest news helper

- `GET /api/v1/news/latest`

## 9) Admin Web Portal (`/admin`)

### Access and security

- Admin login/logout with session auth.
- `admin.web` middleware gate requiring `is_admin`.
- Non-admin users are denied dashboard access even with valid credentials.

### Dashboard

- Overview tiles/counts for:
  - ads,
  - events,
  - physical library visit registrations.

### Ads management

- CRUD for ads.
- Active status, scheduling window (`starts_at`, `ends_at`), ordering, links.
- Image handling:
  - upload and managed storage cleanup,
  - optional manual URL support.

### Events management

- CRUD for upcoming events.
- Event metadata editing (title, description, location, dates, links, order, active status).
- Event image management with managed storage cleanup.
- View paginated registrants per event.

### Library visit registration management

- List, edit, update, delete physical visit registrations.
- Replace/remove uploaded government ID documents.
- Pagination and latest-first ordering.

## 10) Mobile App Functionality

### Navigation architecture

- Main tabs:
  - Latest News,
  - E-Library,
  - Bill Tracker,
  - More.
- Additional stack routes for details and tools:
  - News detail,
  - Search,
  - FAQs,
  - Privacy policy,
  - Profile,
  - Bill tracker entity detail screens,
  - E-library category/resource detail and resource preview,
  - Physical library visit.

### Latest News tab

- Pulls latest posts, active ads, and upcoming events.
- Displays featured slider for ads/events.
- In-flow event registration modal.
- Auth-aware retrieval of user event registrations.
- Pull-to-refresh and detail navigation.

### E-Library tab

- Entry cards for:
  - physical library visit,
  - categories,
  - resources,
  - reading list.
- Scoped search launch.

### Bill Tracker tab

- Quick entry to bills, members, and assemblies.
- Scoped advanced search entry for bill tracker.

### More tab

- Quick links to:
  - physical visit,
  - search,
  - FAQs,
  - privacy policy,
  - profile.

### Search UX

- Local reusable search bar component.
- Global and scope-based search routing.
- Advanced search screen consuming backend search endpoints.

### Privacy and profile

- In-app privacy policy screen with structured sections.
- Profile screen for account information and sign-out flow.

## 11) Integrations and External Services

- NASS library upstream API (resources/categories/faqs/auth/profile/reading-list).
- BillTracker upstream API (bills/members/assemblies).
- WordPress content API (news/posts/pages).
- Koha public items API (`/api/v1/public/items`) for physical materials preview.

## 12) Data and Storage

- Database-backed models for:
  - ads,
  - upcoming events,
  - event registrations,
  - library visit registrations,
  - admin-capable users (`is_admin` support).
- Public storage usage for:
  - ad images,
  - event images,
  - uploaded library visit ID documents.

## 13) Developer and Build Artifacts

- Mobile build and test guidance in `mobile/docs/BUILD_AND_TEST.md`.
- OpenAPI artifacts present (`developerApi.openapi.yaml`, `billtracker-api.openapi.yaml`).
- Expo app config supports:
  - build profiles and native assets,
  - bundled icon fonts,
  - notification plugin setup.

---

If desired, this document can be split next into:

- "Current features" vs "Planned features",
- endpoint-level request/response contracts,
- and role-based capability matrix (Public, Authenticated User, Admin).
