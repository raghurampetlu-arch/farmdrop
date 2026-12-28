export interface DefaultLocation {
  state: string;
  district: string;
  mandal: string;
}

export interface ConsumerAlerts {
  harvestReady: boolean;
  kauluRythuRescue: boolean;
}

export const DEFAULT_LOCATION_KEY = 'farmdrop_default_location_v1';
export const BOOKMARKED_FARMS_KEY = 'farmdrop_bookmarked_farms_v1';
export const CONSUMER_ALERTS_KEY = 'farmdrop_consumer_alerts_v1';

export function readDefaultLocation(): DefaultLocation {
  const saved = localStorage.getItem(DEFAULT_LOCATION_KEY);
  if (!saved) return { state: '', district: '', mandal: '' };
  try {
    const parsed: unknown = JSON.parse(saved);
    if (parsed && typeof parsed === 'object'
      && 'state' in parsed && typeof parsed.state === 'string'
      && 'district' in parsed && typeof parsed.district === 'string'
      && 'mandal' in parsed && typeof parsed.mandal === 'string') {
      return { state: parsed.state, district: parsed.district, mandal: parsed.mandal };
    }
    console.warn('Invalid FarmDrop default location; starting without a saved location.');
  } catch (error) {
    console.warn('Could not read the FarmDrop default location.', error);
  }
  return { state: '', district: '', mandal: '' };
}

export function readBookmarkedFarms(): string[] {
  const saved = localStorage.getItem(BOOKMARKED_FARMS_KEY);
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.every((phone) => typeof phone === 'string')) return parsed;
    console.warn('Invalid FarmDrop bookmarked farms; starting with an empty list.');
  } catch (error) {
    console.warn('Could not read FarmDrop bookmarked farms.', error);
  }
  return [];
}

export function readConsumerAlerts(): ConsumerAlerts {
  const saved = localStorage.getItem(CONSUMER_ALERTS_KEY);
  if (!saved) return { harvestReady: false, kauluRythuRescue: false };
  try {
    const parsed: unknown = JSON.parse(saved);
    if (parsed && typeof parsed === 'object'
      && 'harvestReady' in parsed && typeof parsed.harvestReady === 'boolean'
      && 'kauluRythuRescue' in parsed && typeof parsed.kauluRythuRescue === 'boolean') {
      return { harvestReady: parsed.harvestReady, kauluRythuRescue: parsed.kauluRythuRescue };
    }
    console.warn('Invalid FarmDrop alert settings; alerts are off.');
  } catch (error) {
    console.warn('Could not read FarmDrop alert settings.', error);
  }
  return { harvestReady: false, kauluRythuRescue: false };
}
