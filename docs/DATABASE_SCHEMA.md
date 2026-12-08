# Database Schema & Row Level Security (RLS)

BOTTLENECK DNA uses **Supabase PostgreSQL** with versioned SQL migrations located in [`supabase/migrations/`](../supabase/migrations/). Every table enforces strict **Row Level Security (RLS)** scoped to `auth.uid() = id` / `auth.uid() = user_id`.

> **Rule:** Never modify an already-applied migration. All schema changes must be added as a new timestamped migration file in `supabase/migrations/`.

---

## 1. `public.profiles`

Defined in [`supabase/migrations/20261208000001_create_profiles.sql`](../supabase/migrations/20261208000001_create_profiles.sql).

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Matches the Supabase Auth user UUID. |
| `email` | `text` | `NOT NULL` | User email synced on signup. |
| `full_name` | `text` | `NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 1 AND 120)` | Display name shown in the sidebar profile footer. |
| `agency_name` | `text` | `NOT NULL CHECK (char_length(trim(agency_name)) BETWEEN 1 AND 120)` | Default workspace/organization name. |
| `role` | `text` | `NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'manager', 'operations'))` | Account role tier. |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT timezone('utc', now())` | Row creation timestamp (UTC). |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT timezone('utc', now())` | Auto-maintained via `profiles_set_updated_at` trigger. |

### Triggers & Functions
- **`handle_new_user()`** (`SECURITY DEFINER`, `AFTER INSERT ON auth.users`): Automatically provisions a `public.profiles` row from `raw_user_meta_data` (`full_name`, `agency_name`) whenever a new user signs up.
- **`set_profiles_updated_at()`**: Automatically updates `updated_at` before any `UPDATE`.

### RLS Policies (`authenticated` role only)
- **SELECT:** `auth.uid() = id`
- **INSERT:** `auth.uid() = id`
- **UPDATE:** `auth.uid() = id`
- Anonymous (`anon`) queries are denied (`42501: permission denied for table profiles`).

---

## 2. `public.user_workspaces`

Defined in [`supabase/migrations/20261208000002_create_user_workspaces.sql`](../supabase/migrations/20261208000002_create_user_workspaces.sql).

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique workspace record ID. |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Owner user ID. |
| `name` | `text` | `NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120)` | Workspace display name. |
| `city` | `text` | `NOT NULL DEFAULT 'Mumbai'` | City/region label. |
| `source_type` | `text` | `NOT NULL DEFAULT 'manual' CHECK (source_type IN ('manual', 'csv_upload', 'json_upload', 'api_sync'))` | Ingestion source type. |
| `dataset` | `jsonb` | `NOT NULL` | Full normalized `WorkspaceDataset` JSON snapshot. |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT timezone('utc', now())` | Row creation timestamp (UTC). |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT timezone('utc', now())` | Auto-maintained via `user_workspaces_set_updated_at` trigger. |

### Indexes
- `user_workspaces_user_id_idx` on `(user_id, updated_at DESC)` for fast lookup of a user's latest saved workspace on login.

### RLS Policies (`authenticated` role only)
- **SELECT:** `auth.uid() = user_id`
- **INSERT:** `auth.uid() = user_id`
- **UPDATE:** `auth.uid() = user_id` (both `USING` and `WITH CHECK`)
- **DELETE:** `auth.uid() = user_id`
- Anonymous (`anon`) queries are denied (`42501: permission denied for table user_workspaces`).
