import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowRight, BadgeCheck, CalendarDays, Check, ChevronDown, Clock3, Copy,
  Filter, Heart, MapPin, Search, ShieldAlert, ShoppingBasket, Truck, Users,
} from 'lucide-react';
import CropThumb from '@/components/CropThumb';
import FarmerFieldNotes from '@/components/FarmerFieldNotes';
import HarvestFreshnessBadge from '@/components/HarvestFreshnessBadge';
import ResponsiveSheet from '@/components/ResponsiveSheet';
import { getMandalsForDistrict, STATES } from '@/lib/apTsLocations';
import { CROPS, DISTRICTS, formatDate, getCertificateStatus, getListingCrop, getListingFreshness, getListingRetailPrice, isStockConfirmationExpired } from '@/lib/farmdropData';
import type { BuyerType, CropCategory, CropKey, CropStage, DailyRate, FarmListing, FarmerProfile, Language } from '@/lib/farmdropData';
import type { DefaultLocation } from '@/lib/consumerPreferences';
import type { FarmerFieldNote, FarmerFieldNoteDraft } from '@/lib/fieldNotes';

const STAGE_LABELS: Record<Language, Record<CropStage, string>> = {
  en: { ready: 'Ready to Harvest Now', growing: 'Coming Soon · Growing', sowing: 'Sowing This Week' },
  te: { ready: 'ఇప్పుడే కోతకు సిద్ధం', growing: 'త్వరలో · సాగులో ఉంది', sowing: 'ఈ వారం విత్తనం' },
};

interface PreBookState {
  counts: Record<string, number>;
  notified: string[];
}

const PREBOOK_STORAGE_KEY = 'farmdrop_prebook_interest_v1';
function readPreBookState(): PreBookState {
  const stored = localStorage.getItem(PREBOOK_STORAGE_KEY);
  if (!stored) return { counts: {}, notified: [] };
  try {
    const parsed: unknown = JSON.parse(stored);
    if (parsed && typeof parsed === 'object' && 'counts' in parsed && 'notified' in parsed) {
      const state = parsed as PreBookState;
      if (state.counts && typeof state.counts === 'object' && Array.isArray(state.notified)) return state;
    }
    console.warn('Invalid FarmDrop pre-book interest data; starting with empty counters.');
  } catch (error) {
    console.warn('Could not read FarmDrop pre-book interest data.', error);
  }
  return { counts: {}, notified: [] };
}

function StagePill({ stage, language }: { stage: CropStage; language: Language }) {
  const classes = stage === 'ready'
    ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
    : stage === 'growing'
      ? 'bg-amber-50 text-amber-800 ring-amber-200'
      : 'bg-stone-100 text-stone-700 ring-stone-200';
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ring-1 ring-inset ${classes}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{STAGE_LABELS[language][stage]}</span>;
}

interface DirectoryProps {
  listings: FarmListing[];
  fieldNotes: FarmerFieldNote[];
  profile: FarmerProfile | null;
  rates: DailyRate[];
  language: Language;
  buyerType: BuyerType;
  onBuyerType: (type: BuyerType) => void;
  onVillage: (key: string) => void;
  defaultLocation: DefaultLocation;
  bookmarkedPhones: string[];
  onToggleBookmark: (phone: string) => void;
  onAddFieldNote: (draft: FarmerFieldNoteDraft) => boolean;
  onOpenFarmerPortal: () => void;
}

export function VillageDirectory({
  listings, rates, language, buyerType, onBuyerType, onVillage, defaultLocation,
  bookmarkedPhones, onToggleBookmark, fieldNotes, profile, onAddFieldNote, onOpenFarmerPortal,
}: DirectoryProps) {
  const [state, setState] = useState(defaultLocation.state || 'All states');
  const [district, setDistrict] = useState(defaultLocation.district || 'All districts');
  const [mandalFilter, setMandalFilter] = useState(defaultLocation.mandal);
  const [query, setQuery] = useState('');
  const [crop, setCrop] = useState<CropKey | 'custom' | 'all'>('all');
  const [cropCategory, setCropCategory] = useState<CropCategory | 'all'>('all');
  const [radarMode, setRadarMode] = useState<'ready' | 'cultivating'>('ready');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [preBookState, setPreBookState] = useState(readPreBookState);
  const [shareMessage, setShareMessage] = useState('');
  const [poolOrderKey, setPoolOrderKey] = useState<string | null>(null);
  const words = language === 'te';
  const readyFarmCount = new Set(listings
    .filter((listing) => !listing.suspended && listing.stage === 'ready' && !isStockConfirmationExpired(listing))
    .map((listing) => listing.ownerPhone)).size;
  const cultivatingEntryCount = listings.filter((listing) => !listing.suspended && listing.stage !== 'ready').length;
  const verifiedKauluLogCount = listings.filter((listing) => !listing.suspended && getCertificateStatus(listing) === 'verified').length;

  useEffect(() => {
    setState(defaultLocation.state || 'All states');
    setDistrict(defaultLocation.district || 'All districts');
    setMandalFilter(defaultLocation.mandal);
  }, [defaultLocation]);
  const filtered = useMemo(() => listings.filter((listing) => {
    const text = `${listing.village} ${listing.mandal} ${listing.district}`.toLowerCase();
    return !listing.suspended
      && (state === 'All states' || listing.state === state)
      && (district === 'All districts' || listing.district === district)
      && (!mandalFilter.trim() || listing.mandal.toLocaleLowerCase().includes(mandalFilter.trim().toLocaleLowerCase()))
      && (cropCategory === 'all' || (listing.crop === 'custom'
        ? listing.customCropCategory === cropCategory
        : CROPS.find((item) => item.key === listing.crop)?.category === cropCategory))
      && (crop === 'all' || listing.crop === crop)
      && (!urgentOnly || (listing.stage === 'ready'
        && !isStockConfirmationExpired(listing)
        && getListingFreshness(listing) === '24h'))
      && (radarMode === 'ready'
        ? listing.stage === 'ready'
        : listing.stage !== 'ready')
      && (!query.trim() || text.includes(query.trim().toLowerCase()));
  }), [crop, cropCategory, district, listings, mandalFilter, query, radarMode, state, urgentOnly]);

  const readyStockByVillage = useMemo(() => {
    const stock = new Map<string, { quantity: number; farmers: Set<string> }>();
    listings.filter((listing) => !listing.suspended && listing.stage === 'ready' && !isStockConfirmationExpired(listing))
      .forEach((listing) => {
        const key = `${listing.state}|${listing.district}|${listing.mandal}|${listing.village}`;
        const group = stock.get(key) ?? { quantity: 0, farmers: new Set<string>() };
        group.quantity += listing.quantity;
        group.farmers.add(listing.ownerPhone);
        stock.set(key, group);
      });
    return stock;
  }, [listings]);
  const clusters = useMemo(() => {
    const map = new Map<string, FarmListing[]>();
    filtered.forEach((listing) => {
      const key = `${listing.state}|${listing.district}|${listing.mandal}|${listing.village}`;
      map.set(key, [...(map.get(key) ?? []), listing]);
    });
    return [...map.entries()].map(([key, group]) => {
      const currentItems = group.filter((item) => !isStockConfirmationExpired(item));
      const priceItems = currentItems.length ? currentItems : group;
      const allReadyStock = readyStockByVillage.get(key);
      return {
        key,
        items: group,
        state: group[0].state,
        district: group[0].district,
        mandal: group[0].mandal,
        village: group[0].village,
        quantity: currentItems.reduce((sum, item) => sum + item.quantity, 0),
        confirmingCount: group.filter((item) => isStockConfirmationExpired(item)).length,
        crops: [...new Map(group.map((item) => [
          item.crop === 'custom' ? `custom:${item.customCropName?.toLocaleLowerCase() ?? ''}` : item.crop,
          item,
        ])).values()],
        stage: group.some((item) => item.stage === 'ready') ? 'ready' as CropStage
          : group.some((item) => item.stage === 'growing') ? 'growing' as CropStage : 'sowing' as CropStage,
        verifiedFarmCount: new Set(group.filter((item) => getCertificateStatus(item) === 'verified').map((item) => item.ownerPhone)).size,
        directPrice: Math.round(priceItems.reduce((sum, item) => sum + item.price, 0) / priceItems.length),
        retailPrice: Math.round(priceItems.reduce((sum, item) => sum + getListingRetailPrice(item, rates), 0) / priceItems.length),
        minQty: Math.max(...group.map((item) => item.minQty)),
        urgentCount: group.filter((item) => item.stage === 'ready'
          && !isStockConfirmationExpired(item)
          && getListingFreshness(item) === '24h').length,
        combinedReadyStock: allReadyStock?.quantity ?? 0,
        readyFarmerCount: allReadyStock?.farmers.size ?? 0,
      };
    });
  }, [filtered, rates, readyStockByVillage]);

  const mandalRadars = useMemo(() => {
    const groups = new Map<string, FarmListing[]>();
    filtered.forEach((listing) => {
      const key = `${listing.state}|${listing.district}|${listing.mandal}`;
      groups.set(key, [...(groups.get(key) ?? []), listing]);
    });
    return [...groups.entries()].map(([key, group]) => {
      const harvestDates = group.map((item) => item.expectedHarvestDate).filter(Boolean).sort();
      return {
        key,
        state: group[0].state,
        district: group[0].district,
        mandal: group[0].mandal,
        acreage: group.reduce((sum, item) => sum + item.acreage, 0),
        expectedHarvestDate: harvestDates[0],
        farms: new Set(group.map((item) => item.ownerPhone)).size,
        phones: [...new Set(group.map((item) => item.ownerPhone))],
        villages: new Set(group.map((item) => item.village)).size,
        crops: [...new Map(group.map((item) => [
          item.crop === 'custom' ? `custom:${item.customCropName?.toLocaleLowerCase() ?? ''}` : item.crop,
          item,
        ])).values()],
      };
    }).sort((left, right) => left.expectedHarvestDate.localeCompare(right.expectedHarvestDate));
  }, [filtered]);
  const selectedPoolCluster = clusters.find((cluster) => cluster.key === poolOrderKey);
  const noActiveListingsInMandal = Boolean(mandalFilter.trim()) && !listings.some((listing) => (
    !listing.suspended
    && (state === 'All states' || listing.state === state)
    && (district === 'All districts' || listing.district === district)
    && listing.mandal.toLocaleLowerCase().includes(mandalFilter.trim().toLocaleLowerCase())
  ));

  const districtOptions = useMemo(() => state === 'All states'
    ? [...new Set(STATES.flatMap((item) => DISTRICTS[item]))]
    : DISTRICTS[state] ?? [], [state]);
  const mandalOptions = useMemo(() => {
    if (district !== 'All districts') return getMandalsForDistrict(district);
    const districts = state === 'All states' ? districtOptions : DISTRICTS[state] ?? [];
    return [...new Set(districts.flatMap((item) => getMandalsForDistrict(item)))];
  }, [district, districtOptions, state]);

  function addPreBookInterest(key: string) {
    if (preBookState.notified.includes(key)) return;
    const next: PreBookState = {
      counts: { ...preBookState.counts, [key]: (preBookState.counts[key] ?? 0) + 1 },
      notified: [...preBookState.notified, key],
    };
    try {
      localStorage.setItem(PREBOOK_STORAGE_KEY, JSON.stringify(next));
      setPreBookState(next);
    } catch (error) {
      console.error('Could not save FarmDrop harvest notification locally.', error);
      setShareMessage(words ? 'నోటిఫికేషన్‌ను ఈ పరికరంలో సేవ్ చేయలేకపోయాం.' : 'Could not save this harvest notification on this device.');
    }
  }

  function resetFilters() {
    setState('All states');
    setDistrict('All districts');
    setMandalFilter('');
    setQuery('');
    setCrop('all');
    setCropCategory('all');
    setUrgentOnly(false);
  }

  function selectRadarMode(mode: 'ready' | 'cultivating') {
    setUrgentOnly(false);
    setRadarMode(mode);
    document.getElementById('live-crop-radar-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function sharePoolOrder(cluster: (typeof clusters)[number]) {
    const link = `${window.location.origin}/?village=${encodeURIComponent(cluster.village)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${cluster.village} pool order · FarmDrop`,
          text: `Join a direct farm-gate group order from ${cluster.village}, ${cluster.mandal}.`,
          url: link,
        });
        setShareMessage(words ? 'గ్రూప్ ఆర్డర్ లింక్ షేర్ అయింది.' : 'Pool-order link shared.');
        setPoolOrderKey(null);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(link);
        setShareMessage(words ? 'గ్రూప్ ఆర్డర్ లింక్ కాపీ అయింది.' : 'Pool-order link copied for sharing.');
        setPoolOrderKey(null);
      } else {
        setShareMessage(words ? 'షేర్ చేయడానికి ఈ లింక్‌ను కాపీ చేయండి.' : `Share this village link: ${link}`);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Could not share FarmDrop pool-order link.', error);
      setShareMessage(words ? 'గ్రూప్ ఆర్డర్ లింక్‌ను షేర్ చేయలేకపోయాం.' : 'Could not share the pool-order link.');
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <section aria-label="Live Field Pulse" className="relative isolate overflow-hidden rounded-2xl border border-emerald-900/30 p-6 sm:p-8">
        <img
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          decoding="async"
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-green-950/85 via-green-900/75 to-emerald-900/65" />
        <div className="relative z-10">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{words ? 'మీ జిల్లాలో నేడు సాగవుతున్న పంటలు' : 'What’s Growing Across Your District Today'}</h1>
        <p className="mt-1 text-sm text-green-100 sm:text-base">{words
          ? 'ప్రతి మండలంలో విత్తన లాగ్‌లు, రాబోయే కోత తేదీలు, ధృవీకరించిన సాగుదారుల రికార్డులను తెలుసుకోండి.'
          : 'Track live sowing logs, upcoming harvest dates, and verified cultivator records across every mandal.'}</p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            aria-label={`${words ? 'కోతకు సిద్ధం' : 'Ready for Pickup'}: ${readyFarmCount}`}
            aria-pressed={radarMode === 'ready'}
            className={`fd-3d-card flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/60 p-4 text-left shadow-[0_10px_25px_-5px_rgba(0,0,0,0.25),0_4px_0_0_#15803d] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_18px_32px_-8px_rgba(0,0,0,0.35),0_6px_0_0_#15803d] active:translate-y-0.5 active:shadow-[0_4px_10px_rgba(0,0,0,0.2)] ${radarMode === 'ready' ? 'bg-white ring-2 ring-emerald-400' : 'bg-white/95'}`}
            onClick={() => selectRadarMode('ready')}
            type="button"
          >
            <span className="min-w-0">
              <span className="block font-semibold text-gray-900">{words ? 'కోతకు సిద్ధం' : 'Ready for Pickup'}</span>
              <span className="mt-1 block text-xs text-gray-600">{words ? 'పికప్‌కు సిద్ధమైన పొలాలు' : 'Farms with crops ready now'}</span>
            </span>
            <span className="shrink-0 text-3xl font-extrabold text-green-700">{readyFarmCount}</span>
          </button>
          <button
            aria-label={`${words ? 'సాగులో ఉన్నవి' : 'Currently Cultivating'}: ${cultivatingEntryCount}`}
            aria-pressed={radarMode === 'cultivating'}
            className={`fd-3d-card flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/60 p-4 text-left shadow-[0_10px_25px_-5px_rgba(0,0,0,0.25),0_4px_0_0_#15803d] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_18px_32px_-8px_rgba(0,0,0,0.35),0_6px_0_0_#15803d] active:translate-y-0.5 active:shadow-[0_4px_10px_rgba(0,0,0,0.2)] ${radarMode === 'cultivating' ? 'bg-white ring-2 ring-emerald-400' : 'bg-white/95'}`}
            onClick={() => selectRadarMode('cultivating')}
            type="button"
          >
            <span className="min-w-0">
              <span className="block font-semibold text-gray-900">{words ? 'సాగులో ఉన్నవి' : 'Currently Cultivating'}</span>
              <span className="mt-1 block text-xs text-gray-600">{words ? 'విత్తనం / పెరుగుదల నమోదు' : 'Active sowing and growing entries'}</span>
            </span>
            <span className="shrink-0 text-3xl font-extrabold text-green-700">{cultivatingEntryCount}</span>
          </button>
          <button
            aria-label={`${words ? 'కౌలు రైతు రికార్డులు' : 'Kaulu Rythu Logs'}: ${verifiedKauluLogCount}`}
            className="fd-3d-card flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/95 p-4 text-left shadow-[0_10px_25px_-5px_rgba(0,0,0,0.25),0_4px_0_0_#15803d] backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 hover:shadow-[0_18px_32px_-8px_rgba(0,0,0,0.35),0_6px_0_0_#15803d] active:translate-y-0.5 active:shadow-[0_4px_10px_rgba(0,0,0,0.2)]"
            onClick={onOpenFarmerPortal}
            type="button"
          >
            <span className="min-w-0">
              <span className="block font-semibold text-gray-900">{words ? 'కౌలు రైతు రికార్డులు' : 'Kaulu Rythu Logs'}</span>
              <span className="mt-1 block text-xs text-gray-600">{words ? 'బహుళ-దశల ధృవీకరించిన లాగ్‌లు' : 'Multi-stage verified cultivation logs'}</span>
            </span>
            <span className="shrink-0 text-3xl font-extrabold text-green-700">{verifiedKauluLogCount}</span>
          </button>
        </div>
        </div>
      </section>
      {shareMessage && <p className="mt-3 rounded-xl bg-green-50 px-4 py-3 text-xs font-semibold text-green-900" role="status">{shareMessage}</p>}

      <section aria-label="Buyer type" className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#e6e9df] bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex gap-2">
          <button onClick={() => onBuyerType('household')} className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:flex-none sm:px-4 sm:text-sm ${buyerType === 'household' ? 'bg-[#174b2b] text-white shadow-sm' : 'bg-stone-50 text-stone-600 hover:bg-stone-100'}`} type="button"><ShoppingBasket className="mr-1.5 inline h-4 w-4" />{words ? 'ఇంటి కొనుగోలు · రిటైల్' : 'Household · Retail Qty'}</button>
          <button onClick={() => onBuyerType('retailer')} className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:flex-none sm:px-4 sm:text-sm ${buyerType === 'retailer' ? 'bg-[#174b2b] text-white shadow-sm' : 'bg-stone-50 text-stone-600 hover:bg-stone-100'}`} type="button"><Truck className="mr-1.5 inline h-4 w-4" />{words ? 'రిటైలర్ · హోల్‌సేల్' : 'Retailer / Bulk Buyer'}</button>
        </div>
        <span className="text-xs font-medium text-stone-500">{buyerType === 'household' ? (words ? 'కనీస ఆర్డర్ 2 కేజీలు' : 'Retail pickup from 2 kg') : (words ? '25 కేజీల నుండి · 8% బల్క్ ఆదా' : '25 kg minimum · 8% bulk savings')}</span>
      </section>

      <div className="sticky top-0 z-20 -mx-4 mt-5 border-y border-[#e6e9df] bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <section className="rounded-2xl border border-[#e6e9df] bg-white p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-700"><Filter className="h-4 w-4 text-green-700" />{words ? 'మీకు దగ్గరలో పంటలు' : 'Find crops near you'}</div>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {([
            { key: 'vegetables', en: 'Vegetables', te: 'కూరగాయలు' },
            { key: 'fruits', en: 'Fruits', te: 'పండ్లు' },
            { key: 'aqua', en: 'Aqua', te: 'ఆక్వా' },
            { key: 'grains', en: 'Grains & Cash Crops', te: 'ధాన్యాలు & వాణిజ్య పంటలు' },
          ] as Array<{ key: CropCategory; en: string; te: string }>).map((item) => (
            <button aria-pressed={cropCategory === item.key} className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold ${cropCategory === item.key ? 'bg-green-800 text-white' : 'bg-stone-100 text-stone-600'}`} key={item.key} onClick={() => { setCropCategory(item.key); setCrop('all'); }} type="button">{words ? item.te : item.en}</button>
          ))}
        </div>
        {radarMode === 'ready' && <button aria-pressed={urgentOnly} className={`mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-extrabold transition ${urgentOnly ? 'border-red-700 bg-red-700 text-white' : 'border-red-200 bg-red-50 text-red-900 hover:border-red-400'}`} onClick={() => setUrgentOnly((current) => !current)} type="button">⚡ Urgent 24h Harvests</button>}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative">
            <span className="sr-only">State</span>
            <select className="w-full appearance-none rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 pr-9 text-sm text-stone-700 outline-none focus:border-green-600" value={state} onChange={(event) => { setState(event.target.value); setDistrict('All districts'); setMandalFilter(''); }}>
              <option>All states</option>{STATES.map((name) => <option key={name}>{name}</option>)}
            </select><ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-stone-500" />
          </label>
          <label className="relative">
            <span className="sr-only">District</span>
            <select className="w-full appearance-none rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 pr-9 text-sm text-stone-700 outline-none focus:border-green-600" value={district} onChange={(event) => { setDistrict(event.target.value); setMandalFilter(''); }}>
              <option>All districts</option>{districtOptions.map((name) => <option key={name}>{name}</option>)}
            </select><ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-stone-500" />
          </label>
          <label className="relative">
            <span className="sr-only">Search or enter mandal</span><Search className="absolute left-3 top-3.5 h-4 w-4 text-stone-400" />
            <input autoComplete="off" className="w-full rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-3 text-sm outline-none placeholder:text-stone-400 focus:border-green-600" list="buyer-mandal-options" placeholder={words ? 'మండలం ఎంచుకోండి / నమోదు చేయండి' : 'Search or enter mandal…'} value={mandalFilter} onChange={(event) => setMandalFilter(event.target.value)} />
            <datalist id="buyer-mandal-options">{mandalOptions.map((name) => <option key={name} value={name} />)}</datalist>
          </label>
          <label className="relative">
            <span className="sr-only">Search village or mandal</span><Search className="absolute left-3 top-3.5 h-4 w-4 text-stone-400" />
            <input className="w-full rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-3 text-sm outline-none placeholder:text-stone-400 focus:border-green-600" placeholder={words ? 'గ్రామం / మండలం వెతకండి…' : 'Search village or mandal…'} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
      </section>

      <section className="mt-3">
        <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-extrabold text-stone-800">{words ? 'పంటను ఎంచుకోండి' : 'Browse by crop'}</h2><span className="text-xs font-medium text-stone-500">{clusters.length} villages</span></div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => { setCropCategory('all'); setCrop('all'); }} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${crop === 'all' && cropCategory === 'all' ? 'border-green-800 bg-green-800 text-white' : 'border-stone-200 bg-white text-stone-700'}`} type="button">{words ? 'అన్ని పంటలు' : 'All Crops'}</button>
          {CROPS.filter((item) => cropCategory === 'all' || item.category === cropCategory).map((item) => <button key={item.key} onClick={() => setCrop(item.key)} className={`flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold ${crop === item.key ? 'border-green-800 bg-green-800 text-white' : 'border-stone-200 bg-white text-stone-700'}`} type="button"><CropThumb crop={item} className="h-8 w-8 rounded-full" />{words ? item.nameTe : item.name}</button>)}
        </div>
      </section>
      </div>

      <div className="mt-5">
        <FarmerFieldNotes
          districtFilter={district}
          fieldNotes={fieldNotes}
          language={language}
          listings={listings}
          onAddNote={onAddFieldNote}
          profile={profile}
          stateFilter={state}
        />
      </div>

      <section className="mt-5 scroll-mt-24" id="live-crop-radar-results">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><h2 className="text-xl font-extrabold tracking-tight text-stone-900">{words ? 'పంటల ప్రత్యక్ష సమాచారం' : 'Live Crop Radar & Direct Farm-Gate Supply'}</h2><p className="mt-1 text-sm text-stone-500">{radarMode === 'ready' ? (words ? 'పికప్‌కు సిద్ధంగా ఉన్న ధృవీకరించిన స్టాక్.' : 'Current harvest stock, farmer proof status, and transparent direct prices.') : (words ? 'మండలం వారీగా సాగు విస్తీర్ణం, అంచనా కోత తేదీలు.' : 'Cultivation acreage and expected harvest starts, grouped by Mandal.')}</p></div>
          <span className="hidden items-center gap-1.5 text-xs font-medium text-stone-500 sm:flex"><Users className="h-4 w-4" />{radarMode === 'ready' ? `${clusters.length} village clusters` : `${mandalRadars.length} mandals`}</span>
        </div>
        {radarMode === 'ready' ? (
          clusters.length === 0 ? <EmptyRadarState language={language} onReset={resetFilters} selectedMandal={Boolean(mandalFilter.trim())} noActiveListingsInMandal={noActiveListingsInMandal} /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {clusters.map((cluster) => {
                const direct = buyerType === 'retailer' ? Math.round(cluster.directPrice * 0.92) : cluster.directPrice;
                const savings = Math.max(0, cluster.retailPrice - direct);
                const farmerCount = new Set(cluster.items.map((item) => item.ownerPhone)).size;
                const farmPhones = [...new Set(cluster.items.map((item) => item.ownerPhone))];
                const allSaved = farmPhones.every((phone) => bookmarkedPhones.includes(phone));
                return (
                  <article key={cluster.key} className="fd-card-lift overflow-hidden rounded-2xl border border-[#e6e9df] bg-white">
                    <div className="flex items-center justify-between gap-2 px-4 pt-4"><div className="flex flex-wrap gap-2"><StagePill stage="ready" language={language} />{cluster.urgentCount > 0 && <span className="rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-extrabold text-red-900">⚡ Urgent 24h · {cluster.urgentCount}</span>}{cluster.confirmingCount > 0 && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900">Confirming Stock · {cluster.confirmingCount}</span>}</div><div className="flex items-center gap-2"><span className="text-xs font-medium text-stone-500">{cluster.state}</span><button aria-label={`${allSaved ? 'Remove saved' : 'Save'} ${cluster.village} farms`} aria-pressed={allSaved} className={`grid h-9 w-9 place-items-center rounded-full transition ${allSaved ? 'bg-rose-50 text-rose-600' : 'bg-stone-50 text-stone-500 hover:bg-rose-50 hover:text-rose-600'}`} onClick={() => farmPhones.filter((phone) => allSaved || !bookmarkedPhones.includes(phone)).forEach(onToggleBookmark)} title={allSaved ? 'Remove saved farms' : 'Save farms'} type="button"><Heart className={`h-4 w-4 ${allSaved ? 'fill-current' : ''}`} /></button></div></div>
                    <div className="px-4 pt-3"><h3 className="text-lg font-extrabold text-stone-900">{cluster.village}</h3><p className="mt-1 text-xs font-medium text-stone-500">{cluster.mandal} Mandal · {cluster.district} District</p></div>
                    {cluster.readyFarmerCount >= 2 && cluster.combinedReadyStock >= 500 && <div className="mx-4 mt-3 rounded-xl border border-orange-300 bg-orange-50 p-3 text-orange-950 shadow-sm ring-1 ring-inset ring-black/5"><div className="flex items-center gap-2 text-sm font-extrabold"><Truck className="h-5 w-5 shrink-0" />🚛 Shared Truckload Ready</div><p className="mt-1 text-xs font-semibold">Combined Village Stock: {cluster.combinedReadyStock.toLocaleString('en-IN')} kg · {cluster.readyFarmerCount} farmers</p></div>}
                    <div className="flex gap-2 overflow-hidden px-4 py-4">
                      {cluster.crops.slice(0, 4).map((listing) => { const item = getListingCrop(listing); return <div key={listing.id} className="relative h-16 min-w-[4.5rem] overflow-hidden rounded-xl"><CropThumb crop={item} className="h-full w-full" /><span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1 py-1 text-center text-[10px] font-bold text-white">{words ? item.nameTe : item.name}</span></div>; })}
                    </div>
                    <div className="mx-4 rounded-xl bg-[#f5f7f1] p-3">
                      <div className="flex items-center justify-between"><span className="text-xs text-stone-500">{words ? 'అందుబాటులో' : 'Confirmed pickup stock'}</span><strong className="text-sm text-stone-800">{cluster.quantity > 0 ? `${cluster.quantity.toLocaleString('en-IN')} kg` : (words ? 'స్టాక్ నిర్ధారణలో' : 'Confirming Stock · no pickup yet')}</strong></div>
                      <div className="mt-2 grid grid-cols-2 gap-3 border-t border-stone-200 pt-2">
                        <div><div className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">{words ? 'రైతు ధర' : 'Direct farm-gate'}</div><div className="mt-0.5 text-sm font-extrabold text-green-800">₹{direct}<span className="text-[10px] font-medium text-stone-500"> /kg</span></div></div>
                        <div><div className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">{words ? 'రిటైల్ ధర' : 'City retail'}</div><div className="mt-0.5 text-sm font-bold text-stone-700">₹{cluster.retailPrice}<span className="text-[10px] font-medium text-stone-500"> /kg</span></div></div>
                      </div>
                      {cluster.quantity > 0 && <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-800"><ArrowDown className="h-3 w-3" />Save ₹{savings}/kg {buyerType === 'retailer' ? '· bulk rate' : ''}</div>}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-stone-500"><span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{farmerCount} {farmerCount === 1 ? 'farm' : 'farms'} · {cluster.verifiedFarmCount} multi-stage verified</span><span>{buyerType === 'retailer' ? `Min. ${Math.max(25, cluster.minQty)} kg` : `Min. ${cluster.minQty} kg`}</span></div>
                    <div className="grid grid-cols-1 gap-2.5 px-4 pb-4 sm:grid-cols-2">
                      <button onClick={() => onVillage(cluster.key)} className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#174b2b] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#21643a]" type="button">{words ? 'రైతులను చూడండి' : 'View Farmers & Go Direct'}<ArrowRight className="h-4 w-4 shrink-0" /></button>
                      <button disabled={cluster.quantity === 0} onClick={() => setPoolOrderKey(cluster.key)} className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-green-800 px-3 py-3 text-xs font-bold text-green-900 transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-40" type="button"><Copy className="h-4 w-4 shrink-0" />{words ? 'గ్రూప్ ఆర్డర్' : 'Pool Group Order'}</button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : (
          mandalRadars.length === 0 ? <EmptyRadarState language={language} onReset={resetFilters} selectedMandal={Boolean(mandalFilter.trim())} noActiveListingsInMandal={noActiveListingsInMandal} /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {mandalRadars.map((radar) => {
                const notified = preBookState.notified.includes(radar.key);
                const interested = preBookState.counts[radar.key] ?? 0;
                const allSaved = radar.phones.every((phone) => bookmarkedPhones.includes(phone));
                return (
                  <article key={radar.key} className="fd-card-lift overflow-hidden rounded-2xl border border-[#e6e9df] bg-white">
                    <div className="flex items-start justify-between gap-3 border-b border-stone-100 bg-green-50/70 p-4"><div><div className="text-[10px] font-bold uppercase tracking-wide text-green-800">{radar.state} · {radar.district}</div><h3 className="mt-1 text-lg font-extrabold text-stone-900">{radar.mandal} Mandal</h3></div><div className="flex items-center gap-2"><button aria-label={`${allSaved ? 'Remove saved' : 'Save'} ${radar.mandal} farms`} aria-pressed={allSaved} className={`grid h-9 w-9 place-items-center rounded-full ${allSaved ? 'text-rose-600' : 'text-stone-500 hover:text-rose-600'}`} onClick={() => radar.phones.filter((phone) => allSaved || !bookmarkedPhones.includes(phone)).forEach(onToggleBookmark)} type="button"><Heart className={`h-4 w-4 ${allSaved ? 'fill-current' : ''}`} /></button><span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-green-900">{radar.farms} farms</span></div></div>
                    <div className="p-4">
                      <div className="flex items-center justify-between rounded-xl bg-[#f5f7f1] p-3"><span className="text-xs font-semibold text-stone-600">Active cultivation area</span><strong className="text-lg font-extrabold text-green-900">{radar.acreage.toLocaleString('en-IN')} acres</strong></div>
                      <div className="mt-3 flex items-start gap-2 text-sm"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-green-700" /><span><span className="block text-[10px] font-bold uppercase tracking-wide text-stone-500">Expected harvest starts</span><strong className="mt-0.5 block text-stone-800">{radar.expectedHarvestDate ? formatDate(radar.expectedHarvestDate) : 'Date to be confirmed'}</strong></span></div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {radar.crops.slice(0, 4).map((listing) => { const item = getListingCrop(listing); return <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-50 py-1 pl-1 pr-2 text-[10px] font-semibold text-stone-700" key={listing.id}><CropThumb crop={item} className="h-6 w-6 rounded-full" />{words ? item.nameTe : item.name}</span>; })}
                      </div>
                      <p className="mt-3 text-[11px] text-stone-500">{radar.villages} villages · {radar.farms} farms · based on farmer-submitted cultivation entries.</p>
                      <button aria-pressed={notified} className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${notified ? 'bg-green-50 text-green-900 ring-1 ring-green-200' : 'bg-[#174b2b] text-white hover:bg-[#21643a]'}`} onClick={() => addPreBookInterest(radar.key)} type="button"><CalendarDays className="h-4 w-4" />{notified ? (words ? 'నోటిఫికేషన్‌లో ఉన్నారు' : 'Notify Me Saved') : (words ? 'కోతకు ముందస్తు ఆసక్తి' : 'Pre-Book / Notify Me at Harvest')} · {interested} interested</button>
                      <p className="mt-2 text-center text-[10px] text-stone-400">Local demo counter · notification saved on this device only</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        )}
      </section>
      {selectedPoolCluster && <ResponsiveSheet onClose={() => setPoolOrderKey(null)} title={words ? 'గ్రూప్ ఆర్డర్' : 'Pool Group Order'}>
        <p className="text-sm font-bold text-stone-900">{selectedPoolCluster.village}, {selectedPoolCluster.mandal}</p>
        <p className="mt-1 text-xs text-stone-500">{selectedPoolCluster.quantity.toLocaleString('en-IN')} kg confirmed across {new Set(selectedPoolCluster.items.map((item) => item.ownerPhone)).size} farms.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {selectedPoolCluster.crops.map((listing) => {
            const item = getListingCrop(listing);
            return <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-900" key={listing.id}>{words ? item.nameTe : item.name}</span>;
          })}
        </div>
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">{words ? 'ఈ లింక్‌ను గ్రూప్‌తో పంచుకుని రైతులతో నేరుగా పికప్ సమయం, పరిమాణం నిర్ధారించండి.' : 'Share this village link with your group, then coordinate pickup quantity and timing directly with farmers. FarmDrop does not take payment for this demo order.'}</p>
        {shareMessage && <p className="mt-3 text-xs font-semibold text-green-800" role="status">{shareMessage}</p>}
        <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174b2b] px-4 py-3 text-sm font-bold text-white" onClick={() => void sharePoolOrder(selectedPoolCluster)} type="button"><Copy className="h-4 w-4" />{words ? 'లింక్‌ను షేర్ చేయండి' : 'Share Pool Order Link'}</button>
      </ResponsiveSheet>}
    </div>
  );
}

function EmptyRadarState({ language, selectedMandal, noActiveListingsInMandal, onReset }: {
  language: Language;
  selectedMandal: boolean;
  noActiveListingsInMandal: boolean;
  onReset: () => void;
}) {
  const words = language === 'te';
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center sm:p-10">
      <MapPin className="mx-auto h-8 w-8 text-stone-400" />
      <h3 className="mt-3 text-base font-extrabold text-stone-800">{words ? 'క్రియాశీల పంటలు కనబడలేదు' : selectedMandal && noActiveListingsInMandal ? 'No active listings in this mandal yet' : selectedMandal ? 'No listings in this mandal match the selected radar filters' : 'No active listings match these filters'}</h3>
      <p className="mt-1 text-sm text-stone-500">{words ? 'మరొక ప్రాంతాన్ని చూడండి లేదా ఫిల్టర్‌లను రీసెట్ చేయండి.' : 'Try a nearby area or clear the current location and crop filters.'}</p>
      <button className="mt-4 rounded-xl bg-[#174b2b] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#21643a]" onClick={onReset} type="button">{words ? 'ఫిల్టర్‌లను రీసెట్ చేయండి / AP & తెలంగాణ చూడండి' : 'Reset Filters / View All AP & Telangana'}</button>
    </div>
  );
}

interface DetailProps {
  groupKey: string;
  listings: FarmListing[];
  rates: DailyRate[];
  bookmarkedPhones: string[];
  language: Language;
  onBack: () => void;
  onToggleBookmark: (phone: string) => void;
  onReport: (listing: FarmListing) => void;
}

export function VillageDetail({
  groupKey, listings, rates, bookmarkedPhones, language, onBack,
  onToggleBookmark, onReport,
}: DetailProps) {
  const words = language === 'te';
  const items = listings.filter((listing) => `${listing.state}|${listing.district}|${listing.mandal}|${listing.village}` === groupKey);
  const first = items[0];
  const activeItems = items.filter((item) => !item.suspended);
  const availableSupply = activeItems.filter((item) => !isStockConfirmationExpired(item)).reduce((sum, item) => sum + item.quantity, 0);
  const activeFarmCount = new Set(activeItems.map((item) => item.ownerPhone)).size;
  const [shareMessage, setShareMessage] = useState('');
  const [certificateListing, setCertificateListing] = useState<FarmListing | null>(null);
  if (!first) return <div className="mx-auto max-w-4xl px-4 py-8"><BackButton onBack={onBack} language={language} /></div>;
  const shareVillage = async () => {
    const link = `${window.location.origin}/?village=${encodeURIComponent(first.village)}`;
    try {
      if (navigator.share) await navigator.share({ title: `${first.village} village crops · FarmDrop`, text: `Browse direct farm-gate crops from ${first.village}.`, url: link });
      else if (navigator.clipboard) await navigator.clipboard.writeText(link);
      setShareMessage(words ? 'గ్రామ లింక్ షేర్‌కు సిద్ధంగా ఉంది.' : 'Village link copied for your apartment group.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setShareMessage(words ? 'లింక్‌ను షేర్ చేయలేకపోయాం.' : 'Could not share the link. Please try again.');
    }
  };
  return (
    <main className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <BackButton onBack={onBack} language={language} />
      <div className="mt-4 rounded-3xl bg-[#174b2b] px-6 py-7 text-white sm:px-9">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-green-200">{first.district}, {first.state}</div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-extrabold">{first.village}</h1><p className="mt-1 text-sm text-green-100">{first.mandal} Mandal · {activeFarmCount} farms · {availableSupply.toLocaleString('en-IN')} kg confirmed supply{items.some((item) => item.suspended) ? ' · a listing is under review' : ''}</p></div><button onClick={shareVillage} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold ring-1 ring-white/20 hover:bg-white/15" type="button"><Copy className="h-4 w-4" />{words ? 'అపార్ట్‌మెంట్ గ్రూప్‌కు షేర్ చేయండి' : 'Share Village Link for Apartment Group Order'}</button></div>
        {shareMessage && <p role="status" className="mt-3 text-xs font-semibold text-lime-200">{shareMessage}</p>}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {items.map((listing) => {
          const crop = getListingCrop(listing);
          const retailPrice = getListingRetailPrice(listing, rates);
          const confirmingStock = isStockConfirmationExpired(listing);
          const certificate = getCertificateStatus(listing);
          const isBookmarked = bookmarkedPhones.includes(listing.ownerPhone);
          const message = encodeURIComponent(`Hello ${listing.farmer}, I found your ${crop.name} listing on FarmDrop. I would like to buy directly from your farm in ${listing.village}. Is it available?`);
          const mapQuery = encodeURIComponent(listing.latitude !== undefined && listing.longitude !== undefined
            ? `${listing.latitude},${listing.longitude}`
            : `${listing.landmark}, ${listing.village}, ${listing.mandal}, ${listing.district}, ${listing.state}, India`);
          return (
            <article key={listing.id} className="fd-card-lift overflow-hidden rounded-2xl border border-[#e6e9df] bg-white">
              <div className="flex gap-4 p-4 sm:p-5">
                <CropThumb crop={crop} className="h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-32" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold text-stone-900">{listing.farmer}</h2><div className="flex items-center gap-2"><button aria-label={`${isBookmarked ? 'Remove' : 'Save'} ${listing.farmer}`} aria-pressed={isBookmarked} className={`grid h-9 w-9 place-items-center rounded-full ${isBookmarked ? 'bg-rose-50 text-rose-600' : 'bg-stone-50 text-stone-500 hover:bg-rose-50 hover:text-rose-600'}`} onClick={() => onToggleBookmark(listing.ownerPhone)} title={isBookmarked ? 'Remove saved farm' : 'Save farm'} type="button"><Heart className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} /></button><span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-800 ring-1 ring-green-200"><BadgeCheck className="h-3.5 w-3.5" />Direct Farmer Profile</span></div></div>
                  <button className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-left text-[10px] font-bold ${listing.suspended ? 'bg-red-100 text-red-900' : certificate === 'verified' ? 'bg-green-100 text-green-900 shadow-sm ring-1 ring-inset ring-black/5' : 'bg-amber-100 text-amber-900'}`} onClick={() => setCertificateListing(listing)} type="button">{listing.suspended ? 'Suspended — Under Anti-Middleman Review' : certificate === 'verified' ? '✅ Official Multi-Stage Verified Certificate · View' : 'Provisional Log · View details'}</button>
                  <div className="mt-1 text-sm font-semibold text-green-800">{words ? crop.nameTe : crop.name}</div>
                  {listing.stage === 'ready' && <div className="mt-2"><HarvestFreshnessBadge listing={listing} /></div>}
                  <div className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-stone-500"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{listing.address || listing.landmark}, {listing.village}{listing.pincode ? ` · PIN ${listing.pincode}` : ''}</span></div>
                  {listing.address && listing.landmark && listing.landmark !== listing.address && <div className="ml-5 mt-0.5 text-xs text-stone-500">Pickup landmark: {listing.landmark}</div>}
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-500"><Clock3 className="h-3.5 w-3.5" />{listing.pickupWindow}</div>
                  {listing.photoProofData && <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-green-50 px-2 py-1 text-[10px] font-bold text-green-800"><img alt="Harvest proof" className="h-7 w-9 rounded object-cover" src={listing.photoProofData} />Farm photo proof submitted</div>}
                </div>
              </div>
              <div className="mx-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f5f7f1] p-3 sm:mx-5">
                <div><div className="text-[10px] font-bold uppercase tracking-wide text-stone-500">Supply · crop stage</div><div className="mt-1 text-sm font-extrabold text-stone-900">{confirmingStock ? 'Confirming Stock · do not travel yet' : `${listing.quantity.toLocaleString('en-IN')} kg · ${STAGE_LABELS[language][listing.stage]}`}</div><div className="mt-1 text-xs text-stone-500">{listing.acreage} acres · min. {listing.minQty} kg</div></div>
                <div><div className="text-[10px] font-bold uppercase tracking-wide text-stone-500">Direct vs retail price</div><div className="mt-1 text-base font-extrabold text-green-800">₹{listing.price} /kg <span className="text-xs font-medium text-stone-500">· ₹{retailPrice} retail</span></div></div>
              </div>
              <div aria-label="Farm-gate payment and weighing terms" className="mx-4 mt-2 grid gap-1.5 rounded-xl border border-stone-200 bg-white p-3 text-[11px] sm:mx-5 sm:grid-cols-3">
                {([
                  ['spotPayment', 'Spot UPI / Instant Cash at Farm Gate'],
                  ['digitalScale', 'Digital Weighing Scale at Farm'],
                  ['bringOwnCrates', 'Bring Own Crates / Bags'],
                ] as Array<['spotPayment' | 'digitalScale' | 'bringOwnCrates', string]>).map(([term, label]) => {
                  const confirmed = listing.farmGateTerms?.[term] ?? false;
                  return <span className={`rounded-lg px-2 py-2 font-semibold ${confirmed ? 'bg-green-50 text-green-900' : 'bg-stone-50 text-stone-600'}`} key={term}>{confirmed ? '✅' : '○'} {label}{!confirmed && <span className="block pl-4 text-[10px] font-normal">Not confirmed · ask farmer</span>}</span>;
                })}
              </div>
              <div className="p-4 sm:p-5">
                {listing.suspended ? (
                  <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900"><ShieldAlert className="h-4 w-4 shrink-0" />Suspended — Under Anti-Middleman Review</div>
                ) : listing.sharePhone ? (
                  <>
                    {confirmingStock && <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900"><Clock3 className="h-4 w-4 shrink-0" />Confirm stock with the farmer before arranging pickup.</div>}
                    <div className="mb-3 flex items-center gap-2 text-sm font-bold text-green-800"><Check className="h-4 w-4" />{words ? 'నేరుగా సంప్రదించవచ్చు' : 'Contact the farmer directly'}</div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <a className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-3 py-3 text-sm font-bold text-white hover:bg-green-800" href={`tel:+91${listing.ownerPhone}`}>☎ Call Farmer</a>
                      <a className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25a45a] px-3 py-3 text-sm font-bold text-white hover:bg-[#1d8849]" href={`https://wa.me/91${listing.ownerPhone}?text=${message}`} rel="noreferrer" target="_blank">WhatsApp Farmer</a>
                      <a className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm font-bold text-stone-700 hover:border-green-600" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} rel="noreferrer" target="_blank"><MapPin className="h-4 w-4" />Navigate to Farm</a>
                    </div>
                  </>
                ) : (
                  <div className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${confirmingStock ? 'border border-amber-200 bg-amber-50 text-amber-900' : 'border border-stone-200 bg-stone-50 text-stone-700'}`}>
                    {confirmingStock && <Clock3 className="h-4 w-4 shrink-0" />}
                    {words ? 'రైతు ఫోన్ వివరాలను గోప్యంగా ఉంచారు' : 'The farmer has chosen to keep their phone number private'}
                    {confirmingStock && <span> · Confirm stock before pickup.</span>}
                  </div>
                )}
                {!listing.suspended && <button onClick={() => onReport(listing)} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-stone-500 underline decoration-dotted underline-offset-2 hover:text-red-700" type="button"><ShieldAlert className="h-3.5 w-3.5" />🚩 Report Trader / Middleman</button>}
              </div>
            </article>
          );
        })}
      </div>
      {certificateListing && <ResponsiveSheet onClose={() => setCertificateListing(null)} title={words ? 'సాగు ధృవీకరణ వివరాలు' : 'Cultivation Certificate'}>
        <div className="rounded-xl bg-green-50 p-4">
          <p className="font-bold text-green-950">{certificateListing.farmer} · {getListingCrop(certificateListing).name}</p>
          <p className="mt-1 text-xs text-green-900">{certificateListing.village}, {certificateListing.mandal}, {certificateListing.district}</p>
          {(certificateListing.address || certificateListing.pincode) && <p className="mt-1 text-xs text-green-900">{[certificateListing.address, certificateListing.pincode && `PIN ${certificateListing.pincode}`].filter(Boolean).join(' · ')}</p>}
          <p className="mt-3 text-sm font-extrabold text-green-900">{getCertificateStatus(certificateListing) === 'verified' ? 'Multi-stage evidence verified' : 'Provisional cultivation log'}</p>
          <p className="mt-1 text-xs text-green-900">{certificateListing.certificateId ? `Certificate ID: ${certificateListing.certificateId}` : 'No certificate ID is attached to this listing.'}</p>
        </div>
        <div className="mt-4 space-y-2 text-xs leading-5 text-stone-600">
          <p>Initial field photo: {certificateListing.photoProofCapturedAt ? new Date(certificateListing.photoProofCapturedAt).toLocaleString('en-IN') : 'Not available'}</p>
          <p>Additional growth / harvest evidence: {(certificateListing.stageUpdates ?? []).filter((update) => update.kind !== 'damage' && !update.demo).length}</p>
          <p>Evidence shown here is farmer-submitted. Contact the farmer directly and verify the farm before pickup.</p>
        </div>
      </ResponsiveSheet>}
    </main>
  );
}

export function BackButton({ onBack, language }: { onBack: () => void; language: Language }) {
  return <button onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-bold text-stone-700 shadow-sm hover:border-green-500 hover:text-green-800" type="button"><ArrowLeft className="h-4 w-4" />{language === 'te' ? 'వెనక్కి' : 'Back'}</button>;
}

