# Kitaab Backoffice

Admin dashboard for Kitaab. React 19, TypeScript, Vite, CSS modules.

```bash
npm install
npm run dev      # dev server; /api is proxied to https://api.kitaab.me
npm run build
```

Pages: **Visitors** (visitors, messages, emails), **Users**, **Deeds**, **Scales**, **Records**.

## API

Base URL: `https://api.kitaab.me` (the dev server proxies `/api` to it).
All calls except login need `Authorization: Bearer $TOKEN`.

```bash
BASE=https://api.kitaab.me
TOKEN=$(curl -s -X POST $BASE/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"<email>","password":"<password>","anonymous_id":"admin_backoffice"}' | jq -r .access_token)
```

Filters in every table apply to the **current page only** (no filter API yet). Pagination uses the server `total`.

### Live endpoints (used today)

**Visitors**
```bash
curl "$BASE/visitors/analytics?type=summary"                          -H "Authorization: Bearer $TOKEN"
curl "$BASE/visitors/analytics?type=visitors_table&page=1&limit=10"   -H "Authorization: Bearer $TOKEN"
curl "$BASE/visitors/analytics?type=visitor_messages_table&page=1&limit=10" -H "Authorization: Bearer $TOKEN"
curl "$BASE/visitors/analytics?type=visitor_emails_table&page=1&limit=10"   -H "Authorization: Bearer $TOKEN"

# Visitor details popup (anonymous_id of the visitor)
curl "$BASE/visitors/analytics?type=users_association&anonymous_id=<anonymous_id>"    -H "Authorization: Bearer $TOKEN"
curl "$BASE/visitors/analytics?type=messages_association&anonymous_id=<anonymous_id>" -H "Authorization: Bearer $TOKEN"
curl "$BASE/visitors/analytics?type=emails_association&anonymous_id=<anonymous_id>"   -H "Authorization: Bearer $TOKEN"
```

**Users**
```bash
curl "$BASE/users/analytics?type=gender_ratio"       -H "Authorization: Bearer $TOKEN"
curl "$BASE/users/analytics?type=age_distribution"   -H "Authorization: Bearer $TOKEN"
curl "$BASE/users/analytics?type=users_table&page=1&limit=10" -H "Authorization: Bearer $TOKEN"

# User details popup: the visitor a user came from (id = visitor_id)
curl "$BASE/users/analytics?type=visitors_association&id=<visitor_id>" -H "Authorization: Bearer $TOKEN"
```
`users_table` rows: `id, visitor_id, gender, dob, email_verified, two_factor_enabled, last_login_at, created_at`. The UI turns `dob` into an age.

**Deeds**
```bash
curl "$BASE/deeds/analytics?type=category"                       -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=deeds_table&page=1&limit=10"    -H "Authorization: Bearer $TOKEN"

# Deed / Scale details popups (id = deed_item_id)
curl "$BASE/deeds/analytics?type=users_association&id=<deed_item_id>"        -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=parent_deed_association&id=<deed_item_id>"  -H "Authorization: Bearer $TOKEN"
```
`deeds_table` rows: `deed_item_id, deed_id, parent_deed_item_id, display_order, created_at`.

### Mock data today

| Where | What is mock | Source |
|---|---|---|
| Records page | everything (records, nested scale and deed) | `src/api/records.ts` |
| Deeds: Category column, Deed/Record details | hasanaat/saiyyiaat, derived from the deed item ID (odd = hasanaat, even = saiyyiaat) | `deedCategory()` in `src/api/deeds.ts` |
| Deeds: chart and "Total deeds" card | counted from the table rows, because `category` counts differently (it said 46 while the table had 2) | `src/components/DeedsView.tsx` |
| Scales page | falls back to 2 mock rows if `scales_table` fails (console warning only) | `fetchScalesTable` in `src/api/deeds.ts` |

### Wanted from the backend

**New**

1. Records table
```bash
curl "$BASE/records/analytics?type=records_table&page=1&limit=10" -H "Authorization: Bearer $TOKEN"
```
```json
{
  "rows": [
    { "id": "1001", "scale_item_id": "247", "deed_item_id": "473", "created_at": "2026-12-01T14:02:11Z" }
  ],
  "total": 7, "page": 1, "limit": 10
}
```
The Record details popup also needs the scale item and the deed item. Either nest them in each row (`scale: {...}`, `deed: {...}`, as the mock does) or provide the two lookups below.

2. Deed item by ID
```bash
curl "$BASE/deeds/analytics?type=deed_item&id=<deed_item_id>" -H "Authorization: Bearer $TOKEN"
```
Returns one `deeds_table` row, including `category_type`.

3. Scale item by ID
```bash
curl "$BASE/deeds/analytics?type=scale_item&id=<scale_item_id>" -H "Authorization: Bearer $TOKEN"
```
Returns one `scales_table` row.

**Changes to existing endpoints**

1. `deeds_table`: add `category_type` (`"hasanaat"` or `"saiyyiaat"`) to every row.
2. `category`: make `total` and `distribution` match the deeds table.
3. `scales_table`: must exist, one row per scale item:
```bash
curl "$BASE/deeds/analytics?type=scales_table&page=1&limit=10" -H "Authorization: Bearer $TOKEN"
```
```json
{
  "rows": [
    {
      "scale_item_id": "247", "scale_id": "87", "deed_item_id": "473",
      "name": "YesYes", "description": "Completed", "display_order": 3,
      "created_at": "2026-12-01T13:44:58.698Z"
    }
  ],
  "total": 2, "page": 1, "limit": 10
}
```
4. Total scales: add a count of distinct scales (for example `total_scales`). Today "Total scales" shows the number of scale items.
5. Filters: when the filter API exists, accept the same column filters on every table so filtering covers all pages.

The endpoint names for the new calls (`records_table`, `deed_item`, `scale_item`) are proposals. Rename them to whatever the backend uses, then update the matching function in `src/api/`.
