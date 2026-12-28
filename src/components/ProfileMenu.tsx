import { useEffect, useState } from 'react';
import {
  BellRing, CircleHelp, Heart, MapPin, MessageCircle, Phone, ShieldCheck, X,
} from 'lucide-react';
import { getMandalsForDistrict, STATES } from '@/lib/apTsLocations';
import InstallAppButton from '@/components/InstallAppButton';
import type { ConsumerAlerts, DefaultLocation } from '@/lib/consumerPreferences';
import { DISTRICTS } from '@/lib/farmdropData';
import type { FarmListing, FarmerProfile, Language } from '@/lib/farmdropData';

interface Props {
  open: boolean;
  onClose: () => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
  listings: FarmListing[];
  bookmarkedPhones: string[];
  onToggleBookmark: (phone: string) => void;
  defaultLocation: DefaultLocation;
  onSaveLocation: (location: DefaultLocation) => void;
  alerts: ConsumerAlerts;
  onAlertsChange: (alerts: ConsumerAlerts) => void;
  profile: FarmerProfile | null;
  authenticated: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

function mapsLink(listing: FarmListing) {
  const query = listing.latitude !== undefined && listing.longitude !== undefined
    ? `${listing.latitude},${listing.longitude}`
    : `${listing.landmark}, ${listing.village}, ${listing.mandal}, ${listing.district}, ${listing.state}, India`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function ProfileMenu({
  open, onClose, language, onLanguageChange, listings, bookmarkedPhones,
  onToggleBookmark, defaultLocation, onSaveLocation, alerts, onAlertsChange,
  profile, authenticated, onSignIn, onSignOut,
}: Props) {
  const [historyTab, setHistoryTab] = useState<'contacts' | 'saved' | 'harvests'>('contacts');
  const [location, setLocation] = useState(defaultLocation);
  const [locationSaved, setLocationSaved] = useState(false);
  const words = language === 'te';

  useEffect(() => {
    if (open) {
      setLocation(defaultLocation);
      setLocationSaved(false);
    }
  }, [defaultLocation, open]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose, open]);

  if (!open) return null;

  const districtOptions = location.state ? (DISTRICTS[location.state] ?? []) : [];
  const mandalOptions = location.district ? getMandalsForDistrict(location.district) : [];
  const directFarmers = [...new Set(listings.filter((item) => item.sharePhone).map((item) => item.ownerPhone))]
    .map((phone) => ({ phone, listing: listings.find((item) => item.ownerPhone === phone && item.sharePhone) }));
  const savedFarmers = bookmarkedPhones.map((phone) => ({
    phone,
    listing: listings.find((item) => item.ownerPhone === phone),
  }));
  const myHarvests = profile ? listings.filter((item) => item.ownerPhone === profile.phone) : [];

  return (
    <div
      className="fixed inset-0 z-50 animate-[fade-in_180ms_ease-out] bg-black/45"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <aside
        aria-label={words ? 'ప్రొఫైల్ / సెట్టింగ్‌లు' : 'Profile and Settings'}
        aria-modal="true"
        className="fixed inset-x-0 bottom-0 flex max-h-[92dvh] animate-[drawer-in_220ms_ease-out] flex-col overflow-y-auto rounded-t-3xl bg-[#fbfcf9] shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:w-[min(100vw,28rem)] md:rounded-none md:rounded-l-3xl"
        role="dialog"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white/90 px-5 py-4 shadow-sm backdrop-blur-md sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-green-800">{words ? 'FarmDrop' : 'FarmDrop'}</p>
            <h2 className="mt-0.5 text-xl font-extrabold text-stone-900">{words ? 'ప్రొఫైల్ / సెట్టింగ్‌లు' : 'Profile / Settings'}</h2>
          </div>
          <button aria-label="Close profile settings" className="grid h-10 w-10 place-items-center rounded-full text-stone-500 hover:bg-stone-100" onClick={onClose} type="button"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-5 overflow-y-auto p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900"><MapPin className="h-4 w-4 text-green-700" />{words ? 'నా ప్రాంతం' : 'Default Location'}</div>
            <p className="mt-1 text-xs leading-5 text-stone-500">{words ? 'మీ హోమ్ ప్రాంతాన్ని సేవ్ చేయండి; తదుపరి సందర్శనలో క్రాప్ రాడార్ దానితో ఫిల్టర్ అవుతుంది.' : 'Save your home area so Crop Radar starts with these filters on your next visit.'}</p>
            <div className="mt-3 space-y-2">
              <label className="block text-xs font-semibold text-stone-600">{words ? 'రాష్ట్రం' : 'State'}
                <select className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm" onChange={(event) => { setLocation({ state: event.target.value, district: '', mandal: '' }); setLocationSaved(false); }} value={location.state}>
                  <option value="">{words ? 'రాష్ట్రాన్ని ఎంచుకోండి' : 'Choose a state'}</option>
                  {STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-stone-600">{words ? 'జిల్లా' : 'District'}
                <select className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm disabled:opacity-50" disabled={!location.state} onChange={(event) => { setLocation({ ...location, district: event.target.value, mandal: '' }); setLocationSaved(false); }} value={location.district}>
                  <option value="">{words ? 'జిల్లాను ఎంచుకోండి' : 'Choose a district'}</option>
                  {districtOptions.map((district) => <option key={district} value={district}>{district}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-stone-600">{words ? 'మండలం' : 'Mandal'}
                <select className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm disabled:opacity-50" disabled={!location.district} onChange={(event) => { setLocation({ ...location, mandal: event.target.value }); setLocationSaved(false); }} value={location.mandal}>
                  <option value="">{words ? 'మండలాన్ని ఎంచుకోండి' : 'Choose a mandal'}</option>
                  {mandalOptions.map((mandal) => <option key={mandal} value={mandal}>{mandal}</option>)}
                </select>
              </label>
            </div>
            <button className="mt-3 w-full rounded-xl bg-[#174b2b] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40" disabled={!location.state || !location.district || !location.mandal} onClick={() => { onSaveLocation(location); setLocationSaved(true); }} type="button">{words ? 'హోమ్ ప్రాంతాన్ని సేవ్ చేయండి' : 'Save Home Area'}</button>
            {locationSaved && <p className="mt-2 text-xs font-semibold text-green-800" role="status">{words ? 'హోమ్ ప్రాంతం సేవ్ అయింది.' : 'Home area saved. Crop Radar will use it automatically.'}</p>}
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div><h3 className="text-sm font-extrabold text-stone-900">{words ? 'నా చరిత్ర' : 'My History'}</h3><p className="text-xs text-stone-500">{words ? 'ఈ పరికరంలో సేవ్ చేసినవి' : 'Saved on this device'}</p></div>
              <div className="flex rounded-xl bg-stone-100 p-1" role="tablist">
                <button aria-selected={historyTab === 'contacts'} className={`rounded-lg px-2 py-1.5 text-[10px] font-bold ${historyTab === 'contacts' ? 'bg-white text-green-900 shadow-sm' : 'text-stone-500'}`} onClick={() => setHistoryTab('contacts')} role="tab" type="button">{words ? 'నేరుగా సంప్రదించండి' : 'Contacts'} <span className="ml-1">{directFarmers.length}</span></button>
                <button aria-selected={historyTab === 'saved'} className={`rounded-lg px-2 py-1.5 text-[10px] font-bold ${historyTab === 'saved' ? 'bg-white text-green-900 shadow-sm' : 'text-stone-500'}`} onClick={() => setHistoryTab('saved')} role="tab" type="button"><Heart className="mr-1 inline h-3 w-3" />{words ? 'సేవ్ చేసినవి' : 'Saved'} <span className="ml-1">{bookmarkedPhones.length}</span></button>
                <button aria-selected={historyTab === 'harvests'} className={`rounded-lg px-2 py-1.5 text-[10px] font-bold ${historyTab === 'harvests' ? 'bg-white text-green-900 shadow-sm' : 'text-stone-500'}`} onClick={() => setHistoryTab('harvests')} role="tab" type="button">{words ? 'నా పంటలు' : 'My Harvests'} <span className="ml-1">{myHarvests.length}</span></button>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {historyTab === 'harvests' ? (
                myHarvests.length === 0
                  ? <p className="rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">{words ? 'ఇంకా పంటలు లేదా ధృవీకరణలు లేవు.' : 'No harvest listings or certificates yet.'}</p>
                  : myHarvests.map((listing) => (
                    <article className="rounded-xl border border-stone-100 bg-stone-50 p-3" key={listing.id}>
                      <p className="text-sm font-bold text-stone-900">{listing.crop === 'custom' ? listing.customCropName : listing.crop}</p>
                      <p className="mt-1 text-xs text-stone-500">{listing.village}, {listing.mandal} · {listing.quantity.toLocaleString()} kg · {listing.stage}</p>
                      <p className="mt-1 text-[11px] font-semibold text-green-800">{listing.certificateId ? `Certificate ${listing.certificateId}` : 'Cultivation log'} · {(listing.stageUpdates ?? []).filter((update) => !update.demo).length + (listing.photoProofData ? 1 : 0)} field evidence item(s)</p>
                    </article>
                  ))
              ) : (historyTab === 'contacts' ? directFarmers : savedFarmers).length === 0
                ? <p className="rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-500">{historyTab === 'contacts' ? (words ? 'ఫోన్‌ను పంచుకున్న రైతులు ఇంకా లేరు.' : 'No farmers have shared their contact details yet.') : (words ? 'సేవ్ చేసిన పొలాలు ఇంకా లేవు.' : 'No bookmarked farms yet.')}</p>
                : (historyTab === 'contacts' ? directFarmers : savedFarmers).map(({ phone, listing }) => (
                  <article className="rounded-xl border border-stone-100 bg-stone-50 p-3" key={phone}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-stone-900">{listing?.farmer ?? (words ? 'రైతు' : 'Farmer')}</p>
                        <p className="mt-0.5 text-xs text-stone-500">{phone}{listing ? ` · ${listing.village}, ${listing.mandal}` : ''}</p>
                      </div>
                      {historyTab === 'saved' && <button aria-label={`Remove ${listing?.farmer ?? phone} from saved farms`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" onClick={() => onToggleBookmark(phone)} type="button"><Heart className="h-4 w-4 fill-current" /></button>}
                    </div>
                    {historyTab === 'contacts' && <div className="mt-2 flex flex-wrap gap-2">
                      <a className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-2.5 py-2 text-xs font-bold text-white" href={`tel:+91${phone}`}><Phone className="h-3.5 w-3.5" />{words ? 'కాల్' : 'Call'}</a>
                      <a className="inline-flex items-center gap-1 rounded-lg bg-[#25a45a] px-2.5 py-2 text-xs font-bold text-white" href={`https://wa.me/91${phone}?text=${encodeURIComponent(listing ? `Hello ${listing.farmer}, I am interested in ${listing.crop === 'custom' ? listing.customCropName : listing.crop} (${listing.quantity} kg) at ${listing.village}. Is it available?` : 'Hello, I am interested in your farm listing.')}`} rel="noreferrer" target="_blank"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</a>
                      {listing && <a className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-bold text-stone-700" href={mapsLink(listing)} rel="noreferrer" target="_blank"><MapPin className="h-3.5 w-3.5" />{words ? 'మ్యాప్స్' : 'Maps'}</a>}
                    </div>}
                  </article>
                ))}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900"><BellRing className="h-4 w-4 text-green-700" />{words ? 'యాప్ సెట్టింగ్‌లు' : 'App Settings'}</div>
            <label className="mt-3 flex items-center justify-between gap-3 text-sm font-medium text-stone-700">{words ? 'భాష' : 'Language'}
              <select className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-bold" onChange={(event) => onLanguageChange(event.target.value as Language)} value={language}>
                <option value="en">English</option><option value="te">తెలుగు</option>
              </select>
            </label>
            <AlertToggle checked={alerts.harvestReady} label={words ? 'కోత సిద్ధం అలర్ట్‌లు' : 'Harvest Ready Alerts'} onChange={(checked) => onAlertsChange({ ...alerts, harvestReady: checked })} />
            <AlertToggle checked={alerts.kauluRythuRescue} label={words ? 'కౌలు రైతు సహాయ అలర్ట్‌లు' : 'Kaulu Rythu Rescue Alerts'} onChange={(checked) => onAlertsChange({ ...alerts, kauluRythuRescue: checked })} />
            <InstallAppButton language={language} />
            <p className="mt-2 text-[10px] leading-4 text-stone-400">{words ? 'అలర్ట్ ప్రాధాన్యతలు ఈ పరికరంలో సేవ్ అవుతాయి.' : 'Alert preferences are saved on this device; push notifications are not enabled.'}</p>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div><h3 className="text-sm font-extrabold text-stone-900">{authenticated ? (profile?.name ?? 'Mobile account') : 'Mobile account'}</h3><p className="mt-1 text-xs text-stone-500">{authenticated ? 'Signed in on this device.' : 'Sign in to save farms and access your account.'}</p></div>
              {authenticated
                ? <button className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700" onClick={onSignOut} type="button">{words ? 'సైన్ అవుట్' : 'Sign Out'}</button>
                : <button className="rounded-xl bg-green-800 px-3 py-2 text-xs font-bold text-white" onClick={onSignIn} type="button">{words ? 'సైన్ ఇన్' : 'Sign In'}</button>}
            </div>
          </section>

          <section className="rounded-2xl border border-green-100 bg-green-50 p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-green-950"><CircleHelp className="h-4 w-4" />{words ? 'సహాయం & మధ్యవర్తుల నియమాలు' : 'Help & Anti-Middleman Rules'}</div>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-green-950">
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{words ? 'ఫోన్ పంచుకున్న రైతులతో నేరుగా సంప్రదించండి; ఏజెంట్ల ద్వారా ఒప్పందాలు చేయవద్దు.' : 'Contact farmers who have opted to share their number directly; do not route deals through agents.'}</li>
              <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{words ? 'పికప్‌కు ముందు పొలం, స్టాక్, ధరను నిర్ధారించండి.' : 'Verify the farm, available stock, and price before arranging pickup.'}</li>
              <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{words ? 'మధ్యవర్తి అనుమానం ఉంటే లిస్టింగ్‌లో Report Trader ఉపయోగించండి.' : 'Use Report Trader on a listing if someone is posing as a farmer or demanding a middleman fee.'}</li>
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}

function AlertToggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: (checked: boolean) => void }) {
  return (
    <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-stone-50 px-3 py-2.5 text-xs font-semibold text-stone-700">
      {label}
      <input checked={checked} className="h-4 w-4 accent-green-800" onChange={(event) => onChange(event.target.checked)} type="checkbox" />
    </label>
  );
}
