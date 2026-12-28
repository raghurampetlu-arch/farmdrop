/*
# ManaRythu Direct: extend schema for relay calendar (AP & Telangana)

1. Plain-English explanation
- Rebrands the KisanDirect schema for ManaRythu Direct (Andhra Pradesh & Telangana).
- Users now record a state and a district/city (Hyderabad, Visakhapatnam, Vijayawada, Warangal,
  Guntur, Tirupati, Kurnool).
- Harvest posts get a relay_date: the specific day the farmer brings produce to market, so the
  7-day relay calendar can stagger farmers across days.
- Cultivation logs get an acres number so the District Sowing Radar can total acres planted by crop.

2. Modified Tables (columns added only, nothing dropped or renamed)
- kd_users: + state (text), + district (text)
- kd_listings: + relay_date (date)
- kd_cultivations: + acres (numeric)

3. Security
- No policy changes: existing RLS policies on all tables remain in force.

4. Data cleanup
- Removes the old KisanDirect demo seed rows (users, listings, cultivations) so the new
  AP/Telangana relay demo data starts clean. No real user data exists yet.
*/

ALTER TABLE kd_users ADD COLUMN IF NOT EXISTS state text;
ALTER TABLE kd_users ADD COLUMN IF NOT EXISTS district text;
ALTER TABLE kd_listings ADD COLUMN IF NOT EXISTS relay_date date;
ALTER TABLE kd_cultivations ADD COLUMN IF NOT EXISTS acres numeric;

DELETE FROM kd_unlocks;
DELETE FROM kd_listings;
DELETE FROM kd_cultivations;
DELETE FROM kd_users;

DELETE FROM kd_retail_prices;
INSERT INTO kd_retail_prices (crop, retail_price_per_kg) VALUES
  ('tomato', 40), ('onion', 35), ('chili', 150), ('mango', 120), ('banana', 45), ('okra', 50), ('brinjal', 40);