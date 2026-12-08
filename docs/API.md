# API Reference

BOTTLENECK DNA exposes a REST API for importing and retrieving authenticated agency/campus workspaces, plus Next.js Server Actions for authentication and Demo Mode entry.

---

## 1. Workspace Ingestion & Retrieval (`/api/workspaces`)

Handled by [`app/api/workspaces/route.ts`](../app/api/workspaces/route.ts).

### Authentication & Rate Limiting
- **Authentication:** Requires a valid Supabase authenticated user session cookie (`supabase.auth.getUser()`). Unauthenticated callers and Demo Mode sessions (`bottleneck_dna_demo=1` without a Supabase user) receive **`401 Unauthorized`**.
- **Rate Limit:** Sliding-window limit of **20 `POST` imports per 10 minutes per user ID** (`ws-import:<userId>`). Exceeding the limit returns **`429 Too Many Requests`** with retry wait seconds.
- **Payload Cap:** Maximum request body size is **1,000,000 bytes (1 MB)** (`413 Payload Too Large` if exceeded) and **500 tasks per workspace**.

---

### `GET /api/workspaces`
Returns up to the 5 most recently updated workspaces owned by the authenticated user.

**Responses:**
- `200 OK`
  ```json
  {
    "workspaces": [
      {
        "id": "uuid",
        "name": "Khar Creative Collective",
        "city": "Mumbai",
        "source_type": "manual",
        "dataset": { "...": "WorkspaceDataset" },
        "updated_at": "2026-12-08T06:00:00Z"
      }
    ],
    "persisted": true
  }
  ```
- `401 Unauthorized` — `{ "error": "Authentication required." }`
- `503 Service Unavailable` — `{ "error": "Authentication service unavailable." }`

---

### `POST /api/workspaces`
Parses, sanitizes, validates (including DFS cycle breaking and numeric bounds clamping), and optionally persists a workspace to `public.user_workspaces`.

**Request Body (`application/json`):** Accepts one of three formats:

1. **Structured Tasks Array (`sourceType: "manual"` or `"api_sync"`):**
   ```json
   {
     "sourceType": "api_sync",
     "agencyName": "Khar Creative Collective",
     "city": "Mumbai",
     "tasks": [
       {
         "id": "T-1",
         "project": "Festive Launch",
         "client": "Aarohi Foods",
         "title": "Master visual concept",
         "status": "waiting_approval",
         "priority": "critical",
         "assignee": "Aarav Mehta",
         "role": "Senior Designer",
         "approver": "Rohan Deshmukh",
         "approvalTier": "strategic",
         "blockedHours": 28,
         "approvalWaitHours": 32,
         "dependsOn": [],
         "dueDate": "2026-12-15"
       }
     ]
   }
   ```
2. **CSV Payload (`sourceType: "csv_upload"`):**
   ```json
   {
     "sourceType": "csv_upload",
     "agencyName": "NMIET Innovation Cell",
     "city": "Pune",
     "csvText": "task_id,project,title,status,assignee,approver,blocked_hours\n..."
   }
   ```
3. **Raw JSON String (`sourceType: "json_upload"`):**
   ```json
   {
     "sourceType": "json_upload",
     "agencyName": "Your Studio",
     "city": "Mumbai",
     "jsonText": "{ \"tasks\": [...] }"
   }
   ```

**Responses:**
- `200 OK`
  ```json
  {
    "workspace": { "...": "WorkspaceDataset" },
    "warnings": ["Removed circular dependency (T-3 -> T-1) to keep workflow acyclic."],
    "persisted": true
  }
  ```
- `400 Bad Request` — Validation or JSON/CSV syntax error (`{ "error": "..." }`).
- `401 Unauthorized` — `{ "error": "Sign in required to import or save a workspace." }`
- `413 Payload Too Large` — `{ "error": "Payload exceeds 1 MB limit." }`
- `429 Too Many Requests` — `{ "error": "Rate limit exceeded..." }`

---

## 2. Authentication Callback (`/auth/callback`)

Handled by [`app/auth/callback/route.ts`](../app/auth/callback/route.ts).
- **Method:** `GET`
- **Query Params:** `code` (PKCE authorization code from Supabase confirmation email), `next` (validated internal redirect path via `sanitizeRedirectPath`).
- **Behavior:** Exchanges `code` for a Supabase session cookie and redirects to `next` (defaulting to `/setup` or `/` depending on user state). Rejects external open-redirect URLs.

---

## 3. Server Actions (`app/auth/actions.ts`)

| Action | Purpose |
| :--- | :--- |
| `loginAction` | Validates email/password, checks rate limit (`login:<email>`), signs in via Supabase, clears demo cookie, and redirects to `/` (if user has a saved workspace) or `/setup` (if first-time user). |
| `signupAction` | Validates full name, agency name, email, and password confirmation; checks rate limit (`signup:<email>`); calls `supabase.auth.signUp` with profile metadata. |
| `enterDemoModeAction` | Sets `bottleneck_dna_demo=1` (`HttpOnly`, `SameSite=Lax`, 7-day max-age) and redirects to `/`. |
| `logoutAction` | Signs out of Supabase, deletes `bottleneck_dna_demo`, and redirects to `/login`. |
