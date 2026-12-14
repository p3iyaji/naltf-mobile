<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class BillTrackerService
{
    protected $baseUrl;

    protected $apiKey;

    public function __construct()
    {
        // Initialize properties in constructor, not as default values
        $this->baseUrl = 'https://billtracker.naltf.gov.ng/api/v1';
        $this->apiKey = config('services.billtracker.api_key');
    }

    /**
     * Fetch data from BillTracker API (cached 5 minutes for successful responses only).
     * Bill lists use {@see fetchDataFresh} instead to avoid caching very large JSON.
     */
    public function fetchData(array $resources, array $filters = [], array $pagination = [])
    {
        $cacheKey = $this->generateCacheKey($resources, $filters, $pagination);

        $cached = Cache::get($cacheKey);
        if (is_array($cached) && (($cached['success'] ?? false) === true)) {
            return $cached;
        }

        $result = $this->executeBillTrackerRequest($resources, $filters, $pagination);
        if (is_array($result) && (($result['success'] ?? false) === true)) {
            Cache::put($cacheKey, $result, 300);
        }

        return $result;
    }

    /**
     * Same HTTP call as {@see fetchData} but never cached — used for bills (large payloads) and
     * when resolving a single member so empty/stale cache entries cannot block lookup.
     */
    public function fetchDataFresh(array $resources, array $filters = [], array $pagination = []): array
    {
        return $this->executeBillTrackerRequest($resources, $filters, $pagination);
    }

    /**
     * @return array<string, mixed>
     */
    private function executeBillTrackerRequest(array $resources, array $filters = [], array $pagination = []): array
    {
        try {
            $payload = [
                'resources' => $resources,
            ];

            if (! empty($filters)) {
                $payload['filters'] = $filters;
            }

            if (! empty($pagination) && (isset($pagination['limit']) || isset($pagination['page']))) {
                $paginationObj = [];
                if (isset($pagination['limit']) && is_numeric($pagination['limit'])) {
                    $paginationObj['limit'] = (int) $pagination['limit'];
                }
                if (isset($pagination['page']) && is_numeric($pagination['page'])) {
                    $paginationObj['page'] = (int) $pagination['page'];
                }
                if (! empty($paginationObj)) {
                    $payload['pagination'] = $paginationObj;
                }
            }

            $payloadJson = json_encode($payload) ?: '{}';
            Log::info('BillTracker API Request', [
                'url' => $this->baseUrl.'/data',
                'api_key' => substr((string) $this->apiKey, 0, 10).'...',
                'payload_preview' => strlen($payloadJson) > 2000 ? substr($payloadJson, 0, 2000).'…' : $payloadJson,
            ]);
            unset($payloadJson);

            $response = Http::withHeaders([
                'Authorization' => 'Bearer '.$this->apiKey,
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
            ])->post($this->baseUrl.'/data', $payload);

            // Never call $response->body() on success — that duplicates the entire JSON in memory (often 50MB+).
            Log::info('BillTracker API Raw Response', [
                'status' => $response->status(),
                'successful' => $response->successful(),
            ]);

            if ($response->successful()) {
                return $response->json();
            }

            $errBody = $response->body();
            Log::warning('BillTracker API error', [
                'status' => $response->status(),
                'body_preview' => strlen($errBody) > 2000 ? substr($errBody, 0, 2000).'…' : $errBody,
            ]);
            unset($errBody);

            return [
                'success' => false,
                'error' => [
                    'code' => 'API_ERROR',
                    'message' => 'BillTracker API returned error: '.$response->status(),
                ],
            ];
        } catch (\Exception $e) {
            Log::error('BillTracker API exception', [
                'error' => $e->getMessage(),
                'trace' => substr($e->getTraceAsString(), 0, 6000),
            ]);

            return [
                'success' => false,
                'error' => [
                    'code' => 'SERVICE_UNAVAILABLE',
                    'message' => 'BillTracker service is temporarily unavailable: '.$e->getMessage(),
                ],
            ];
        }
    }

    /**
     * Fetch bills with optional filters
     */
    public function getBills(array $filters = [], array $pagination = [])
    {
        $pagination = $this->resolveBillTrackerPagination($pagination);

        $filtersNonEmpty = ! empty($filters);
        if (! $filtersNonEmpty) {
            // No filters -> just return everything.
            $response = $this->fetchDataFresh(['bills'], [], $pagination);

            return $this->extractListFromResponse($response, 'bills');
        }

        // The upstream BillTracker API applies `status` filtering only when sent as:
        // payload.filters = { bills: { status: <value> } }
        // When we send status unwrapped, it is ignored and returns the unfiltered set.
        $status = $filters['status'] ?? null;

        if (is_string($status) && $status !== '') {
            set_time_limit(90);

            // "Awaiting 2nd Reading" often makes upstream return an unfiltered mega-list or nothing — skip remote merge.
            if ($status === 'Awaiting 2nd Reading') {
                $filtered = $this->scanBillsForLocalStatus($status, $pagination);
            } else {
                $remote = $this->fetchBillsByRemoteStatusVariants($status, $pagination);
                if ($remote !== []) {
                    $filtered = $remote;
                } else {
                    $filtered = $this->scanBillsForLocalStatus($status, $pagination);
                }
            }

            $source = $filters['source'] ?? null;
            if (is_string($source) && trim($source) !== '' && strcasecmp(trim($source), 'all') !== 0) {
                $needle = strtolower(trim($source));

                return array_values(array_filter($filtered, function ($bill) use ($needle) {
                    if (! is_array($bill)) {
                        return false;
                    }
                    $src = strtolower(trim((string) ($bill['source'] ?? $bill['Source'] ?? '')));

                    return $src === $needle || str_contains($src, $needle);
                }));
            }

            return $filtered;
        }

        // For non-status filters (or unknown filter keys), try unwrapped first.
        // Note: upstream `source` filter appears to be ignored, but unwrapped calls
        // still return a valid (unfiltered) list, so this is safe.
        $response = $this->fetchDataFresh(['bills'], $filters, $pagination);
        $bills = $this->extractListFromResponse($response, 'bills');

        if (empty($bills)) {
            // Fallback: nested filters under "bills".
            $nestedFiltersPayload = ['bills' => $filters];
            $response2 = $this->fetchDataFresh(['bills'], $nestedFiltersPayload, $pagination);

            return $this->extractListFromResponse($response2, 'bills');
        }

        return $bills;
    }

    /**
     * BillTracker upstream commonly returns no rows when pagination is completely omitted.
     *
     * @param  array<string, mixed>  $pagination
     * @return array<string, mixed>
     */
    private function resolveBillTrackerPagination(array $pagination): array
    {
        if ($pagination === []) {
            return ['limit' => 500, 'page' => 1];
        }
        if (! isset($pagination['limit'])) {
            $pagination['limit'] = 500;
        }
        if (! isset($pagination['page'])) {
            $pagination['page'] = 1;
        }

        return $pagination;
    }

    /**
     * Upstream-filtered bills for known status spellings (deduped). Empty if API ignores or mismatches.
     *
     * @param  array<string, mixed>  $pagination
     * @return array<int, array<string, mixed>>
     */
    private function fetchBillsByRemoteStatusVariants(string $status, array $pagination): array
    {
        $statusValues = match ($status) {
            'Awaiting Committee Report' => [
                'Awaiting Committee Report',
                'Awaiting Cmtt Report',
                'Awaiting Cmtt report',
            ],
            'Awaiting 2nd Reading' => [
                'Awaiting 2nd Reading',
                'Awaiting Second Reading',
                '2nd Reading',
                'Second Reading',
            ],
            default => [$status],
        };

        $merged = [];
        $seen = [];
        $probePagination = [
            'limit' => min(150, max(50, (int) ($pagination['limit'] ?? 150))),
            'page' => 1,
        ];

        foreach ($statusValues as $statusValue) {
            $response = $this->fetchDataFresh(['bills'], ['bills' => ['status' => $statusValue]], $probePagination);
            $list = $this->extractListFromResponse($response, 'bills');
            unset($response);
            foreach ($list as $bill) {
                if (! is_array($bill)) {
                    continue;
                }
                $key = $bill['id'] ?? $bill['number'] ?? $bill['externalId'] ?? null;
                $key = $key !== null ? (string) $key : null;
                if ($key !== null) {
                    if (isset($seen[$key])) {
                        continue;
                    }
                    $seen[$key] = true;
                }
                $merged[] = $bill;
            }
            unset($list);
        }

        return array_slice($merged, 0, 400);
    }

    /**
     * Walk unfiltered pages and collect rows matching the UI status (bounded list, one page in memory at a time).
     *
     * @param  array<string, mixed>  $pagination
     * @return array<int, array<string, mixed>>
     */
    private function scanBillsForLocalStatus(string $status, array $pagination): array
    {
        $label = strtolower(trim($status));
        $maxResults = min(400, max(80, (int) ($pagination['limit'] ?? 300) + 80));
        $pageSize = min(120, max(60, (int) ($pagination['limit'] ?? 120)));
        $maxPages = 8;
        $seen = [];
        $out = [];

        for ($page = 1; $page <= $maxPages && count($out) < $maxResults; $page++) {
            $response = $this->fetchDataFresh(['bills'], [], ['limit' => $pageSize, 'page' => $page]);
            if (! isset($response['success']) || $response['success'] !== true) {
                unset($response);

                break;
            }
            $chunk = $this->extractListFromResponse($response, 'bills');
            if (! is_array($chunk) || $chunk === []) {
                unset($response, $chunk);

                break;
            }
            $chunkLen = count($chunk);
            foreach ($chunk as $bill) {
                if (! is_array($bill)) {
                    continue;
                }
                $hay = $this->billStatusHaystack($bill);
                if ($hay === '' || ! $this->billHaystackMatchesUiLabel($hay, $label)) {
                    continue;
                }
                $key = $bill['id'] ?? $bill['number'] ?? $bill['externalId'] ?? null;
                $key = $key !== null ? (string) $key : null;
                if ($key !== null) {
                    if (isset($seen[$key])) {
                        continue;
                    }
                    $seen[$key] = true;
                }
                $out[] = $bill;
                if (count($out) >= $maxResults) {
                    return array_values($out);
                }
            }
            unset($chunk, $response);
            if ($chunkLen < $pageSize) {
                break;
            }
        }

        return array_values($out);
    }

    /**
     * Build a single lowercase string from fields that often carry stage / status wording.
     *
     * @param  array<string, mixed>  $bill
     */
    private function billStatusHaystack(array $bill): string
    {
        $keys = [
            'status', 'billStatus', 'BillStatus', 'bill_status',
            'state', 'stage', 'billStage', 'readingStage', 'currentStatus', 'progress',
        ];
        $parts = [];
        $cap = 140;
        foreach (['title', 'Title', 'number', 'Number'] as $k) {
            $v = $bill[$k] ?? null;
            if (is_string($v) && $v !== '') {
                $parts[] = substr(strip_tags($v), 0, $cap);
            }
        }
        foreach ($keys as $k) {
            $v = $bill[$k] ?? null;
            if ($v === null || $v === '') {
                continue;
            }
            if (is_scalar($v)) {
                $parts[] = substr(strip_tags((string) $v), 0, $cap);
            }
        }
        $desc = $bill['description'] ?? $bill['summary'] ?? null;
        if (is_string($desc) && $desc !== '') {
            $parts[] = substr(strip_tags($desc), 0, $cap);
        }
        $merged = strtolower(implode(' ', $parts));

        return substr(preg_replace('/\s+/', ' ', trim(strip_tags($merged))), 0, 2000);
    }

    private function billHaystackMatchesUiLabel(string $hay, string $uiNorm): bool
    {
        if ($hay === $uiNorm) {
            return true;
        }
        if ($uiNorm !== '' && str_contains($hay, $uiNorm)) {
            return true;
        }

        return match ($uiNorm) {
            'passed' => (bool) preg_match('/\b(passed|pass|assented)\b/i', $hay),
            'withdrawn' => str_contains($hay, 'withdraw'),
            'awaiting 2nd reading' => (bool) preg_match(
                '/(awaiting|pending).{0,24}2\s*(nd|d|rd).{0,16}(read|reading|rdng)'
                .'|2\s*(nd|d|rd).{0,12}(read|reading|rdng)'
                .'|second.{0,16}(read|reading|rdng)'
                .'|\b2nd\b.{0,16}\bread'
                .'|\bread(ing)?\b.{0,16}\b(2nd|second)\b/i',
                $hay
            )
                || str_contains($hay, '2nd read')
                || str_contains($hay, 'second read'),
            'awaiting committee report' => (str_contains($hay, 'committee') && str_contains($hay, 'report'))
                || str_contains($hay, 'cmtt')
                || str_contains($hay, 'committee report'),
            default => str_contains($hay, $uiNorm),
        };
    }

    /**
     * Fetch members with optional filters
     */
    public function getMembers(array $filters = [], array $pagination = [])
    {
        $activeFilters = array_filter(
            $filters,
            static fn ($v) => $v !== null && $v !== '' && (! is_array($v) || $v !== [])
        );

        // Upstream API often ignores combined filters; fetch once and refine locally.
        if (count($activeFilters) > 1) {
            $fetchPagination = array_merge($pagination, [
                'limit' => max((int) ($pagination['limit'] ?? 0), 5000),
            ]);
            $response = $this->fetchData(['members'], [], $fetchPagination);

            if (! isset($response['success']) || $response['success'] !== true) {
                return [];
            }

            $list = array_values($this->extractListFromResponse($response, 'members'));
            $filtered = $this->filterMembersLocally($list, $filters);

            $page = max(1, (int) ($pagination['page'] ?? 1));
            $limit = isset($pagination['limit']) ? (int) $pagination['limit'] : 0;
            if ($limit > 0) {
                return array_values(array_slice($filtered, ($page - 1) * $limit, $limit));
            }

            return $filtered;
        }

        $filtersPayload = ! empty($activeFilters) ? ['members' => $filters] : [];
        $response = $this->fetchData(['members'], $filtersPayload, $pagination);

        if (! isset($response['success']) || $response['success'] !== true) {
            return [];
        }

        return array_values($this->extractListFromResponse($response, 'members'));
    }

    /**
     * Apply member filters in-process (party, state, chamber, gender, name, isActive).
     */
    private function filterMembersLocally(array $members, array $filters): array
    {
        $activeFilters = array_filter(
            $filters,
            static fn ($v) => $v !== null && $v !== '' && (! is_array($v) || $v !== [])
        );

        if ($activeFilters === []) {
            return $members;
        }

        return array_values(array_filter($members, function ($m) use ($activeFilters) {
            if (! is_array($m)) {
                return false;
            }

            foreach ($activeFilters as $key => $expected) {
                $memberVal = $this->pickMemberField($m, (string) $key);
                if ($memberVal === null) {
                    return false;
                }

                if ($key === 'name') {
                    if (! str_contains(strtolower((string) $memberVal), strtolower(trim((string) $expected)))) {
                        return false;
                    }

                    continue;
                }

                if ($key === 'isActive') {
                    $want = filter_var($expected, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                    $have = filter_var($memberVal, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                    if ($want !== null && $have !== null && $want !== $have) {
                        return false;
                    }
                    if ($want === null && (string) $memberVal !== (string) $expected) {
                        return false;
                    }

                    continue;
                }

                if ($key === 'id') {
                    if ((string) $memberVal !== (string) $expected) {
                        return false;
                    }

                    continue;
                }

                $exp = strtolower(trim((string) $expected));
                $act = strtolower(trim((string) $memberVal));
                if ($exp === '' || $act === '') {
                    return false;
                }
                if ($act !== $exp && ! str_contains($act, $exp) && ! str_contains($exp, $act)) {
                    return false;
                }
            }

            return true;
        }));
    }

    /**
     * Resolve a member attribute including common upstream key variants.
     */
    private function pickMemberField(array $m, string $key): mixed
    {
        if (array_key_exists($key, $m) && $m[$key] !== null && $m[$key] !== '') {
            return $m[$key];
        }

        $map = [
            'id' => ['externalId', 'external_id', '_id', 'memberId', 'member_id'],
            'party' => ['Party', 'party_name', 'partyName'],
            'state' => ['State'],
            'chamber' => ['Chamber'],
            'name' => ['fullName', 'full_name', 'Name'],
            'gender' => ['Gender'],
            'isActive' => ['active', 'is_active'],
        ];

        foreach ($map[$key] ?? [] as $alt) {
            if (isset($m[$alt]) && $m[$alt] !== null && $m[$alt] !== '') {
                return $m[$alt];
            }
        }

        return null;
    }

    /**
     * Fetch assemblies with optional filters
     */
    public function getAssemblies(array $filters = [], array $pagination = [])
    {
        $filtersPayload = ! empty($filters) ? ['assemblies' => $filters] : [];
        $response = $this->fetchData(['assemblies'], $filtersPayload, $pagination);

        if (! isset($response['success']) || $response['success'] !== true) {
            return [];
        }

        return $this->extractListFromResponse($response, 'assemblies');
    }

    /**
     * Get a single bill by ID
     */
    public function getBillById($id)
    {
        $bills = $this->getBills(['id' => $id]);

        return $bills[0] ?? null;
    }

    /**
     * Get a single member by ID
     */
    public function getMemberById($id)
    {
        $idStr = (string) $id;

        // Prefer filtered list, then scan — upstream may return the full list when id filter is ignored.
        foreach ([$this->getMembers(['id' => $id]), $this->getMembers([], ['limit' => 10000, 'page' => 1])] as $list) {
            foreach ($list as $m) {
                if (is_array($m) && $this->memberArrayMatchesId($m, $idStr)) {
                    return $this->unwrapMemberRecord($m);
                }
            }
        }

        // Bypass 5‑minute cache: stale/empty cached member lists would otherwise make every lookup miss.
        $fresh = $this->fetchDataFresh(['members'], [], ['limit' => 20000, 'page' => 1]);
        foreach (array_values($this->extractListFromResponse($fresh, 'members')) as $m) {
            if (is_array($m) && $this->memberArrayMatchesId($m, $idStr)) {
                return $this->unwrapMemberRecord($m);
            }
        }

        return null;
    }

    /**
     * If upstream nests the member under `member`, return the inner array for a consistent API shape.
     *
     * @param  array<string, mixed>  $m
     * @return array<string, mixed>
     */
    private function unwrapMemberRecord(array $m): array
    {
        foreach (['member', 'Member'] as $key) {
            if (isset($m[$key]) && is_array($m[$key])) {
                return $m[$key];
            }
        }

        return $m;
    }

    /**
     * @param  array<string, mixed>  $m
     */
    private function memberArrayMatchesId(array $m, string $idStr, int $depth = 0): bool
    {
        if ($depth > 5) {
            return false;
        }

        $expected = trim((string) $idStr);

        foreach (['id', 'externalId', 'external_id', '_id', 'memberId', 'member_id', 'personId', 'person_id', 'uuid', 'UUID', 'memberUuid'] as $k) {
            if (! isset($m[$k]) || $m[$k] === null || $m[$k] === '') {
                continue;
            }
            $got = trim((string) $m[$k]);
            if ($got === $expected) {
                return true;
            }
            if ($expected !== '' && $got !== '' && is_numeric($expected) && is_numeric($got) && (int) $expected === (int) $got) {
                return true;
            }
        }

        foreach (['member', 'Member', 'attributes', 'data'] as $nested) {
            if (isset($m[$nested]) && is_array($m[$nested])) {
                if ($this->memberArrayMatchesId($m[$nested], $expected, $depth + 1)) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Get a single assembly by ID
     */
    public function getAssemblyById($id)
    {
        $assemblies = $this->getAssemblies(['id' => $id]);

        return $assemblies[0] ?? null;
    }

    /**
     * Generate cache key based on request parameters
     */
    private function generateCacheKey(array $resources, array $filters, array $pagination)
    {
        return 'billtracker_'.md5(json_encode([
            'resources' => $resources,
            'filters' => $filters,
            'pagination' => $pagination,
        ]));
    }

    /**
     * Normalize BillTracker external API response into a list array.
     *
     * External API can return different shapes depending on whether filters/pagination are applied, e.g:
     * - data: [ ...items ]
     * - data: { bills/members/assemblies: [ ... ] }
     * - data: { data: [ ...items ] }
     * - data: { data: { bills/members/assemblies: [ ... ] } }
     */
    private function extractListFromResponse(array $response, string $pluralKey): array
    {
        if (! isset($response['success']) || $response['success'] !== true) {
            return [];
        }

        $data = $response['data'] ?? null;
        if (! is_array($data)) {
            return [];
        }

        // data: { pluralKey: [...] }
        if (isset($data[$pluralKey]) && is_array($data[$pluralKey])) {
            return $data[$pluralKey];
        }

        // Same list under a different key casing (e.g. "Bills" vs "bills").
        foreach ($data as $k => $v) {
            if (! is_string($k) || ! is_array($v) || ! $this->isListArray($v)) {
                continue;
            }
            if (strcasecmp($k, $pluralKey) === 0) {
                return $v;
            }
        }

        // data: { data: { pluralKey: [...] } }
        if (isset($data['data']) && is_array($data['data'])) {
            $inner = $data['data'];
            if (isset($inner[$pluralKey]) && is_array($inner[$pluralKey])) {
                return $inner[$pluralKey];
            }
            // data: { data: [...] }
            if ($this->isListArray($inner)) {
                return $inner;
            }
        }

        // data: [...]
        if ($this->isListArray($data)) {
            return $data;
        }

        return [];
    }

    private function isListArray(array $arr): bool
    {
        // True for arrays like [0=>...,1=>...] even when empty.
        if ($arr === []) {
            return true;
        }

        return array_keys($arr) === range(0, count($arr) - 1);
    }
}
