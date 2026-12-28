import { getCertificateStatus } from '@/lib/farmdropData';
import type { FarmListing, FarmerProfile } from '@/lib/farmdropData';

export interface FarmerFieldNote {
  id: string;
  ownerPhone: string;
  farmer: string;
  state: string;
  district: string;
  mandal: string;
  village: string;
  cropName: string;
  note: string;
  createdAt: string;
}

export interface FarmerFieldNoteDraft {
  cropName: string;
  note: string;
}

export const FIELD_NOTES_STORAGE_KEY = 'farmdrop_field_notes_v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isFieldNote(value: unknown): value is FarmerFieldNote {
  if (!isRecord(value)) return false;
  return ['id', 'ownerPhone', 'farmer', 'state', 'district', 'mandal', 'village', 'cropName', 'note', 'createdAt']
    .every((key) => typeof value[key] === 'string' && value[key].trim().length > 0)
    && String(value.cropName).length <= 60
    && String(value.note).length <= 240
    && Number.isFinite(Date.parse(String(value.createdAt)));
}

export function readFieldNotes(): FarmerFieldNote[] {
  const saved = localStorage.getItem(FIELD_NOTES_STORAGE_KEY);
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      const validNotes = parsed.filter(isFieldNote);
      if (validNotes.length !== parsed.length) console.warn('Invalid FarmDrop field notes were ignored.');
      return validNotes;
    }
    console.warn('Invalid FarmDrop field notes; starting with an empty list.');
  } catch (error) {
    console.warn('Could not parse FarmDrop field notes; starting with an empty list.', error);
  }
  return [];
}

export function isVerifiedDistrictFarmer(profile: FarmerProfile | null, listings: FarmListing[]): boolean {
  if (!profile) return false;
  return listings.some((listing) => listing.ownerPhone === profile.phone
    && listing.district === profile.district
    && !listing.suspended
    && getCertificateStatus(listing) === 'verified');
}
