# Supabase setup

1. Run [`supabase-schema.sql`](./supabase-schema.sql) in the Supabase SQL Editor.
2. Enable Phone authentication and configure an SMS provider under **Authentication → Providers → Phone**. Set production OTP rate limits and allowed redirect URLs.
3. Add the project URL and publishable/anon key to `.env` using `.env.example`, then restart Vite:

   ```text
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. Deploy over HTTPS. Camera and high-accuracy GPS access require a secure context; test OTP and Storage policies on real iOS and Android devices.

Without both environment variables, FarmDrop stays usable with localStorage and explicitly offers local sign-in instead of claiming an SMS OTP was verified. The service worker caches the app shell; rates, listings, and certificates are retained locally for offline viewing.

Field images are captured with the live rear camera when supported and flattened with the certificate, village/mandal, coordinates, and timestamp. The legacy iOS camera-input fallback is used only when live camera access is unavailable. Browser-side image watermarks are not cryptographic proof of provenance; high-assurance verification requires a trusted server-side review/attestation flow.
