import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, BadgeCheck, CalendarDays, Check, ChevronDown, Clock3,
  LockKeyhole, MapPin, Search, ShieldAlert, Sprout, UnlockKeyhole,
} from 'lucide-react';
import { getMandalsForDistrict } from '@/lib/apTsLocations';
import CropThumb from '@/components/CropThumb';
import FarmerFieldNotes from '@/components/FarmerFieldNotes';
import LiveFieldCamera from '@/components/LiveFieldCamera';
import type { FieldPhoto } from '@/components/LiveFieldCamera';
import HarvestFreshnessBadge from '@/components/HarvestFreshnessBadge';
import {
  addDays, CROPS, DISTRICTS, formatDate, formatPrice, getCertificateStatus, getCrop, getCropSeason,
  getDefaultHarvestFreshness, getListingCrop, getRate, getRecommendedDirectPrice, HARVEST_FRESHNESS_OPTIONS,
  isStockConfirmationExpired, MAX_FARM_ACRES, priceUnitFactor, STATES,
} from '@/lib/farmdropData';
import type {
  CropCategory, CropKey, CropStage, DailyRate, FarmGateTerms, FarmListing, FarmerProfile, FarmStageUpdate,
  FarmStageUpdateKind, HarvestFreshness, Language,
} from '@/lib/farmdropData';
import type { FarmerFieldNote, FarmerFieldNoteDraft } from '@/lib/fieldNotes';
import { BackButton } from '@/components/VillageDiscovery';

type AddListingResult = 'added' | 'overlap' | 'acreage' | 'suspended' | 'invalid' | 'auth-required';

interface Props {
  profile: FarmerProfile | null;
  profiles: FarmerProfile[];
  listings: FarmListing[];
  fieldNotes: FarmerFieldNote[];
  rates: DailyRate[];
  language: Language;
  entryOpen: boolean;
  isSuspended: boolean;
  reportCount: number;
  onLogin: (phone: string) => void;
  onRegister: (profile: FarmerProfile) => void;
  onLogout: () => void;
  onPrivacyChange: (sharePhone: boolean) => void;
  onAddListing: (listing: FarmListing) => AddListingResult;
  onAddStageUpdate: (listingId: string, update: FarmStageUpdate) => boolean;
  onConfirmStock: (listingId: string) => void;
  onAddFieldNote: (draft: FarmerFieldNoteDraft) => boolean;
  onEnter: () => void;
  onBack: () => void;
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function todayString() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function createCertificateId() {
  const suffix = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8).toUpperCase()
    : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `FD-${Date.now().toString(36).toUpperCase()}-${suffix}`;
}

function createListingId() {
  const suffix = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `farm-${suffix}`;
}

function PrivacyToggle({ sharePhone, onChange, language }: { sharePhone: boolean; onChange: (value: boolean) => void; language: Language }) {
  const isTe = language === 'te';
  return (
    <section className="rounded-2xl border border-[#dfe8dc] bg-white p-4 sm:p-5">
      <h2 className="mb-1 text-sm font-extrabold text-stone-900">{isTe ? 'రైతు ఫోన్ గోప్యత' : 'Farmer Phone Privacy'}</h2>
      <p className="mb-4 text-xs leading-5 text-stone-500">{isTe ? 'మీరు అనుమతించే వరకు కొనుగోలుదారులకు ఫోన్ కనిపించదు. పంట, విస్తీర్ణం మాత్రం కనిపిస్తాయి.' : 'Your number stays hidden until you allow direct contact. Crop and acreage remain visible to buyers.'}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <button aria-pressed={sharePhone} onClick={() => onChange(true)} className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${sharePhone ? 'border-green-600 bg-green-50 ring-2 ring-green-600/15' : 'border-stone-200 hover:border-green-400'}`} type="button">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-100 text-green-800"><UnlockKeyhole className="h-4 w-4" /></span>
          <span><span className="block text-xs font-extrabold text-stone-800">{isTe ? 'నా నంబర్ షేర్ చేయండి' : 'Share My Number with Buyers'}</span><span className="mt-1 block text-[10px] text-stone-500">☎ Call · WhatsApp</span></span>
          {sharePhone && <Check className="ml-auto h-4 w-4 text-green-700" />}
        </button>
        <button aria-pressed={!sharePhone} onClick={() => onChange(false)} className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${!sharePhone ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/15' : 'border-stone-200 hover:border-amber-400'}`} type="button">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800"><LockKeyhole className="h-4 w-4" /></span>
          <span><span className="block text-xs font-extrabold text-stone-800">{isTe ? 'ప్రస్తుతానికి గోప్యంగా ఉంచండి' : 'Keep My Number Private for Now'}</span><span className="mt-1 block text-[10px] text-stone-500">Growing farms still appear in discovery</span></span>
          {!sharePhone && <Check className="ml-auto h-4 w-4 text-amber-700" />}
        </button>
      </div>
    </section>
  );
}

function FarmerLogin({ profiles, language, onLogin, onRegister }: Pick<Props, 'profiles' | 'language' | 'onLogin' | 'onRegister'>) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [state, setState] = useState<string>(STATES[0]);
  const [district, setDistrict] = useState(DISTRICTS[STATES[0]][0]);
  const [mandal, setMandal] = useState('');
  const [village, setVillage] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [postalVillages, setPostalVillages] = useState<string[]>([]);
  const [pincodeStatus, setPincodeStatus] = useState<'idle' | 'loading' | 'success' | 'not-found'>('idle');
  const [locationFocus, setLocationFocus] = useState<'mandal' | 'village' | null>(null);
  const [acres, setAcres] = useState('5');
  const [error, setError] = useState('');
  const pincodeRequest = useRef<AbortController | null>(null);
  const latestPincode = useRef('');
  const phoneDigits = normalizePhone(phone);
  const existing = phoneDigits.length === 10 ? profiles.find((item) => item.phone === phoneDigits) : undefined;
  const districtOptions = DISTRICTS[state] ?? [];
  const visibleDistrictOptions = districtOptions.includes(district) ? districtOptions : [...districtOptions, district].filter(Boolean);
  const mandalOptions = getMandalsForDistrict(district);
  const visibleMandals = [...new Set([...mandalOptions, ...(mandal.trim() ? [mandal] : [])])]
    .filter((item) => item.toLocaleLowerCase().includes(mandal.trim().toLocaleLowerCase()));
  const visibleVillages = postalVillages
    .filter((item) => item.toLocaleLowerCase().includes(village.trim().toLocaleLowerCase()));
  const isTe = language === 'te';

  useEffect(() => () => pincodeRequest.current?.abort(), []);

  async function lookupPincode(value: string) {
    pincodeRequest.current?.abort();
    const request = new AbortController();
    pincodeRequest.current = request;
    setPincodeStatus('loading');
    setPostalVillages([]);
    try {
      const response = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(value)}`, { signal: request.signal });
      if (!response.ok) throw new Error(`Pincode service returned ${response.status}.`);
      const payload: unknown = await response.json();
      const first = Array.isArray(payload) ? payload[0] as {
        Status?: unknown;
        PostOffice?: Array<{ State?: unknown; District?: unknown; Block?: unknown; Name?: unknown }> | null;
      } | undefined : undefined;
      const offices = first?.PostOffice;
      if (request.signal.aborted || latestPincode.current !== value) return;
      if (first?.Status !== 'Success' || !offices?.length) {
        setPincodeStatus('not-found');
        return;
      }
      const firstOffice = offices[0];
      const postalState = typeof firstOffice.State === 'string' ? firstOffice.State.trim() : '';
      const postalDistrict = typeof firstOffice.District === 'string' ? firstOffice.District.trim() : '';
      const postalMandal = typeof firstOffice.Block === 'string' ? firstOffice.Block.trim() : '';
      if (!STATES.some((item) => item === postalState) || !postalDistrict || !postalMandal) {
        setPincodeStatus('not-found');
        return;
      }
      const villages = [...new Set(offices
        .map((office) => office.Name)
        .filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
        .map((item) => item.trim()))];
      setState(postalState);
      setDistrict(postalDistrict);
      setMandal(postalMandal);
      setPostalVillages(villages);
      setPincodeStatus('success');
    } catch (cause) {
      if (request.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) return;
      console.warn('Could not look up the Indian pincode.', cause);
      if (latestPincode.current === value) setPincodeStatus('not-found');
    }
  }

  function changePincode(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 6);
    setPincode(digits);
    latestPincode.current = digits;
    if (digits.length === 6) {
      void lookupPincode(digits);
      return;
    }
    pincodeRequest.current?.abort();
    setPincodeStatus('idle');
    setPostalVillages([]);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (phoneDigits.length !== 10) {
      setError(isTe ? '10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.' : 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (existing) {
      onLogin(phoneDigits);
      return;
    }
    const area = Number(acres);
    if (!name.trim() || pincode.length !== 6 || !address.trim() || !mandal.trim() || !village.trim() || !Number.isFinite(area) || area < 0.5 || area > MAX_FARM_ACRES) {
      setError(`Enter all farm and address details, including a 6-digit pincode. Farm acreage must be between 0.5 and ${MAX_FARM_ACRES} acres per mobile number.`);
      return;
    }
    onRegister({ phone: phoneDigits, name: name.trim(), state, district, mandal: mandal.trim(), village: village.trim(), pincode, address: address.trim(), farmAcres: area, sharePhone: false });
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
      <section className="grid overflow-hidden rounded-3xl border border-[#e5e9df] bg-white shadow-sm lg:grid-cols-[0.9fr_1.1fr]">
        <div className="bg-[#174b2b] p-6 text-white sm:p-8">
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><Sprout className="h-6 w-6 text-lime-300" /></div>
          <h1 className="text-3xl font-extrabold">{isTe ? 'రైతు పోర్టల్' : 'Farmer Portal'}</h1>
          <p className="mt-3 text-sm leading-6 text-green-100">{isTe ? 'సాగు వివరాలను నమోదు చేసి మీ మండలంలో పంట రాడార్‌ను చూడండి.' : 'Log cultivation in 30 seconds, reach direct buyers, and see your Mandal crop radar.'}</p>
          <div className="mt-6 space-y-3 text-xs text-green-100">
            <p className="flex items-center gap-2"><BadgeCheck className="h-4 w-4" />One farm location per mobile number</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />Andhra Pradesh & Telangana only</p>
            <p className="flex items-center gap-2"><LockKeyhole className="h-4 w-4" />Your phone remains private until you opt in</p>
          </div>
        </div>
        <div className="p-5 sm:p-8">
          <h2 className="text-xl font-extrabold text-stone-900">{isTe ? 'ఫోన్‌తో కొనసాగించండి' : 'Farmer login / create farm profile'}</h2>
          <p className="mt-1 text-xs leading-5 text-stone-500">Verify your Indian mobile number by SMS before opening your farmer account.</p>
          <form className="mt-5 space-y-4" onSubmit={submit}>
            <label className="block text-xs font-bold text-stone-600">Mobile number<input autoComplete="tel" className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-medium outline-none focus:border-green-600" inputMode="tel" maxLength={14} onChange={(event) => setPhone(event.target.value)} placeholder="10-digit mobile number" required value={phone} /></label>
            {existing ? (
              <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
                <div className="font-extrabold text-green-900">Farm profile found · {existing.name}</div>
                <div className="mt-1 text-xs text-green-800">{existing.village}, {existing.mandal}, {existing.district} · {existing.farmAcres} acres</div>
                {(existing.pincode || existing.address) && <div className="mt-1 text-xs text-green-800">{[existing.address, existing.pincode && `PIN ${existing.pincode}`].filter(Boolean).join(' · ')}</div>}
                <button className="mt-3 inline-flex items-center gap-2 rounded-lg bg-green-800 px-4 py-2.5 text-xs font-bold text-white" type="submit">Continue to my farm<ArrowRight className="h-4 w-4" /></button>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-stone-600">Farmer name<input autoComplete="name" className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" onChange={(event) => setName(event.target.value)} placeholder="Your full name" required value={name} /></label>
                  <label className="block text-xs font-bold text-stone-600">Farm acres · max {MAX_FARM_ACRES}<input className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" max={MAX_FARM_ACRES} min="0.5" onChange={(event) => setAcres(event.target.value)} required step="0.5" type="number" value={acres} /></label>
                </div>
                <section className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-3 sm:p-4">
                  <label className="block text-xs font-bold text-stone-600">6-Digit Pincode (పిన్‌కోడ్)
                    <input autoComplete="postal-code" className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600" inputMode="numeric" maxLength={6} onChange={(event) => changePincode(event.target.value)} pattern="[0-9]{6}" placeholder="Enter your 6-digit pincode" required value={pincode} />
                  </label>
                  {pincodeStatus === 'loading' && <p className="text-xs text-stone-500" role="status">Fetching village details...</p>}
                  {pincodeStatus === 'success' && <p className="inline-flex rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-900" role="status">✅ Auto-filled: {mandal}, {district}, {state}</p>}
                  {pincodeStatus === 'not-found' && <p className="text-xs text-amber-800" role="status">Pincode not found — please select State, District &amp; Mandal manually below</p>}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-stone-600">State
                      <span className="relative mt-1.5 block">
                        <select className="w-full appearance-none rounded-xl border border-stone-200 bg-white px-3 py-3 pr-9 text-sm outline-none focus:border-green-600" onChange={(event) => { setState(event.target.value); setDistrict(DISTRICTS[event.target.value][0]); setMandal(''); setPincodeStatus('idle'); }} value={state}>
                          {STATES.map((item) => <option key={item}>{item}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4" />
                      </span>
                    </label>
                    <label className="block text-xs font-bold text-stone-600">District
                      <span className="relative mt-1.5 block">
                        <select className="w-full appearance-none rounded-xl border border-stone-200 bg-white px-3 py-3 pr-9 text-sm outline-none focus:border-green-600" onChange={(event) => { setDistrict(event.target.value); setMandal(''); setPincodeStatus('idle'); }} value={district}>
                          {visibleDistrictOptions.map((item) => <option key={item}>{item}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4" />
                      </span>
                    </label>
                    <label className="block text-xs font-bold text-stone-600">Search or enter Mandal
                      <div className="relative w-full mt-1.5" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setLocationFocus(null); }}>
                        <input
                          aria-autocomplete="list"
                          aria-controls="farmer-mandal-options"
                          aria-expanded={locationFocus === 'mandal' && visibleMandals.length > 0}
                          autoComplete="address-level3"
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-3 pr-9 truncate text-sm outline-none focus:border-green-600"
                          onChange={(event) => { setMandal(event.target.value); setPincodeStatus('idle'); }}
                          onFocus={() => setLocationFocus('mandal')}
                          placeholder="Choose or type your Mandal..."
                          required
                          value={mandal}
                        />
                        {locationFocus === 'mandal' && visibleMandals.length > 0 && <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl" id="farmer-mandal-options" role="listbox">
                          {visibleMandals.map((item) => <button className="block w-full px-3 py-2.5 text-left text-sm text-stone-700 hover:bg-green-50" key={item} onClick={() => { setMandal(item); setLocationFocus(null); }} onMouseDown={(event) => event.preventDefault()} role="option" type="button">{item}</button>)}
                        </div>}
                      </div>
                    </label>
                    <label className="block text-xs font-bold text-stone-600">Village
                      <div className="relative w-full mt-1.5" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setLocationFocus(null); }}>
                        <input
                          aria-autocomplete="list"
                          aria-controls="farmer-village-options"
                          aria-expanded={locationFocus === 'village' && visibleVillages.length > 0}
                          autoComplete="address-level2"
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-3 pr-9 truncate text-sm outline-none focus:border-green-600"
                          onChange={(event) => setVillage(event.target.value)}
                          onFocus={() => setLocationFocus('village')}
                          placeholder="Choose or type your Village..."
                          required
                          value={village}
                        />
                        {locationFocus === 'village' && visibleVillages.length > 0 && <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl" id="farmer-village-options" role="listbox">
                          {visibleVillages.map((item) => <button className="block w-full px-3 py-2.5 text-left text-sm text-stone-700 hover:bg-green-50" key={item} onClick={() => { setVillage(item); setLocationFocus(null); }} onMouseDown={(event) => event.preventDefault()} role="option" type="button">{item}</button>)}
                        </div>}
                      </div>
                      {postalVillages.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Pincode villages">
                        {postalVillages.map((item) => <button className={`rounded-full border px-2.5 py-1.5 text-[11px] font-semibold ${village === item ? 'border-green-700 bg-green-100 text-green-900' : 'border-stone-200 bg-white text-stone-700 hover:border-green-500'}`} key={item} onClick={() => setVillage(item)} type="button">{item}</button>)}
                      </div>}
                    </label>
                    <label className="block text-xs font-bold text-stone-600 sm:col-span-2">Farm Address / Survey Landmark (చిరునామా / ల్యాండ్‌మార్క్)
                      <input autoComplete="street-address" className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600" onChange={(event) => setAddress(event.target.value)} placeholder="Near Water Tank, Survey No. 42, Main Road" required value={address} />
                    </label>
                  </div>
                </section>
                <p className="rounded-xl bg-amber-50 p-3 text-[11px] leading-5 text-amber-900">One farm location per mobile number. Profile acreage is capped at {MAX_FARM_ACRES} acres; cultivation entries cannot exceed the registered land.</p>
                <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-bold text-white hover:bg-[#116832]" type="submit">{isTe ? 'రైతు ఖాతా సృష్టించండి' : 'Create farmer profile'}<ArrowRight className="h-4 w-4" /></button>
              </>
            )}
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">{error}</p>}
          </form>
        </div>
      </section>
    </main>
  );
}

function FarmRadar({ listings, profile, crop, cropName, language }: { listings: FarmListing[]; profile: FarmerProfile; crop: FarmListing['crop']; cropName: string; language: Language }) {
  const others = listings.filter((item) => item.ownerPhone !== profile.phone
    && item.crop === crop
    && (crop !== 'custom' || item.customCropName?.trim().toLocaleLowerCase() === cropName.toLocaleLowerCase())
    && item.district === profile.district
    && item.mandal.toLowerCase() === profile.mandal.toLowerCase());
  const farmCount = new Set(others.map((item) => item.ownerPhone)).size;
  const total = farmCount + 1;
  const level = total <= 2 ? 'low' : total <= 5 ? 'balanced' : 'high';
  const labels = language === 'te'
    ? { low: 'తక్కువ సరఫరా', balanced: 'సమతుల్య సరఫరా', high: 'అధిక సరఫరా హెచ్చరిక' }
    : { low: 'Low Supply', balanced: 'Balanced Supply', high: 'High Supply Alert' };
  const style = level === 'low' ? 'border-sky-200 bg-sky-50 text-sky-900' : level === 'balanced' ? 'border-green-200 bg-green-50 text-green-900' : 'border-amber-200 bg-amber-50 text-amber-950';
  return (
    <section className={`rounded-2xl border p-4 sm:p-5 ${style}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="text-xs font-bold uppercase tracking-wide opacity-70">Instant Mandal Crop Radar</div><h2 className="mt-1 text-lg font-extrabold">{cropName} · {profile.mandal}, {profile.district}</h2><p className="mt-1 text-xs">{farmCount} other {farmCount === 1 ? 'farm' : 'farms'} growing this crop in the same Mandal · {total} including yours.</p></div>
        <span className="rounded-full bg-white/75 px-3 py-1.5 text-xs font-extrabold">{labels[level]}</span>
      </div>
      {level === 'high' && <p className="mt-3 text-xs font-semibold">High same-crop supply may signal a harvest glut. Consider staggering your harvest or coordinating buyers early.</p>}
    </section>
  );
}

function FarmerDashboard({
  profile, listings, fieldNotes, language, isSuspended, reportCount,
  onLogout, onPrivacyChange, onEnter, onAddStageUpdate, onConfirmStock, onAddFieldNote,
}: Pick<Props, 'profile' | 'listings' | 'fieldNotes' | 'language' | 'isSuspended' | 'reportCount' | 'onLogout' | 'onPrivacyChange' | 'onEnter' | 'onAddStageUpdate' | 'onConfirmStock' | 'onAddFieldNote'>) {
  const [updatingListing, setUpdatingListing] = useState<FarmListing | null>(null);
  const [updateError, setUpdateError] = useState('');
  if (!profile) return null;
  const season = getCropSeason(new Date());
  const myListings = listings.filter((item) => item.ownerPhone === profile.phone);
  const usedAcres = myListings.filter((item) => (item.season ?? getCropSeason(item.sowingDate)) === season).reduce((sum, item) => sum + item.acreage, 0);
  const latestListing = myListings[0];
  const latestCrop = latestListing?.crop ?? 'tomato';
  const latestCropName = latestListing ? getListingCrop(latestListing).name : getCrop('tomato').name;
  const isTe = language === 'te';

  function addUpdate(update: FarmStageUpdate) {
    if (!updatingListing) return;
    if (onAddStageUpdate(updatingListing.id, update)) {
      setUpdatingListing(null);
      setUpdateError('');
    } else {
      setUpdateError('Could not save this stage update. The listing may have been suspended; the original record was not changed.');
    }
  }

  function simulateGrowth(listing: FarmListing) {
    if (!listing.photoProofData || !listing.photoProofCapturedAt || listing.latitude === undefined || listing.longitude === undefined) return;
    const capturedAt = new Date(Date.parse(listing.photoProofCapturedAt) + 15 * 24 * 60 * 60 * 1000).toISOString();
    const demoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="420"><rect width="100%" height="100%" fill="#174b2b"/><text x="50%" y="43%" fill="white" text-anchor="middle" font-family="sans-serif" font-size="32">DEMO · NOT A LIVE PHOTO</text><text x="50%" y="58%" fill="#d9f99d" text-anchor="middle" font-family="sans-serif" font-size="21">Simulated +15 Days Growth Stage</text><text x="50%" y="70%" fill="white" text-anchor="middle" font-family="sans-serif" font-size="16">${capturedAt}</text></svg>`;
    const photoData = `data:image/svg+xml,${encodeURIComponent(demoSvg)}`;
    const saved = onAddStageUpdate(listing.id, {
      id: `demo-stage-${listing.id}-${Date.now()}`,
      kind: 'growth',
      capturedAt,
      latitude: listing.latitude,
      longitude: listing.longitude,
      photoName: 'DEMO — simulated, not a live field photo',
      photoData,
      note: 'Development preview only. This proof cannot issue an official certificate.',
      demo: true,
    });
    setUpdateError(saved ? '' : 'Could not save this stage update. The listing may have been suspended; the original record was not changed.');
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
      {updatingListing && <StageUpdateEditor listing={updatingListing} language={language} onBack={() => { setUpdatingListing(null); setUpdateError(''); }} onSave={addUpdate} />}
      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-[#174b2b] p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div><div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-green-100"><BadgeCheck className="h-3.5 w-3.5" />DIRECT FARMER PROFILE</div><h1 className="mt-3 text-3xl font-extrabold">{isTe ? `నమస్కారం, ${profile.name}` : `Welcome, ${profile.name}`}</h1><p className="mt-1 text-sm text-green-100">{profile.village} · {profile.mandal} Mandal · {profile.district}, {profile.state}</p>{(profile.address || profile.pincode) && <p className="mt-1 text-xs text-green-100">{[profile.address, profile.pincode && `PIN ${profile.pincode}`].filter(Boolean).join(' · ')}</p>}</div>
        <div className="flex gap-2"><button disabled={isSuspended} onClick={onEnter} className="inline-flex items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 py-3 text-sm font-extrabold text-green-950 hover:bg-lime-200 disabled:cursor-not-allowed disabled:opacity-50" type="button"><Sprout className="h-4 w-4" />{isTe ? 'పంట నమోదు · 30 సెకన్లు' : 'Log a Crop · 30 sec'}<ArrowRight className="h-4 w-4" /></button><button onClick={onLogout} className="rounded-xl border border-white/20 px-3 py-3 text-xs font-bold text-white/90 hover:bg-white/10" type="button">{isTe ? 'లాగ్ అవుట్' : 'Log out'}</button></div>
      </section>

      {isSuspended && <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-900" role="alert"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" /><span>Suspended — Under Anti-Middleman Review. {reportCount} reports received; new listings and buyer contact are disabled pending review.</span></div>}
      {updateError && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">{updateError}</p>}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <PrivacyToggle sharePhone={profile.sharePhone} onChange={onPrivacyChange} language={language} />
        <section className="rounded-2xl border border-[#e5e9df] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between"><div><div className="text-xs font-bold uppercase tracking-wide text-stone-500">Current season · {season}</div><div className="mt-1 text-xl font-extrabold text-stone-900">{usedAcres} / {Math.min(profile.farmAcres, MAX_FARM_ACRES)} acres used</div></div><div className="grid h-11 w-11 place-items-center rounded-xl bg-green-50 text-green-800"><MapPin className="h-5 w-5" /></div></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-green-600" style={{ width: `${Math.min(100, (usedAcres / profile.farmAcres) * 100)}%` }} /></div>
          <p className="mt-2 text-[11px] text-stone-500">One farm per phone · maximum {MAX_FARM_ACRES} acres per season.</p>
        </section>
      </div>

      {myListings.length > 0 && <div className="mt-5"><FarmRadar listings={listings} profile={profile} crop={latestCrop} cropName={latestCropName} language={language} /></div>}

      <div className="mt-5">
        <FarmerFieldNotes
          districtFilter={profile.district}
          fieldNotes={fieldNotes}
          language={language}
          listings={listings}
          onAddNote={onAddFieldNote}
          profile={profile}
          stateFilter={profile.state}
        />
      </div>

      <section className="mt-7">
        <div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-extrabold text-stone-900">{isTe ? 'నా సాగు నమోదు' : 'My cultivation entries'}</h2><p className="mt-1 text-sm text-stone-500">Past survey numbers, capture times, and coordinates are read-only; add a new stage record instead.</p></div><span className="text-xs font-bold text-stone-500">{myListings.length} crops</span></div>
        {myListings.length === 0 ? <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">No crops logged yet. Start with one photo and a few taps.</div> : (
          <div className="grid gap-3 md:grid-cols-2">
            {myListings.map((item) => {
              const crop = getListingCrop(item);
              const certificate = getCertificateStatus(item, import.meta.env.DEV);
              const staleStock = isStockConfirmationExpired(item);
              const hasDemoUpdate = (item.stageUpdates ?? []).some((update) => update.demo);
              return <article className="fd-card-lift rounded-2xl border border-[#e5e9df] bg-white p-4" key={item.id}>
                <div className="flex gap-4"><CropThumb crop={crop} className="h-20 w-24 shrink-0 rounded-xl" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold text-stone-900">{language === 'te' ? crop.nameTe : crop.name}</h3><span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-800">{item.stage === 'ready' ? 'Ready Now' : item.stage === 'growing' ? 'Growing' : 'Sowing this week'}</span></div><p className="mt-1 text-xs text-stone-500">{item.acreage} acres · harvest {formatDate(item.expectedHarvestDate)} · ₹{formatPrice(item.price)}/kg</p><p className="mt-1 text-xs text-stone-500">Survey {item.surveyNumber ?? 'legacy/demo record'} · {item.season ?? getCropSeason(item.sowingDate)}</p><p className="mt-1 text-[11px] text-stone-500">Logged {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : 'before timestamped proof was added'}{item.latitude !== undefined && item.longitude !== undefined ? ` · GPS ${item.latitude.toFixed(5)}, ${item.longitude.toFixed(5)}` : ''}</p>
                  <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${certificate === 'verified' ? 'bg-green-100 text-green-900 shadow-sm ring-1 ring-inset ring-black/5' : certificate === 'demo-preview' ? 'bg-violet-100 text-violet-900' : 'bg-amber-100 text-amber-900'}`}>{certificate === 'verified' ? '✅ Official Multi-Stage Verified Certificate' : certificate === 'demo-preview' ? 'Demo certificate preview · not official' : 'Provisional Log'}</span>
                  {certificate === 'demo-preview' && <p className="mt-1 text-[10px] font-semibold text-violet-800">Simulated growth data is not a live photo and cannot verify a real farm.</p>}
                  {staleStock && <span className="mt-2 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900">Confirming Stock</span>}
                  {item.stage === 'ready' && <div className="mt-2"><HarvestFreshnessBadge listing={item} /></div>}
                </div></div>
                {(item.photoProofCapturedAt || item.stageUpdates?.length) && <div className="mt-3 space-y-1 border-t border-stone-100 pt-3">{item.photoProofCapturedAt && <p className="text-[10px] text-stone-500">Initial photo · {new Date(item.photoProofCapturedAt).toLocaleString('en-IN')} · locked</p>}{(item.stageUpdates ?? []).map((update) => <p className="text-[10px] text-stone-500" key={update.id}>{update.kind} update · {new Date(update.capturedAt).toLocaleString('en-IN')} · {update.demo ? 'DEMO' : 'locked'}</p>)}</div>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={isSuspended} onClick={() => setUpdatingListing(item)} className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:border-green-500 disabled:opacity-50" type="button">Add Growth / Harvest / Damage Stage</button>
                  {item.stage === 'ready' && !item.suspended && <button onClick={() => onConfirmStock(item.id)} className={`rounded-lg px-3 py-2 text-xs font-bold ${staleStock ? 'bg-amber-700 text-white hover:bg-amber-800' : 'bg-green-50 text-green-800'}`} type="button">{staleStock ? 'Confirm stock · refresh 72h' : 'Stock confirmed'}</button>}
                  {import.meta.env.DEV && !hasDemoUpdate && item.photoProofData && <button disabled={isSuspended} onClick={() => simulateGrowth(item)} className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-900 disabled:opacity-50" type="button">Simulate +15 Days Growth Stage</button>}
                </div>
              </article>;
            })}
          </div>
        )}
      </section>
    </main>
  );
}

function StageUpdateEditor({ listing, language, onBack, onSave }: {
  listing: FarmListing;
  language: Language;
  onBack: () => void;
  onSave: (update: FarmStageUpdate) => void;
}) {
  const [kind, setKind] = useState<FarmStageUpdateKind>('growth');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<{ data: string; name: string; capturedAt: string; coordinates: { latitude: number; longitude: number } } | null>(null);
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const hasSowingHistory = listing.stage === 'sowing';

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) {
      setError('Capture a timestamped field photo before saving this update.');
      return;
    }
    onSave({
      id: `stage-${listing.id}-${Date.now()}`,
      kind,
      capturedAt: photo.capturedAt,
      latitude: photo.coordinates.latitude,
      longitude: photo.coordinates.longitude,
      photoName: photo.name,
      photoData: photo.data,
      note: note.trim() || undefined,
    });
  }

  return (
    <div className="fixed inset-0 z-50 animate-[fade-in_180ms_ease-out] overflow-y-auto bg-black/45 p-3 sm:p-8">
      <section aria-labelledby="stage-update-title" aria-modal="true" className="mx-auto my-2 max-w-xl animate-[sheet-up_220ms_ease-out] rounded-3xl bg-white p-4 shadow-2xl sm:my-8 sm:p-6" role="dialog">
        <BackButton onBack={onBack} language={language} />
        <h2 className="mt-4 text-2xl font-extrabold text-stone-900" id="stage-update-title">Add an immutable stage update</h2>
        <p className="mt-1 text-sm text-stone-500">{getListingCrop(listing).name} · {listing.village}, {listing.mandal}. Past dates and location cannot be edited.</p>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <label className="block text-xs font-bold text-stone-600">Update stage<select className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" onChange={(event) => setKind(event.target.value as FarmStageUpdateKind)} value={kind}><option value="growth">Growth Stage</option><option value="harvest">Harvest Stage</option><option value="damage">Damage Report</option></select></label>
          {kind === 'damage' && !hasSowingHistory && <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950" role="alert"><ShieldAlert className="h-4 w-4 shrink-0" />Warning: this damage report has no prior Sowing history recorded for this cultivation log.</p>}
          <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-xs font-bold text-green-950">
            <p>Live field photo required · GPS and capture time are stamped into the image</p>
            <button className="mt-3 rounded-xl bg-green-800 px-4 py-2.5 text-xs font-bold text-white" onClick={() => { setError(''); setCameraOpen(true); }} type="button">Open live camera</button>
            {photo && <span className="mt-2 block text-green-800">Captured {new Date(photo.capturedAt).toLocaleString('en-IN')} · {photo.coordinates.latitude.toFixed(5)}, {photo.coordinates.longitude.toFixed(5)} · locked</span>}
            {photo && <img alt="Watermarked stage photo preview" className="mt-3 h-36 w-full rounded-xl object-cover" src={photo.data} />}
          </div>
          {cameraOpen && <LiveFieldCamera certificateId={listing.certificateId ?? `FD-${listing.id}`} village={listing.village} mandal={listing.mandal} onClose={() => setCameraOpen(false)} onCapture={(captured: FieldPhoto) => setPhoto({ data: captured.data, name: captured.name, capturedAt: captured.capturedAt, coordinates: { latitude: captured.latitude, longitude: captured.longitude } })} />}
          <label className="block text-xs font-bold text-stone-600">Note (optional)<textarea className="mt-1.5 min-h-20 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" onChange={(event) => setNote(event.target.value)} value={note} /></label>
          <p className="rounded-lg bg-amber-50 p-3 text-[10px] leading-5 text-amber-900">Browser-watermarked demo evidence is not cryptographically tamper-proof. Production verification requires signed server-side capture and review.</p>
          {error && <p className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700" role="alert">{error}</p>}
          <button className="w-full rounded-xl bg-[#15803d] px-4 py-3 text-sm font-bold text-white" type="submit">Save immutable stage update</button>
        </form>
      </section>
    </div>
  );
}

function CultivationEntry({ profile, listings, rates, language, onBack, onPrivacyChange, onAddListing }: Pick<Props, 'profile' | 'listings' | 'rates' | 'language' | 'onBack' | 'onPrivacyChange' | 'onAddListing'>) {
  const [category, setCategory] = useState<CropCategory>('vegetables');
  const categoryCrops = useMemo(() => CROPS.filter((item) => item.category === category), [category]);
  const [cropKey, setCropKey] = useState<CropKey | 'custom'>(categoryCrops[0].key);
  const [cropSearch, setCropSearch] = useState('');
  const [customCropName, setCustomCropName] = useState('');
  const [customCycleDays, setCustomCycleDays] = useState('60');
  const [customMandiPrice, setCustomMandiPrice] = useState('10');
  const [customRetailPrice, setCustomRetailPrice] = useState('17');
  const [acreage, setAcreage] = useState(0.5);
  const [stage, setStage] = useState<CropStage>('sowing');
  const [sowingDate, setSowingDate] = useState(todayString());
  const [quantity, setQuantity] = useState('200');
  const [minQty, setMinQty] = useState('2');
  const [pickupWindow, setPickupWindow] = useState('6 AM – 10 AM, bring own crates');
  const [freshnessWindow, setFreshnessWindow] = useState<HarvestFreshness>(() => getDefaultHarvestFreshness(categoryCrops[0].key));
  const [farmGateTerms, setFarmGateTerms] = useState<FarmGateTerms>({ spotPayment: false, digitalScale: false, bringOwnCrates: false });
  const [landmark, setLandmark] = useState('');
  const [surveyNumber, setSurveyNumber] = useState('');
  const [photoProofName, setPhotoProofName] = useState('');
  const [photoProofData, setPhotoProofData] = useState('');
  const [photoProofCapturedAt, setPhotoProofCapturedAt] = useState('');
  const [gpsPoint, setGpsPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [certificateId] = useState(() => createCertificateId());
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState('');
  const crop = useMemo(() => {
    if (cropKey !== 'custom') return getCrop(cropKey);
    const base = CROPS.find((item) => item.category === category) ?? CROPS[0];
    return {
      ...base,
      name: customCropName.trim() || 'Other / Custom Crop',
      nameTe: customCropName.trim() || 'ఇతర పంట',
      cycleDays: Math.max(1, Number(customCycleDays) || 60),
      mandiPrice: Number(customMandiPrice),
      retailPrice: Number(customRetailPrice),
      directPrice: getRecommendedDirectPrice(Number(customMandiPrice), Number(customRetailPrice)) ?? 0,
      market: 'Custom crop benchmark',
      priceUnit: 'kg' as const,
    };
  }, [category, cropKey, customCropName, customCycleDays, customMandiPrice, customRetailPrice]);
  const customDirectPrice = getRecommendedDirectPrice(Number(customMandiPrice), Number(customRetailPrice));
  const rate = cropKey === 'custom'
    ? { crop: crop.key, mandiPrice: Number(customMandiPrice), directPrice: customDirectPrice ?? 0, retailPrice: Number(customRetailPrice), market: 'Custom crop benchmark', priceUnit: 'kg' as const }
    : getRate(rates, cropKey);
  const visibleCrops = cropSearch.trim()
    ? CROPS.filter((item) => `${item.name} ${item.nameTe}`.toLocaleLowerCase().includes(cropSearch.trim().toLocaleLowerCase()))
    : categoryCrops;
  const expectedDate = stage === 'ready' ? todayString() : addDays(sowingDate, crop.cycleDays);
  const season = getCropSeason(sowingDate);
  const ownAcres = listings.filter((item) => item.ownerPhone === profile?.phone
    && (item.season ?? getCropSeason(item.sowingDate)) === season)
    .reduce((sum, item) => sum + item.acreage, 0);
  const remainingAcres = Math.max(0, (profile?.farmAcres ?? 0) - ownAcres);
  const isTe = language === 'te';

  useEffect(() => {
    setFreshnessWindow(getDefaultHarvestFreshness(cropKey, category));
  }, [category, cropKey]);

  if (!profile) return null;

  function toggleFarmGateTerm(term: keyof FarmGateTerms) {
    setFarmGateTerms((current) => ({ ...current, [term]: !current[term] }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!profile) return;
    if (acreage > remainingAcres) {
      setError(`Seasonal acreage cap exceeded. ${remainingAcres} acres remain in ${season} on this ${profile.farmAcres}-acre profile.`);
      return;
    }
    if (!surveyNumber.trim()) {
      setError('Enter the official Survey Number for this land parcel.');
      return;
    }
    if (cropKey === 'custom' && !customCropName.trim()) {
      setError('Enter a name for your custom crop.');
      return;
    }
    if (cropKey === 'custom' && customDirectPrice === null) {
      setError('These mandi and retail prices cannot satisfy both recommended price targets. Adjust the custom crop prices.');
      return;
    }
    if (!photoProofData || !photoProofCapturedAt || !gpsPoint) {
      setError('Capture a live field photo with GPS before saving this provisional cultivation log.');
      return;
    }
    if (Number(quantity) <= 0 || Number(minQty) <= 0 || Number(minQty) > Number(quantity)) {
      setError('Enter valid available and minimum pickup quantities.');
      return;
    }
    const next: FarmListing = {
      id: createListingId(),
      ownerPhone: profile.phone,
      farmer: profile.name,
      state: profile.state,
      district: profile.district,
      mandal: profile.mandal,
      village: profile.village,
      pincode: profile.pincode,
      address: profile.address,
      crop: cropKey,
      surveyNumber: surveyNumber.trim(),
      season,
      latitude: gpsPoint.latitude,
      longitude: gpsPoint.longitude,
      createdAt: new Date().toISOString(),
      certificateId,
      photoProofCapturedAt,
      photoProofName,
      photoProofData,
      stageUpdates: [],
      ...(stage === 'ready' ? { stockConfirmedAt: new Date().toISOString() } : {}),
      ...(stage === 'ready' ? { freshnessWindow } : {}),
      farmGateTerms,
      ...(cropKey === 'custom' ? {
        customCropName: customCropName.trim(),
        customCropCategory: category,
        customCropCycleDays: Number(customCycleDays),
        customMandiPrice: Number(customMandiPrice),
        customRetailPrice: Number(customRetailPrice),
      } : {}),
      stage,
      acreage,
      sowingDate,
      expectedHarvestDate: expectedDate,
      quantity: Number(quantity),
      minQty: Number(minQty),
      price: rate.directPrice / priceUnitFactor(rate.priceUnit),
      landmark: landmark.trim() || `Farm gate, ${profile.village}`,
      pickupWindow,
      sharePhone: profile.sharePhone,
      verified: false,
    };
    const result = onAddListing(next);
    if (result === 'overlap') setError('⚠️ Land Overlap / Duplicate Claim Blocked. This Survey Number or GPS point conflicts with a log in the same season; no verified certificate was issued.');
    else if (result === 'acreage') setError(`Seasonal acreage cap exceeded. Only ${remainingAcres} acres remain for ${season}.`);
    else if (result === 'suspended') setError('Suspended — Under Anti-Middleman Review. New cultivation logs are blocked pending review.');
    else if (result === 'invalid') setError('Could not validate this log. Confirm GPS, Survey Number, and farm profile details, then retry.');
    else if (result === 'auth-required') setError('Verify the farmer mobile number to publish this crop and certificate.');
  }

  const cycleLabel = `${crop.cycleDays} days`;
  return (
    <main className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
      <BackButton onBack={onBack} language={language} />
      <section className="mt-4 rounded-3xl bg-[#174b2b] p-6 text-white sm:p-8">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-green-100"><Clock3 className="h-4 w-4" />30-SECOND CULTIVATION ENTRY</div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{isTe ? 'పంటను నమోదు చేయండి' : 'Log a Crop'}</h1>
        <p className="mt-2 text-sm text-green-100">{profile.village} · {profile.mandal} Mandal · {profile.farmAcres} acre farm</p>
      </section>

      <form className="mt-5 space-y-5 rounded-3xl border border-[#e5e9df] bg-white p-4 shadow-sm sm:p-7" onSubmit={submit}>
        <section>
          <h2 className="mb-3 text-sm font-extrabold text-stone-900">1 · Tap a real crop photo</h2>
          <label className="relative mb-3 block">
            <span className="sr-only">Search crop</span>
            <Search className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
            <input className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-stone-400 focus:border-green-600" onChange={(event) => setCropSearch(event.target.value)} placeholder={isTe ? 'పంట వెతకండి...' : 'Search Crop...'} value={cropSearch} />
          </label>
          <div className="mb-3 flex flex-wrap gap-2">
            {(['vegetables', 'fruits', 'aqua', 'grains'] as CropCategory[]).map((value) => <button aria-pressed={category === value} className={`rounded-full px-3 py-2 text-xs font-bold ${category === value ? 'bg-green-800 text-white' : 'bg-stone-100 text-stone-600'}`} key={value} onClick={() => { setCategory(value); setCropKey(CROPS.find((item) => item.category === value)!.key); }} type="button">{value === 'vegetables' ? (isTe ? 'కూరగాయలు' : 'Vegetables') : value === 'fruits' ? (isTe ? 'పండ్లు' : 'Fruits') : value === 'aqua' ? (isTe ? 'ఆక్వా / చేపలు & రొయ్యలు' : 'Aqua / Fish & Prawns') : (isTe ? 'ధాన్యాలు & వాణిజ్య పంటలు' : 'Grains & Cash Crops')}</button>)}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {visibleCrops.map((item) => <button aria-pressed={cropKey === item.key} className={`overflow-hidden rounded-xl border text-left transition ${cropKey === item.key ? 'border-green-700 bg-green-50 ring-2 ring-green-700/20' : 'border-stone-200 hover:border-green-400'}`} key={item.key} onClick={() => { setCropKey(item.key); setCategory(item.category); }} type="button"><CropThumb crop={item} className="h-20 w-full sm:h-24" /><span className="block truncate px-2 py-2 text-[11px] font-bold text-stone-700">{isTe ? item.nameTe : item.name}</span></button>)}
            {visibleCrops.length === 0 && <p className="col-span-full rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">No catalog crop matches. Use the custom crop option below.</p>}
            <button aria-pressed={cropKey === 'custom'} className={`overflow-hidden rounded-xl border text-left transition ${cropKey === 'custom' ? 'border-green-700 bg-green-50 ring-2 ring-green-700/20' : 'border-stone-200 hover:border-green-400'}`} onClick={() => setCropKey('custom')} type="button"><CropThumb crop={categoryCrops[0]} className="h-20 w-full sm:h-24" /><span className="block truncate px-2 py-2 text-[11px] font-bold text-stone-700">+ Other / Custom Crop</span></button>
          </div>
          {cropKey === 'custom' && <div className="mt-3 grid gap-3 rounded-xl border border-green-200 bg-green-50/60 p-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-stone-600 sm:col-span-2">Custom crop name<input className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600" onChange={(event) => setCustomCropName(event.target.value)} placeholder="Enter your crop name" required value={customCropName} /></label>
            <label className="text-xs font-bold text-stone-600">Crop cycle (days)<input className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600" min="1" onChange={(event) => setCustomCycleDays(event.target.value)} required type="number" value={customCycleDays} /></label>
            <label className="text-xs font-bold text-stone-600">Mandi benchmark (₹/kg)<input className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600" min="0.1" onChange={(event) => setCustomMandiPrice(event.target.value)} required step="0.1" type="number" value={customMandiPrice} /></label>
            <label className="text-xs font-bold text-stone-600">City retail price (₹/kg)<input className="mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600" min="0.1" onChange={(event) => setCustomRetailPrice(event.target.value)} required step="0.1" type="number" value={customRetailPrice} /></label>
            <div className="rounded-lg bg-green-100 px-3 py-2.5 text-xs font-bold text-green-900 sm:self-end">{customDirectPrice === null ? 'Prices do not satisfy the target margins.' : `Recommended direct price: ₹${formatPrice(customDirectPrice)}/kg`}</div>
          </div>}
        </section>

        <section className="grid gap-3 rounded-2xl border border-[#e5e9df] bg-stone-50 p-4 sm:grid-cols-2">
          <label className="block text-xs font-bold text-stone-600">Official Survey Number<input autoComplete="off" className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm outline-none focus:border-green-600" onChange={(event) => setSurveyNumber(event.target.value)} placeholder="Survey / sub-division number" required value={surveyNumber} /></label>
          <div className="rounded-xl bg-white p-3 text-xs text-stone-600"><div className="font-bold text-stone-800">Season · {season}</div><div className="mt-1">Survey and GPS overlap checks run against cultivation logs in this same season.</div></div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-extrabold text-stone-900">2 · Land size <span className="font-medium text-stone-500">({remainingAcres} acres available)</span></h2>
          <div className="grid grid-cols-4 gap-2">
            {[0.5, 1, 2, 5].map((value) => <button aria-pressed={acreage === value} className={`rounded-xl border px-2 py-3 text-sm font-extrabold ${acreage === value ? 'border-green-700 bg-green-50 text-green-900 ring-2 ring-green-700/15' : 'border-stone-200 text-stone-700'} disabled:cursor-not-allowed disabled:opacity-40`} disabled={value > remainingAcres} key={value} onClick={() => setAcreage(value)} type="button">{value === 5 ? '5+ Acres' : `${value} ${value === 1 ? 'Acre' : 'Acres'}`}</button>)}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-extrabold text-stone-900">3 · Sowing date and crop stage</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {(['sowing', 'growing', 'ready'] as CropStage[]).map((value) => <button aria-pressed={stage === value} className={`rounded-xl border p-3 text-left text-xs font-bold ${stage === value ? 'border-green-700 bg-green-50 text-green-900 ring-2 ring-green-700/15' : 'border-stone-200 text-stone-600'}`} key={value} onClick={() => setStage(value)} type="button">{value === 'sowing' ? 'Sowing This Week' : value === 'growing' ? 'Currently Growing' : 'Ready to Harvest Now'}</button>)}
          </div>
          {stage === 'ready' && <fieldset className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <legend className="px-1 text-xs font-extrabold text-amber-950">Freshness / Pickup Window</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {HARVEST_FRESHNESS_OPTIONS.map((option) => <button aria-pressed={freshnessWindow === option.value} className={`rounded-xl border px-3 py-3 text-left text-xs font-bold transition ${freshnessWindow === option.value ? 'border-amber-600 bg-white text-amber-950 ring-2 ring-amber-600/15' : 'border-amber-200 bg-white/70 text-stone-700 hover:border-amber-400'}`} key={option.value} onClick={() => setFreshnessWindow(option.value)} type="button">{option.label}</button>)}
            </div>
            <p className="mt-2 text-[10px] text-amber-900">Choose the honest pickup window for this harvest. Buyers will see it before arranging transport.</p>
          </fieldset>}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-stone-600">Sowing date<span className="relative mt-1.5 block"><CalendarDays className="absolute left-3 top-3 h-4 w-4 text-stone-400" /><input className="w-full rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-green-600" onChange={(event) => setSowingDate(event.target.value)} required type="date" value={sowingDate} /></span></label>
            <div className="rounded-xl border border-green-200 bg-green-50 p-3"><div className="text-[10px] font-bold uppercase tracking-wide text-green-800">Expected harvest date · {cycleLabel} crop cycle</div><div className="mt-1 text-sm font-extrabold text-green-950">{formatDate(expectedDate)}</div><div className="mt-0.5 text-[10px] text-green-800">Calculated from the selected crop's typical cycle.</div></div>
          </div>
        </section>

        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <h2 className="text-sm font-extrabold text-amber-950">4 · Timestamped live field photo · required for the provisional log</h2>
          <p className="mt-1 text-xs leading-5 text-amber-900">Capture the field now. The image is flattened with the certificate ID, village/mandal, GPS coordinates, and capture time; the stored date and location are read-only.</p>
          <button className="mt-3 rounded-xl bg-green-800 px-4 py-3 text-xs font-bold text-white" onClick={() => { setError(''); setCameraOpen(true); }} type="button">Open live rear camera</button>
          {photoProofData && gpsPoint && <div className="mt-3 rounded-xl bg-white p-3 text-xs text-green-900"><div className="font-bold">FarmDrop Verified · {certificateId}</div><div className="mt-1">Captured {new Date(photoProofCapturedAt).toLocaleString('en-IN')} · GPS {gpsPoint.latitude.toFixed(5)}, {gpsPoint.longitude.toFixed(5)} · locked</div><img alt="Watermarked live field photo preview" className="mt-3 h-36 w-full rounded-xl object-cover" src={photoProofData} /></div>}
          {cameraOpen && <LiveFieldCamera certificateId={certificateId} village={profile.village} mandal={profile.mandal} onClose={() => setCameraOpen(false)} onCapture={(photo: FieldPhoto) => { setPhotoProofName(photo.name); setPhotoProofCapturedAt(photo.capturedAt); setGpsPoint({ latitude: photo.latitude, longitude: photo.longitude }); setPhotoProofData(photo.data); }} />}
          <p className="mt-3 rounded-lg bg-white/70 p-3 text-[10px] leading-5 text-amber-950">Demo integrity notice: browser-side watermarks and localStorage are not cryptographically tamper-proof. Official verification needs signed server-side capture and review.</p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-green-200 bg-green-50 p-4"><div className="text-[10px] font-bold uppercase tracking-wide text-green-800">Today's recommended direct price</div><div className="mt-1 text-2xl font-extrabold text-green-950">₹{formatPrice(rate.directPrice)}<span className="text-sm font-semibold"> /{rate.priceUnit}</span></div><div className="mt-1 text-xs text-green-800">{rate.market} · Mandi ₹{formatPrice(rate.mandiPrice)}/{rate.priceUnit}</div></div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-stone-600">Expected quantity (kg)<input className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" min="1" onChange={(event) => setQuantity(event.target.value)} required type="number" value={quantity} /></label>
            <label className="text-xs font-bold text-stone-600">Minimum pickup (kg)<input className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" min="1" onChange={(event) => setMinQty(event.target.value)} required type="number" value={minQty} /></label>
          </div>
          <label className="text-xs font-bold text-stone-600 sm:col-span-2">Farm landmark / pickup point<input className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-green-600" onChange={(event) => setLandmark(event.target.value)} placeholder={`Farm gate, ${profile.village}`} value={landmark} /></label>
          <label className="text-xs font-bold text-stone-600 sm:col-span-2">Pickup window<span className="relative mt-1.5 block"><select className="w-full appearance-none rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 pr-9 text-sm outline-none focus:border-green-600" onChange={(event) => setPickupWindow(event.target.value)} value={pickupWindow}><option>6 AM – 10 AM, bring own crates</option><option>10 AM – 2 PM, bring own crates</option><option>4 PM – 7 PM, bring own crates</option><option>Arrange pickup with buyer</option></select><ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4" /></span></label>
          <fieldset className="rounded-2xl border border-green-200 bg-green-50/60 p-4 sm:col-span-2">
            <legend className="px-1 text-xs font-extrabold text-green-950">Farm-Gate Terms · tell buyers what to expect</legend>
            <div className="flex flex-wrap gap-2">
              {([
                ['spotPayment', '✅ Spot UPI / Instant Cash at Farm Gate'],
                ['digitalScale', '⚖️ Digital Weighing Scale Available at Farm'],
                ['bringOwnCrates', '🧺 Bring Own Crates / Bags'],
              ] as Array<[keyof FarmGateTerms, string]>).map(([term, label]) => <button aria-pressed={farmGateTerms[term]} className={`rounded-full border px-3 py-2 text-left text-xs font-bold transition ${farmGateTerms[term] ? 'border-green-700 bg-green-800 text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-green-500'}`} key={term} onClick={() => toggleFarmGateTerm(term)} type="button">{label}</button>)}
            </div>
            <p className="mt-2 text-[10px] text-stone-600">Only selected terms will be shown as confirmed on your buyer card.</p>
          </fieldset>
        </section>

        <PrivacyToggle sharePhone={profile.sharePhone} onChange={onPrivacyChange} language={language} />
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">{error}</p>}
        <div className="flex flex-col-reverse gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs text-stone-500">Registered at {profile.village}, {profile.mandal}, {profile.district} · max {MAX_FARM_ACRES} acres in this season.</span><button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-bold text-white hover:bg-[#116832]" type="submit"><Check className="h-4 w-4" />Publish cultivation entry</button></div>
      </form>
    </main>
  );
}

export default function FarmerPortal(props: Props) {
  if (!props.profile) return <FarmerLogin profiles={props.profiles} language={props.language} onLogin={props.onLogin} onRegister={props.onRegister} />;
  if (props.entryOpen && props.isSuspended) return (
    <main className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
      <BackButton onBack={props.onBack} language={props.language} />
      <div className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-5 text-sm font-semibold text-red-900" role="alert">Suspended — Under Anti-Middleman Review. New cultivation entries are disabled until this profile is reviewed.</div>
    </main>
  );
  if (props.entryOpen) return <CultivationEntry {...props} onBack={props.onBack} />;
  return <FarmerDashboard {...props} onLogout={props.onLogout} onPrivacyChange={props.onPrivacyChange} onEnter={props.onEnter} />;
}
