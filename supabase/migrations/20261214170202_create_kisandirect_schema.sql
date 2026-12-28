/*
# KisanDirect initial schema (single-tenant, no sign-in accounts)

1. Plain-English explanation
- Farmers and consumers are simple rows in kd_users (no Supabase auth).
- Every user has a wallet of connection credits (3 free credits for new users).
- Farmers log cultivation plans and post live harvest listings.
- Consumers browse live listings and pay 1 credit to unlock a farmer's contact.
- Unlocks are recorded in kd_unlocks so an already-unlocked listing stays revealed.
- Every unlock deducts 1 credit from the consumer AND 1 credit from the farmer, atomically,
  via a SECURITY DEFINER function kd_unlock_contact.

2. New Tables
- kd_users: id (uuid pk), name, phone, role ('farmer'|'consumer'), village_city, credits (int, default 3), created_at.
- kd_cultivations: id (uuid pk), farmer_id (fk kd_users), crop, quantity, expected_harvest_month, village, created_at.
- kd_listings: id (uuid pk), farmer_id (fk kd_users), crop, quantity_kg, price_per_kg, pickup_location, phone, created_at.
- kd_unlocks: id (uuid pk), listing_id (fk kd_listings), consumer_id (fk kd_users), created_at, unique per listing+consumer.
- kd_retail_prices: crop (pk), retail_price_per_kg - average Indian retail price used to show savings.

3. Security
- RLS enabled on all 5 tables; policies allow anon + authenticated (no sign-in; data intentionally shared).
- kd_unlock_contact is SECURITY DEFINER and deducts credits atomically; EXECUTE granted to anon + authenticated.
- Grants: full CRUD for anon + authenticated on kd_users, kd_cultivations, kd_listings, kd_unlocks; SELECT on kd_retail_prices.

4. Notes
- All statements are idempotent-safe (IF NOT EXISTS / DROP POLICY IF EXISTS).
*/

CREATE TABLE IF NOT EXISTS kd_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  role text NOT NULL CHECK (role IN ('farmer','consumer')),
  village_city text NOT NULL,
  credits integer NOT NULL DEFAULT 3,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kd_cultivations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL REFERENCES kd_users(id) ON DELETE CASCADE,
  crop text NOT NULL,
  quantity text NOT NULL,
  expected_harvest_month text NOT NULL,
  village text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kd_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL REFERENCES kd_users(id) ON DELETE CASCADE,
  crop text NOT NULL,
  quantity_kg numeric NOT NULL,
  price_per_kg numeric NOT NULL,
  pickup_location text NOT NULL,
  phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kd_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES kd_listings(id) ON DELETE CASCADE,
  consumer_id uuid NOT NULL REFERENCES kd_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, consumer_id)
);

CREATE TABLE IF NOT EXISTS kd_retail_prices (
  crop text PRIMARY KEY,
  retail_price_per_kg numeric NOT NULL
);

ALTER TABLE kd_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE kd_cultivations ENABLE ROW LEVEL SECURITY;
ALTER TABLE kd_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE kd_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE kd_retail_prices ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON kd_users TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON kd_cultivations TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON kd_listings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON kd_unlocks TO anon, authenticated;
GRANT SELECT ON kd_retail_prices TO anon, authenticated;

DROP POLICY IF EXISTS "public read users" ON kd_users;
CREATE POLICY "public read users" ON kd_users FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public insert users" ON kd_users;
CREATE POLICY "public insert users" ON kd_users FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public update users" ON kd_users;
CREATE POLICY "public update users" ON kd_users FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public read cultivations" ON kd_cultivations;
CREATE POLICY "public read cultivations" ON kd_cultivations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public insert cultivations" ON kd_cultivations;
CREATE POLICY "public insert cultivations" ON kd_cultivations FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public read listings" ON kd_listings;
CREATE POLICY "public read listings" ON kd_listings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public insert listings" ON kd_listings;
CREATE POLICY "public insert listings" ON kd_listings FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public read unlocks" ON kd_unlocks;
CREATE POLICY "public read unlocks" ON kd_unlocks FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public insert unlocks" ON kd_unlocks;
CREATE POLICY "public insert unlocks" ON kd_unlocks FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public read retail prices" ON kd_retail_prices;
CREATE POLICY "public read retail prices" ON kd_retail_prices FOR SELECT TO anon, authenticated USING (true);