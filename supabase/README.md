# Supabase setup

1. Create a Supabase project.
2. Open SQL Editor.
3. Run [`schema.sql`](schema.sql).
4. Copy the project URL and publishable key into a local `.env.local` file using the names in [`.env.example`](../.env.example).

The rotated database password is only needed for server-side migrations or a FastAPI backend. Never put it in `VITE_*` variables, commit it, or expose it to the browser.
