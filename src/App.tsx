import { useCallback, useEffect, useState } from 'react';
import FarmDropHeader from '@/components/FarmDropHeader';
import type { MainTab } from '@/components/FarmDropHeader';
import ProfileMenu from '@/components/ProfileMenu';
import PhoneOtpSheet from '@/components/PhoneOtpSheet';
import FarmDropLogo from '@/components/FarmDropLogo';
import FarmerPortal from '@/components/FarmerPortal';
import RatesBoard, { RateEditor } from '@/components/RatesBoard';
import TraderReport from '@/components/TraderReport';
import type { TraderReportRecord } from '@/components/TraderReport';
import VerifyPortal from '@/components/VerifyPortal';
import { VillageDetail, VillageDirectory } from '@/components/VillageDiscovery';
import type { FarmerFieldNoteDraft, FarmerFieldNote } from '@/lib/fieldNotes';
import { FIELD_NOTES_STORAGE_KEY, isVerifiedDistrictFarmer, readFieldNotes } from '@/lib/fieldNotes';
import {
  BOOKMARKED_FARMS_KEY, CONSUMER_ALERTS_KEY, DEFAULT_LOCATION_KEY,
  readBookmarkedFarms, readConsumerAlerts, readDefaultLocation,
} from '@/lib/consumerPreferences';
import type { ConsumerAlerts, DefaultLocation } from '@/lib/consumerPreferences';
import type {
  BuyerType, DailyRate, FarmListing, FarmStageUpdate, FarmerProfile, Language,
} from '@/lib/farmdropData';
import {
  getCropSeason, hasLandOverlap, isHarvestFreshness, MAX_FARM_ACRES,
  readListings, readProfiles, readRates, STORAGE_KEYS,
} from '@/lib/farmdropData';
import { fetchCloudSnapshot, saveCloudListing, saveCloudProfile, saveCloudReport, subscribeToFarmDrop } from '@/lib/farmdropCloud';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type Screen = 'home' | 'village-detail' | 'rates-edit' | 'farmer-entry' | 'trader-report';
const RATES_UPDATED_KEY = 'farmdrop_rates_updated_v2';
const REPORTS_KEY = STORAGE_KEYS.reports;

function readReports(listings: FarmListing[]): TraderReportRecord[] {
  const saved = localStorage.getItem(REPORTS_KEY);
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) return (parsed as TraderReportRecord[]).map((report) => ({
      ...report,
      ownerPhone: report.ownerPhone || listings.find((listing) => listing.id === report.listingId)?.ownerPhone || '',
    }));
    console.warn('Invalid FarmDrop trader reports; starting with an empty report list.');
  } catch (error) {
    console.warn('Could not read FarmDrop trader reports.', error);
  }
  return [];
}

function readRatesUpdated() {
  return localStorage.getItem(RATES_UPDATED_KEY) ?? 'Today, 7:00 AM';
}

function getSharedVillageKey() {
  const village = new URLSearchParams(window.location.search).get('village')?.trim();
  if (!village) return null;
  const listing = readListings().find((item) => item.village.toLocaleLowerCase() === village.toLocaleLowerCase());
  return listing ? `${listing.state}|${listing.district}|${listing.mandal}|${listing.village}` : null;
}

export default function App() {
  const sharedVillageKey = getSharedVillageKey();
  const [language, setLanguage] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<MainTab>('villages');
  const [screen, setScreen] = useState<Screen>(() => sharedVillageKey ? 'village-detail' : 'home');
  const [listings, setListings] = useState<FarmListing[]>(readListings);
  const [profiles, setProfiles] = useState<FarmerProfile[]>(readProfiles);
  const [rates, setRates] = useState<DailyRate[]>(readRates);
  const [reports, setReports] = useState<TraderReportRecord[]>(() => readReports(listings));
  const [activePhone, setActivePhone] = useState<string | null>(() => localStorage.getItem(STORAGE_KEYS.activePhone));
  const [authUserId, setAuthUserId] = useState<string | null>(() => isSupabaseConfigured ? null : localStorage.getItem('farmdrop_auth_user_id'));
  const [authPhone, setAuthPhone] = useState<string | null>(() => isSupabaseConfigured ? null : localStorage.getItem('farmdrop_auth_phone'));
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpPhoneHint, setOtpPhoneHint] = useState('');
  const [requiredOtpPhone, setRequiredOtpPhone] = useState<string | undefined>();
  const [pendingListing, setPendingListing] = useState<FarmListing | null>(null);
  const [pendingAuthAction, setPendingAuthAction] = useState<((userId: string) => void) | null>(null);
  const [ratesUpdatedLabel, setRatesUpdatedLabel] = useState(readRatesUpdated);
  const [buyerType, setBuyerType] = useState<BuyerType>('household');
  const [selectedVillage, setSelectedVillage] = useState<string | null>(sharedVillageKey);
  const [reportingListing, setReportingListing] = useState<FarmListing | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [defaultLocation, setDefaultLocation] = useState<DefaultLocation>(readDefaultLocation);
  const [bookmarkedPhones, setBookmarkedPhones] = useState<string[]>(readBookmarkedFarms);
  const [consumerAlerts, setConsumerAlerts] = useState<ConsumerAlerts>(readConsumerAlerts);
  const [fieldNotes, setFieldNotes] = useState<FarmerFieldNote[]>(readFieldNotes);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [localStorageError, setLocalStorageError] = useState('');

  const activeProfile = profiles.find((profile) => profile.phone === activePhone) ?? null;
  function showCloudFailure(operation: string, error: unknown) {
    console.warn(`FarmDrop cloud sync unavailable; keeping local data. ${operation}`, error);
  }
  const closeProfileMenu = useCallback(() => setProfileMenuOpen(false), []);
  const toggleBookmark = useCallback((phone: string) => {
    if (!authUserId || !authPhone) {
      setOtpPhoneHint('');
      setRequiredOtpPhone(undefined);
      setPendingAuthAction(() => () => setBookmarkedPhones((current) => current.includes(phone)
        ? current.filter((item) => item !== phone)
        : [...current, phone]));
      setOtpOpen(true);
      return;
    }
    setBookmarkedPhones((current) => current.includes(phone)
      ? current.filter((item) => item !== phone)
      : [...current, phone]);
  }, [authPhone, authUserId]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('village')) return;
    url.searchParams.delete('village');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        showCloudFailure('Could not restore mobile authentication', error);
        return;
      }
      if (!active || !data.session) return;
      setAuthUserId(data.session.user.id);
      setAuthPhone(data.session.user.phone?.replace(/^\+91/, '').slice(-10) ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        const phone = session.user.phone?.replace(/^\+91/, '').slice(-10) ?? null;
        setAuthUserId(session.user.id);
        setAuthPhone(phone);
        localStorage.setItem('farmdrop_auth_user_id', session.user.id);
        if (phone) localStorage.setItem('farmdrop_auth_phone', phone);
      } else {
        setAuthUserId(null);
        setAuthPhone(null);
        localStorage.removeItem('farmdrop_auth_user_id');
        localStorage.removeItem('farmdrop_auth_phone');
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    let refreshTimer: number | undefined;
    const refresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        void fetchCloudSnapshot(authUserId ?? undefined).then((snapshot) => {
          if (!active) return;
          if (snapshot.profiles.length) {
            setProfiles((current) => [...current.filter((item) => !snapshot.profiles.some((remote) => remote.phone === item.phone)), ...snapshot.profiles]);
          }
          setListings((current) => {
            const byId = new Map(current.map((item) => [item.id, item]));
            snapshot.listings.forEach((item) => byId.set(item.id, item));
            return [...byId.values()];
          });
          setReports((current) => {
            const byId = new Map(current.map((item) => [item.id, item]));
            snapshot.reports.forEach((item) => byId.set(item.id, item));
            return [...byId.values()];
          });
          const ownProfile = snapshot.profiles[0];
          if (ownProfile && (authPhone === ownProfile.phone || !localStorage.getItem(STORAGE_KEYS.activePhone))) {
            setActivePhone(ownProfile.phone);
            localStorage.setItem(STORAGE_KEYS.activePhone, ownProfile.phone);
          }
        }).catch((error: unknown) => showCloudFailure('Could not refresh cloud data', error));
      }, 250);
    };
    refresh();
    const unsubscribe = subscribeToFarmDrop(refresh);
    return () => {
      active = false;
      window.clearTimeout(refreshTimer);
      unsubscribe();
    };
  }, [authPhone, authUserId]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.listings, JSON.stringify(listings));
    } catch (error) {
      console.error('Could not save FarmDrop listings locally.', error);
      setLocalStorageError('Could not save listings for offline use. Free device storage and try again.');
    }
  }, [listings]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
    } catch (error) {
      console.error('Could not save FarmDrop profiles locally.', error);
      setLocalStorageError('Could not save profiles on this device. Free device storage and try again.');
    }
  }, [profiles]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.rates, JSON.stringify(rates)), [rates]);
  useEffect(() => {
    try {
      localStorage.setItem(FIELD_NOTES_STORAGE_KEY, JSON.stringify(fieldNotes));
    } catch (error) {
      console.error('Could not save FarmDrop field notes locally.', error);
    }
  }, [fieldNotes]);
  useEffect(() => {
    localStorage.removeItem('farmdrop_free_unlocks_v2');
    localStorage.removeItem('farmdrop_unlocked_contacts_v2');
  }, []);
  useEffect(() => localStorage.setItem(REPORTS_KEY, JSON.stringify(reports)), [reports]);
  useEffect(() => localStorage.setItem(RATES_UPDATED_KEY, ratesUpdatedLabel), [ratesUpdatedLabel]);
  useEffect(() => {
    try {
      localStorage.setItem(DEFAULT_LOCATION_KEY, JSON.stringify(defaultLocation));
    } catch (error) {
      console.error('Could not save the FarmDrop default location.', error);
    }
  }, [defaultLocation]);
  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKED_FARMS_KEY, JSON.stringify(bookmarkedPhones));
    } catch (error) {
      console.error('Could not save FarmDrop bookmarked farms.', error);
    }
  }, [bookmarkedPhones]);
  useEffect(() => {
    try {
      localStorage.setItem(CONSUMER_ALERTS_KEY, JSON.stringify(consumerAlerts));
    } catch (error) {
      console.error('Could not save FarmDrop alert settings.', error);
    }
  }, [consumerAlerts]);
  useEffect(() => {
    const updateScrollState = () => setShowScrollTop(window.scrollY > 300);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  function navigate(tab: MainTab) {
    setActiveTab(tab);
    setScreen('home');
    setSelectedVillage(null);
    setReportingListing(null);
  }

  function backToTab() {
    setScreen('home');
    setReportingListing(null);
  }

  function loginFarmer(phone: string) {
    if (!profiles.some((profile) => profile.phone === phone)) return;
    const activate = (userId: string) => {
      setActivePhone(phone);
      localStorage.setItem(STORAGE_KEYS.activePhone, phone);
      setScreen('home');
      const farmerProfile = profiles.find((profile) => profile.phone === phone);
      if (farmerProfile && !userId.startsWith('local:')) {
        void saveCloudProfile(farmerProfile, userId).catch((error: unknown) => showCloudFailure('Could not sync farmer profile', error));
      }
    };
    if (authPhone === phone && authUserId) {
      activate(authUserId);
      return;
    }
    setPendingAuthAction(() => activate);
    setOtpPhoneHint(phone);
    setRequiredOtpPhone(phone);
    setOtpOpen(true);
  }

  function registerFarmer(profile: FarmerProfile) {
    if (profile.farmAcres < 0.5 || profile.farmAcres > MAX_FARM_ACRES) return;
    const existing = profiles.find((item) => item.phone === profile.phone);
    if (existing) {
      loginFarmer(existing.phone);
      return;
    }
    setProfiles((current) => [...current, profile]);
    setPendingAuthAction(() => (userId: string) => {
      setActivePhone(profile.phone);
      localStorage.setItem(STORAGE_KEYS.activePhone, profile.phone);
      setScreen('home');
      if (!userId.startsWith('local:')) {
        void saveCloudProfile(profile, userId).catch((error: unknown) => showCloudFailure('Could not sync farmer profile', error));
      }
    });
    setOtpPhoneHint(profile.phone);
    setRequiredOtpPhone(profile.phone);
    setOtpOpen(true);
  }

  function logoutFarmer() {
    setActivePhone(null);
    localStorage.removeItem(STORAGE_KEYS.activePhone);
    if (isSupabaseConfigured) {
      void supabase.auth.signOut().catch((error: unknown) => showCloudFailure('Could not sign out', error));
    } else {
      setAuthUserId(null);
      setAuthPhone(null);
      localStorage.removeItem('farmdrop_auth_user_id');
      localStorage.removeItem('farmdrop_auth_phone');
    }
    setScreen('home');
  }

  function updatePhonePrivacy(sharePhone: boolean) {
    if (!activeProfile) return;
    const updatedProfile = { ...activeProfile, sharePhone };
    setProfiles((current) => current.map((profile) => profile.phone === activeProfile.phone ? updatedProfile : profile));
    setListings((current) => current.map((listing) => listing.ownerPhone === activeProfile.phone ? { ...listing, sharePhone } : listing));
    if (authUserId && !authUserId.startsWith('local:') && authPhone === activeProfile.phone) {
      void saveCloudProfile(updatedProfile, authUserId).catch((error: unknown) => showCloudFailure('Could not sync farmer privacy settings', error));
      listings.filter((listing) => listing.ownerPhone === activeProfile.phone).forEach((listing) => {
        void saveCloudListing({ ...listing, sharePhone }, authUserId).then((synced) => {
          setListings((current) => current.map((item) => item.id === synced.id ? synced : item));
        }).catch((error: unknown) => showCloudFailure('Could not sync listing privacy settings', error));
      });
    }
  }

  function addFarmListing(listing: FarmListing, verifiedPhone?: string, verifiedUserId?: string): 'added' | 'overlap' | 'acreage' | 'suspended' | 'invalid' | 'auth-required' {
    if (!activeProfile || activeProfile.phone !== listing.ownerPhone) return 'invalid';
    const currentAuthId = verifiedUserId ?? authUserId;
    const currentAuthPhone = verifiedPhone ?? authPhone;
    if (!currentAuthId || currentAuthPhone !== activeProfile.phone) {
      setPendingListing(listing);
      setOtpPhoneHint(activeProfile.phone);
      setRequiredOtpPhone(activeProfile.phone);
      setOtpOpen(true);
      return 'auth-required';
    }
    if (listings.some((item) => item.ownerPhone === activeProfile.phone && item.suspended)) return 'suspended';
    const now = Date.now();
    const capturedAt = Date.parse(listing.photoProofCapturedAt ?? '');
    const createdAt = Date.parse(listing.createdAt ?? '');
    const sowingAt = Date.parse(`${listing.sowingDate}T00:00:00`);
    if (
      !listing.surveyNumber?.trim()
      || listing.latitude === undefined || listing.longitude === undefined
      || !Number.isFinite(listing.latitude) || !Number.isFinite(listing.longitude)
      || listing.latitude < -90 || listing.latitude > 90
      || listing.longitude < -180 || listing.longitude > 180
      || listings.some((item) => item.id === listing.id)
      || !listing.photoProofData?.startsWith('data:image/')
      || !listing.certificateId?.trim()
      || !Number.isFinite(capturedAt) || capturedAt > now + 60_000
      || !Number.isFinite(createdAt) || createdAt > now + 60_000 || createdAt < capturedAt
      || !Number.isFinite(sowingAt) || sowingAt > now + 7 * 24 * 60 * 60 * 1000
      || !Number.isFinite(listing.acreage) || listing.acreage <= 0
      || !Number.isFinite(listing.quantity) || listing.quantity <= 0
      || !Number.isFinite(listing.minQty) || listing.minQty <= 0 || listing.minQty > listing.quantity
      || (listing.freshnessWindow !== undefined && !isHarvestFreshness(listing.freshnessWindow))
      || (listing.stage === 'ready' && !isHarvestFreshness(listing.freshnessWindow))
      || !listing.farmGateTerms
      || typeof listing.farmGateTerms.spotPayment !== 'boolean'
      || typeof listing.farmGateTerms.digitalScale !== 'boolean'
      || typeof listing.farmGateTerms.bringOwnCrates !== 'boolean'
      || listing.stageUpdates?.length
    ) return 'invalid';
    const season = getCropSeason(listing.sowingDate);
    const candidate = { ...listing, season };
    if (hasLandOverlap(candidate, listings)) return 'overlap';
    const usedAcres = listings.filter((item) => item.ownerPhone === activeProfile.phone
      && (item.season ?? getCropSeason(item.sowingDate)) === season)
      .reduce((sum, item) => sum + item.acreage, 0);
    if (listing.acreage <= 0 || usedAcres + listing.acreage > Math.min(activeProfile.farmAcres, MAX_FARM_ACRES)) return 'acreage';
    setListings((current) => [candidate, ...current]);
    if (!currentAuthId.startsWith('local:')) {
      void saveCloudProfile(activeProfile, currentAuthId).catch((error: unknown) => showCloudFailure('Could not sync farmer profile', error));
      void saveCloudListing(candidate, currentAuthId).then((synced) => {
        setListings((current) => current.map((item) => item.id === synced.id ? synced : item));
      }).catch((error: unknown) => showCloudFailure('Could not sync crop listing and certificate', error));
    }
    setScreen('home');
    return 'added';
  }

  function addStageUpdate(listingId: string, update: FarmStageUpdate, verifiedPhone?: string, verifiedUserId?: string) {
    const existing = listings.find((item) => item.id === listingId);
    if (!activeProfile || existing?.ownerPhone !== activeProfile.phone || existing.suspended) return false;
    const currentAuthId = verifiedUserId ?? authUserId;
    const currentAuthPhone = verifiedPhone ?? authPhone;
    const capturedAt = Date.parse(update.capturedAt);
    const previousTimes = [
      existing.photoProofCapturedAt,
      ...(existing.stageUpdates ?? []).filter((item) => !item.demo).map((item) => item.capturedAt),
    ].map((value) => Date.parse(value ?? '')).filter(Number.isFinite);
    const latestCapture = Math.max(0, ...previousTimes);
    if (
      !update.id || (existing.stageUpdates ?? []).some((item) => item.id === update.id)
      || typeof update.photoData !== 'string' || !update.photoData.startsWith('data:image/')
      || !Number.isFinite(capturedAt)
      || (!update.demo && (capturedAt > Date.now() + 60_000 || capturedAt <= latestCapture))
      || (update.demo && !import.meta.env.DEV)
      || !Number.isFinite(update.latitude) || update.latitude < -90 || update.latitude > 90
      || !Number.isFinite(update.longitude) || update.longitude < -180 || update.longitude > 180
    ) return false;
    if (!currentAuthId || currentAuthPhone !== activeProfile.phone) {
      setPendingAuthAction(() => (userId: string) => { addStageUpdate(listingId, update, activeProfile.phone, userId); });
      setOtpPhoneHint(activeProfile.phone);
      setRequiredOtpPhone(activeProfile.phone);
      setOtpOpen(true);
      return true;
    }
    setListings((current) => current.map((item) => item.id === listingId
      ? {
        ...item,
        stageUpdates: [...(item.stageUpdates ?? []), update],
        ...(update.kind === 'harvest' ? { stockConfirmedAt: update.capturedAt } : {}),
      }
      : item));
    if (!currentAuthId.startsWith('local:')) {
      void saveCloudListing({
        ...existing,
        stageUpdates: [...(existing.stageUpdates ?? []), update],
        ...(update.kind === 'harvest' ? { stockConfirmedAt: update.capturedAt } : {}),
      }, currentAuthId).then((synced) => {
        setListings((current) => current.map((item) => item.id === synced.id ? synced : item));
      }).catch((error: unknown) => showCloudFailure('Could not sync field stage evidence', error));
    }
    return true;
  }

  function confirmListingStock(listingId: string) {
    if (!activeProfile) return;
    const existing = listings.find((item) => item.id === listingId);
    if (!existing || existing.ownerPhone !== activeProfile.phone || existing.stage !== 'ready' || existing.suspended) return;
    const updated = { ...existing, stockConfirmedAt: new Date().toISOString() };
    setListings((current) => current.map((item) => item.id === listingId ? updated : item));
    if (authUserId && !authUserId.startsWith('local:') && authPhone === activeProfile.phone) {
      void saveCloudListing(updated, authUserId).then((synced) => {
        setListings((current) => current.map((item) => item.id === synced.id ? synced : item));
      }).catch((error: unknown) => showCloudFailure('Could not sync stock confirmation', error));
    }
  }

  function addFieldNote(draft: FarmerFieldNoteDraft) {
    if (!activeProfile || !isVerifiedDistrictFarmer(activeProfile, listings)) return false;
    const cropName = draft.cropName.trim();
    const noteText = draft.note.trim();
    if (cropName.length < 2 || cropName.length > 60 || noteText.length < 12 || noteText.length > 240) return false;
    const note: FarmerFieldNote = {
      id: `field-note-${activeProfile.phone}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ownerPhone: activeProfile.phone,
      farmer: activeProfile.name,
      state: activeProfile.state,
      district: activeProfile.district,
      mandal: activeProfile.mandal,
      village: activeProfile.village,
      cropName,
      note: noteText,
      createdAt: new Date().toISOString(),
    };
    setFieldNotes((current) => [note, ...current]);
    return true;
  }

  function saveRates(nextRates: DailyRate[]) {
    setRates(nextRates);
    const time = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    setRatesUpdatedLabel(`Today, ${time}`);
    setScreen('home');
  }

  function saveReport(report: TraderReportRecord, verifiedUserId?: string): { count: number; suspended: boolean; authRequired?: boolean } {
    const currentAuthId = verifiedUserId ?? authUserId;
    if (!currentAuthId || (!verifiedUserId && !authPhone)) {
      setOtpPhoneHint('');
      setRequiredOtpPhone(undefined);
      setOtpOpen(true);
      return { count: reports.filter((item) => item.ownerPhone === report.ownerPhone).length, suspended: false, authRequired: true };
    }
    const nextReports = [report, ...reports];
    setReports(nextReports);
    void saveCloudReport(report, currentAuthId).catch((error: unknown) => showCloudFailure('Could not sync anti-middleman report', error));
    const farmerReports = nextReports.filter((item) => item.ownerPhone === report.ownerPhone).length;
    if (farmerReports >= 3) {
      setListings((current) => current.map((item) => item.ownerPhone === report.ownerPhone
        ? { ...item, suspended: true }
        : item));
    }
    return { count: farmerReports, suspended: farmerReports >= 3 };
  }

  function completePhoneAuth(phone: string, userId: string) {
    setAuthUserId(userId);
    setAuthPhone(phone);
    localStorage.setItem('farmdrop_auth_user_id', userId);
    localStorage.setItem('farmdrop_auth_phone', phone);
    if (activeProfile?.phone === phone && !userId.startsWith('local:')) {
      void saveCloudProfile(activeProfile, userId).catch((error: unknown) => showCloudFailure('Could not sync farmer profile', error));
    }
    setOtpOpen(false);
    if (pendingListing) {
      const listing = pendingListing;
      setPendingListing(null);
      addFarmListing(listing, phone, userId);
    }
    if (pendingAuthAction) {
      const action = pendingAuthAction;
      setPendingAuthAction(null);
      action(userId);
    }
  }

  function signOut() {
    logoutFarmer();
  }

  function requestSignIn() {
    setOtpPhoneHint(activeProfile?.phone ?? '');
    setRequiredOtpPhone(undefined);
    setOtpOpen(true);
  }

  const sharedProps = { language };

  return (
    <div className="min-h-screen bg-[#f7f8f3] pb-24 text-[#24352a] md:pb-8">
      <FarmDropHeader
        activeTab={activeTab}
        language={language}
        onOpenProfile={() => setProfileMenuOpen(true)}
        onTabChange={navigate}
      />
      {localStorageError && <div className="mx-auto mt-3 flex max-w-7xl items-start justify-between gap-3 px-4 sm:px-6 lg:px-8" role="alert">
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">{localStorageError}</p>
        <button aria-label="Dismiss local storage warning" className="rounded-lg px-3 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100" onClick={() => setLocalStorageError('')} type="button">Dismiss</button>
      </div>}
      <ProfileMenu
        alerts={consumerAlerts}
        bookmarkedPhones={bookmarkedPhones}
        defaultLocation={defaultLocation}
        language={language}
        listings={listings}
        onAlertsChange={setConsumerAlerts}
        onClose={closeProfileMenu}
        onLanguageChange={setLanguage}
        onSaveLocation={setDefaultLocation}
        onToggleBookmark={toggleBookmark}
        profile={activeProfile}
        authenticated={Boolean(authUserId && authPhone)}
        onSignIn={requestSignIn}
        onSignOut={signOut}
        open={profileMenuOpen}
      />

      {activeTab === 'verify' ? (
        <VerifyPortal listings={listings} language={language} />
      ) : activeTab === 'villages' && screen === 'village-detail' && selectedVillage ? (
        <VillageDetail
          groupKey={selectedVillage}
          listings={listings}
          rates={rates}
          bookmarkedPhones={bookmarkedPhones}
          {...sharedProps}
          onBack={backToTab}
          onToggleBookmark={toggleBookmark}
          onReport={(listing) => { setReportingListing(listing); setScreen('trader-report'); }}
        />
      ) : activeTab === 'villages' && screen === 'trader-report' && reportingListing ? (
        <TraderReport listing={reportingListing} {...sharedProps} onBack={backToTab} onSubmit={saveReport} />
      ) : activeTab === 'villages' ? (
        <VillageDirectory
          listings={listings}
          rates={rates}
          profile={activeProfile}
          fieldNotes={fieldNotes}
          buyerType={buyerType}
          bookmarkedPhones={bookmarkedPhones}
          defaultLocation={defaultLocation}
          onBuyerType={setBuyerType}
          onToggleBookmark={toggleBookmark}
          onAddFieldNote={addFieldNote}
          onOpenFarmerPortal={() => navigate('farmer')}
          {...sharedProps}
          onVillage={(key) => { setSelectedVillage(key); setScreen('village-detail'); }}
        />
      ) : activeTab === 'rates' && screen === 'rates-edit' ? (
        <RateEditor rates={rates} {...sharedProps} onBack={backToTab} onSave={saveRates} />
      ) : activeTab === 'rates' ? (
        <RatesBoard rates={rates} updatedLabel={ratesUpdatedLabel} {...sharedProps} onEdit={() => setScreen('rates-edit')} />
      ) : (
        <FarmerPortal
          profile={activeProfile}
          profiles={profiles}
          listings={listings}
          fieldNotes={fieldNotes}
          rates={rates}
          entryOpen={screen === 'farmer-entry'}
          isSuspended={listings.some((listing) => listing.ownerPhone === activeProfile?.phone && listing.suspended)}
          reportCount={reports.filter((report) => report.ownerPhone === activeProfile?.phone).length}
          {...sharedProps}
          onLogin={loginFarmer}
          onRegister={registerFarmer}
          onLogout={logoutFarmer}
          onPrivacyChange={updatePhonePrivacy}
          onAddListing={addFarmListing}
          onAddStageUpdate={addStageUpdate}
          onConfirmStock={confirmListingStock}
          onAddFieldNote={addFieldNote}
          onEnter={() => setScreen('farmer-entry')}
          onBack={backToTab}
        />
      )}

      <footer className="border-t border-[#e6e9df] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-stone-600"><FarmDropLogo className="h-8 w-8 shrink-0 rounded-lg object-contain bg-white border border-green-200 p-0.5 shadow-xs" />FarmDrop</div>
          <span>Built for direct farm trade in Andhra Pradesh and Telangana.</span>
        </div>
      </footer>
      {showScrollTop && <button
        aria-label={language === 'te' ? 'పైకి వెళ్లండి' : 'Scroll to top'}
        className="fixed bottom-24 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-green-800 bg-white/95 px-4 py-2.5 text-sm font-extrabold text-green-900 shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:bg-green-50 md:bottom-7 md:right-7"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        type="button"
      >
        ↑ {language === 'te' ? 'పైకి' : 'Top'}
      </button>}
      {otpOpen && <PhoneOtpSheet
        phoneHint={otpPhoneHint}
        requiredPhone={requiredOtpPhone}
        onAuthenticated={completePhoneAuth}
        onClose={() => { setOtpOpen(false); setPendingListing(null); setPendingAuthAction(null); }}
      />}
    </div>
  );
}
