import type { RealtimeChannel } from '@supabase/supabase-js';
import type { TraderReportRecord } from '@/components/TraderReport';
import type { FarmListing, FarmerProfile } from '@/lib/farmdropData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface CloudSnapshot {
  profiles: FarmerProfile[];
  listings: FarmListing[];
  reports: TraderReportRecord[];
}

function decodeImage(dataUrl: string): Blob {
  const [metadata, encoded] = dataUrl.split(',');
  if (!metadata || !encoded) throw new Error('Invalid field photo data.');
  const mimeType = metadata.match(/^data:([^;]+)/)?.[1] ?? 'image/jpeg';
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mimeType });
}

async function uploadPhoto(data: string | undefined, userId: string, path: string): Promise<string | undefined> {
  if (!data) return undefined;
  if (!data.startsWith('data:image/')) return data;
  const { data: uploaded, error } = await supabase.storage
    .from('field-proofs')
    .upload(`${userId}/${path}.jpg`, decodeImage(data), { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error(`Could not upload field photo: ${error.message}`);
  return supabase.storage.from('field-proofs').getPublicUrl(uploaded.path).data.publicUrl;
}

export async function saveCloudProfile(profile: FarmerProfile, userId: string) {
  if (!isSupabaseConfigured || userId.startsWith('local:')) return;
  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    phone: `+91${profile.phone}`,
    payload: profile,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Could not sync farmer profile: ${error.message}`);
}

export async function saveCloudListing(listing: FarmListing, userId: string): Promise<FarmListing> {
  if (!isSupabaseConfigured || userId.startsWith('local:')) return listing;
  const photoProofData = await uploadPhoto(listing.photoProofData, userId, `listings/${listing.id}/initial`);
  const stageUpdates = await Promise.all((listing.stageUpdates ?? []).map(async (update) => ({
    ...update,
    photoData: await uploadPhoto(update.photoData, userId, `listings/${listing.id}/${update.id}`) ?? update.photoData,
  })));
  const cloudListing: FarmListing = {
    ...listing,
    ownerPhone: listing.sharePhone ? listing.ownerPhone : '',
    ...(photoProofData ? { photoProofData } : {}),
    stageUpdates,
  };
  const { error } = await supabase.from('crop_listings').upsert({
    id: listing.id,
    owner_id: userId,
    public_phone: listing.sharePhone ? `+91${listing.ownerPhone}` : null,
    payload: cloudListing,
    photo_url: photoProofData ?? null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Could not sync crop listing: ${error.message}`);
  if (listing.certificateId) {
    const { error: certificateError } = await supabase.from('cultivation_certificates').upsert({
      id: listing.certificateId,
      listing_id: listing.id,
      owner_id: userId,
      payload: {
        certificateId: listing.certificateId,
        listingId: listing.id,
        photoProofCapturedAt: listing.photoProofCapturedAt,
        photoProofData,
        latitude: listing.latitude,
        longitude: listing.longitude,
        stageUpdates,
      },
      updated_at: new Date().toISOString(),
    });
    if (certificateError) throw new Error(`Could not sync cultivation certificate: ${certificateError.message}`);
  }
  return {
    ...listing,
    ...(photoProofData ? { photoProofData } : {}),
    stageUpdates,
  };
}

export async function saveCloudReport(report: TraderReportRecord, userId: string) {
  if (!isSupabaseConfigured || userId.startsWith('local:')) return;
  const { error } = await supabase.from('fraud_reports').insert({
    id: report.id,
    reporter_id: userId,
    payload: { ...report, ownerPhone: '' },
    created_at: report.createdAt,
  });
  if (error) throw new Error(`Could not sync fraud report: ${error.message}`);
}

export async function fetchCloudSnapshot(userId?: string): Promise<CloudSnapshot> {
  if (!isSupabaseConfigured) return { profiles: [], listings: [], reports: [] };
  const [profilesResult, listingsResult, reportsResult] = await Promise.all([
    userId && !userId.startsWith('local:')
      ? supabase.from('profiles').select('payload').eq('id', userId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from('crop_listings').select('id, owner_id, public_phone, payload'),
    supabase.from('fraud_reports').select('payload'),
  ]);
  if (profilesResult.error) throw new Error(`Could not load cloud profile: ${profilesResult.error.message}`);
  if (listingsResult.error) throw new Error(`Could not load cloud listings: ${listingsResult.error.message}`);
  if (reportsResult.error) throw new Error(`Could not load cloud reports: ${reportsResult.error.message}`);
  const ownProfile = profilesResult.data?.payload as FarmerProfile | undefined;
  const listings = (listingsResult.data ?? []).map((row) => {
    const listing = row.payload as FarmListing;
    return {
      ...listing,
      ownerPhone: listing.ownerPhone || (row.owner_id === userId && ownProfile
        ? ownProfile.phone
        : row.public_phone?.replace(/^\+91/, '') || `cloud:${row.owner_id}`),
    };
  });
  const listingsById = new Map(listings.map((listing) => [listing.id, listing]));
  const reports = (reportsResult.data ?? []).map((row) => {
    const report = row.payload as TraderReportRecord;
    return {
      ...report,
      ownerPhone: listingsById.get(report.listingId)?.ownerPhone ?? '',
    };
  });
  return {
    profiles: ownProfile ? [ownProfile] : [],
    listings,
    reports,
  };
}

export function subscribeToFarmDrop(onChange: () => void): () => void {
  if (!isSupabaseConfigured) return () => undefined;
  const tables = ['crop_listings', 'cultivation_certificates', 'fraud_reports', 'profiles'];
  const channelId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let channel: RealtimeChannel = supabase.channel(`farmdrop-live-${channelId}`);
  tables.forEach((table) => {
    channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, onChange);
  });
  channel.subscribe((status) => {
    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      console.error(`FarmDrop live sync subscription status: ${status}`);
    }
  });
  return () => { void supabase.removeChannel(channel); };
}
