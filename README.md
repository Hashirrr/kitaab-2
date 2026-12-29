# Kitaab Backoffice

Admin dashboard for Kitaab. React 19, TypeScript, Vite, CSS modules.

```bash
npm install
npm run dev      # dev server; /api is proxied to https://kitaab-3.vercel.app
npm run build
```

Pages: **Visitors** (visitors, messages, emails), **Users**, **Deeds**, **Scales**, **Records**, **Notifications** (send a deed recommendation to chosen users), **Support**.

## API

Base URL: `https://kitaab-3.vercel.app` (the dev server proxies `/api` to it).
All calls except login need `Authorization: Bearer $TOKEN`.

```bash
BASE=https://kitaab-3.vercel.app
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
`users_table` rows: `id, visitor_id, gender, dob, email_verified, two_factor_enabled, last_login_at`. The UI turns `dob` into an age.

**Deeds**
```bash
curl "$BASE/deeds/analytics?type=category"                       -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=deeds_table&page=1&limit=10"    -H "Authorization: Bearer $TOKEN"

# Deed / Scale details popups (id = deed_item_id)
curl "$BASE/deeds/analytics?type=users_association&id=<deed_item_id>"        -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=parent_deed_association&id=<deed_item_id>"  -H "Authorization: Bearer $TOKEN"
```
`deeds_table` rows: `deed_item_id, deed_id, category_type, parent_deed_item_id, display_order, created_at`.

### Deeds, Scales and Records

All of these use `GET /deeds/analytics` (backend: `junk/backend/app4`):

```bash
curl "$BASE/deeds/analytics?type=deeds_table&page=1&limit=10"   -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=scales_table&page=1&limit=10"  -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=records_table&page=1&limit=10" -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=category"                      -H "Authorization: Bearer $TOKEN"

# lookups used by the popups (same types, filtered)
curl "$BASE/deeds/analytics?type=deeds_table&deed_item_id=<id>&limit=1"      -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=scales_table&scale_item_id=<id>&limit=1"    -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=scales_table&deed_item_id=<id>&limit=100"   -H "Authorization: Bearer $TOKEN"
curl "$BASE/deeds/analytics?type=users_association&id=<deed_item_id>"        -H "Authorization: Bearer $TOKEN"
```

Row shapes:
- `deeds_table`: `deed_item_id, deed_id, category_type, parent_deed_item_id, display_order, created_at`
- `scales_table` (one row per scale item): `scale_item_id, scale_id, deed_item_id, name, description, display_order, created_at`
- `records_table`: `record_id, user_id, deed_item_id, scale_item_id (null for count deeds), count_value (null for scale deeds), date, created_at`
- `category`: `{ total, distribution: [{ category_type, count, percentage }] }`, counted in deed items, so it matches the deeds table.

Table responses are `{ rows, total }` and association responses are `{ details }`. Nothing else is returned.

**Notifications**
```bash
# Support account only (SUPPORT_AGENT_EMAIL). Sends for real: a notification in the app plus a push. Max 1000 users.
curl -X POST "$BASE/notifications/recommendations" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"user_ids":[1],"data":{"key":"hasanaat-morning-walk","category":"hasanaat","deed":{"name":"Morning walk"},"scale":{"type":"count"}}}'
```
Returns `{ created }`. The key is made from the category and deed name; a user already sent that key is skipped.

### Mock data

None. Every page reads the live API.

### Server-side filters (not used yet)

The backend now accepts filters on these tables (for example `deed_item_id=`, `category_type=`, `created_at_from=`, `display_order_min=`, `*_search=`). The tables still filter the current page only; switching them to these parameters would filter across all pages.
