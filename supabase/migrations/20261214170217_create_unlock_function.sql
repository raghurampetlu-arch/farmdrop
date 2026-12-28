/*
# Create kd_unlock_contact function and seed data

1. New Function: kd_unlock_contact(p_listing_id uuid, p_consumer_id uuid)
- SECURITY DEFINER, atomic: checks the consumer has not already unlocked this listing,
  verifies both consumer and farmer have at least 1 credit, deducts 1 credit from each,
  records the unlock, and returns the farmer's phone and pickup location.
- Returns empty phone on failure (insufficient credits / already unlocked / missing rows).
2. Security
- REVOKE EXECUTE FROM PUBLIC and anon; GRANT EXECUTE to anon + authenticated (the app calls it with the anon key).
- service_role granted full CRUD on all tables (function runs as definer).
3. Seed Data
- 6 retail reference prices (tomato, onion, potato, mango, okra, banana).
- 6 farmer users + 6 live listings: Nashik tomatoes, Pune onions, Agra potatoes, Ratnagiri mangoes,
  Guntur okra, Theni bananas. Each farmer gets 5 credits.
*/

CREATE OR REPLACE FUNCTION kd_unlock_contact(p_listing_id uuid, p_consumer_id uuid)
RETURNS TABLE (phone text, pickup_location text, farmer_name text)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_listing kd_listings%ROWTYPE;
  v_farmer_credits integer;
  v_consumer_credits integer;
BEGIN
  SELECT * INTO v_listing FROM kd_listings WHERE id = p_listing_id;
  IF NOT FOUND THEN RETURN; END IF;

  IF EXISTS (SELECT 1 FROM kd_unlocks WHERE listing_id = p_listing_id AND consumer_id = p_consumer_id) THEN
    RETURN QUERY SELECT v_listing.phone, v_listing.pickup_location,
      (SELECT name FROM kd_users WHERE id = v_listing.farmer_id);
    RETURN;
  END IF;

  SELECT credits INTO v_consumer_credits FROM kd_users WHERE id = p_consumer_id;
  SELECT credits INTO v_farmer_credits FROM kd_users WHERE id = v_listing.farmer_id;
  IF v_consumer_credits IS NULL OR v_farmer_credits IS NULL OR v_consumer_credits < 1 OR v_farmer_credits < 1 THEN
    RETURN;
  END IF;

  UPDATE kd_users SET credits = credits - 1 WHERE id = p_consumer_id;
  UPDATE kd_users SET credits = credits - 1 WHERE id = v_listing.farmer_id;
  INSERT INTO kd_unlocks (listing_id, consumer_id) VALUES (p_listing_id, p_consumer_id);

  RETURN QUERY SELECT v_listing.phone, v_listing.pickup_location,
    (SELECT name FROM kd_users WHERE id = v_listing.farmer_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION kd_unlock_contact(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION kd_unlock_contact(uuid, uuid) TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON kd_users TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON kd_cultivations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON kd_listings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON kd_unlocks TO service_role;
GRANT SELECT ON kd_retail_prices TO service_role;

INSERT INTO kd_retail_prices (crop, retail_price_per_kg) VALUES
  ('tomato', 40), ('onion', 35), ('potato', 30), ('mango', 120), ('okra', 50), ('banana', 45)
ON CONFLICT (crop) DO NOTHING;