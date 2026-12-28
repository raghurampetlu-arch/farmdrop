import { supabase } from './supabase';
import type { CropKey } from './crops';

export interface AppUser {
  id: string;
  name: string;
  phone: string;
  role: 'farmer' | 'consumer';
  village_city: string;
  state: string | null;
  district: string | null;
}

export interface Listing {
  id: string;
  farmer_id: string;
  crop: CropKey;
  quantity_kg: number;
  price_per_kg: number;
  pickup_location: string;
  phone: string;
  relay_date: string;
  created_at: string;
}

export interface ListingWithFarmer extends Listing {
  farmer_name: string;
  farmer_village: string;
  farmer_district: string;
  retail_price_per_kg: number | null;
}

export interface Cultivation {
  id: string;
  farmer_id: string;
  crop: CropKey;
  quantity: string;
  acres: number | null;
  expected_harvest_month: string;
  village: string;
  created_at: string;
}

export async function findUserByPhone(phone: string): Promise<AppUser | null> {
  const { data, error } = await supabase
    .from('kd_users')
    .select('*')
    .eq('phone', phone.trim())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as AppUser | null;
}

export async function createUser(input: {
  name: string;
  phone: string;
  role: 'farmer' | 'consumer';
  village_city: string;
  state: string;
  district: string;
}): Promise<AppUser> {
  const { data, error } = await supabase
    .from('kd_users')
    .insert({
      name: input.name.trim(),
      phone: input.phone.trim(),
      role: input.role,
      village_city: input.village_city.trim(),
      state: input.state,
      district: input.district,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as AppUser;
}

export async function refreshUser(id: string): Promise<AppUser | null> {
  const { data, error } = await supabase
    .from('kd_users')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as AppUser | null;
}

export async function fetchListings(): Promise<ListingWithFarmer[]> {
  // No FK links kd_listings to kd_retail_prices, so embed only the farmer join
  // and fetch retail prices in a second query.
  const [listingsRes, retailRes] = await Promise.all([
    supabase
      .from('kd_listings')
      .select('*, farmer:kd_users(name, village_city, district)')
      .order('relay_date', { ascending: true }),
    supabase.from('kd_retail_prices').select('crop, retail_price_per_kg'),
  ]);
  if (listingsRes.error) throw new Error(listingsRes.error.message);
  if (retailRes.error) throw new Error(retailRes.error.message);
  const retailMap = new Map<string, number>(
    ((retailRes.data ?? []) as Array<{ crop: string; retail_price_per_kg: number }>).map((r) => [r.crop, Number(r.retail_price_per_kg)]),
  );
  const rows = (listingsRes.data ?? []) as Array<Record<string, unknown>>;
  return rows.map((row) => {
    const farmer = row.farmer as { name?: string; village_city?: string; district?: string } | null;
    return {
      ...(row as unknown as Listing),
      farmer_name: farmer?.name ?? 'Farmer',
      farmer_village: farmer?.village_city ?? '',
      farmer_district: farmer?.district ?? '',
      retail_price_per_kg: retailMap.get(row.crop as string) ?? null,
    };
  });
}

export async function postListing(input: {
  farmerId: string;
  crop: CropKey;
  quantityKg: number;
  pricePerKg: number;
  pickupLocation: string;
  phone: string;
  relayDate: string;
}): Promise<void> {
  const { error } = await supabase.from('kd_listings').insert({
    farmer_id: input.farmerId,
    crop: input.crop,
    quantity_kg: input.quantityKg,
    price_per_kg: input.pricePerKg,
    pickup_location: input.pickupLocation.trim(),
    phone: input.phone.trim(),
    relay_date: input.relayDate,
  });
  if (error) throw new Error(error.message);
}

export async function fetchCultivations(farmerId: string): Promise<Cultivation[]> {
  const { data, error } = await supabase
    .from('kd_cultivations')
    .select('*')
    .eq('farmer_id', farmerId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Cultivation[];
}

export async function fetchAllCultivations(): Promise<Cultivation[]> {
  const { data, error } = await supabase
    .from('kd_cultivations')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Cultivation[];
}

export async function logCultivation(input: {
  farmerId: string;
  crop: CropKey;
  quantity: string;
  acres: number | null;
  expectedHarvestMonth: string;
  village: string;
}): Promise<void> {
  const { error } = await supabase.from('kd_cultivations').insert({
    farmer_id: input.farmerId,
    crop: input.crop,
    quantity: input.quantity.trim(),
    acres: input.acres,
    expected_harvest_month: input.expectedHarvestMonth,
    village: input.village.trim(),
  });
  if (error) throw new Error(error.message);
}

