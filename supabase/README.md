# PYQ Vault Supabase setup

1. Copy `.env.example` to `.env` and set the Supabase project URL and publishable/anon key. Expo inlines `EXPO_PUBLIC_*` values into the client bundle, so these must never be service-role secrets.
2. Apply `migrations/202612180001_pyq_vault.sql` to the Supabase project. The migration creates the public `papers` PDF bucket, RLS policies, the hierarchy-integrity trigger, and Realtime publication entries.
3. Configure Firebase as a Supabase Third-Party Auth provider so the Firebase ID token passed by `src/config/supabaseConfig.js` is accepted by Supabase.
4. Assign trusted admins a server-issued Firebase custom claim such as `{ "admin": true }` (or `{ "role": "admin" }`). Never set this claim from the client. The app uses it to show admin controls, and `public.pyq_is_admin()` enforces writes for the metadata tables and Storage objects.
5. Restart Expo after changing `.env` so the public environment variables are reloaded.

Public SELECT is intentionally enabled for catalog metadata and PDFs. INSERT, UPDATE, and DELETE require an authenticated token with an accepted admin claim. Do not replace the publishable key with a service-role key in the app.
