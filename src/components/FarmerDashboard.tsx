import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList, CalendarDays, Loader2, CheckCircle2, Sprout, MapPin, Phone,
  TrendingUp, Lightbulb,
} from 'lucide-react';
import CropThumb from '@/components/CropThumb';
import { CROPS, CROP_LIST, cropLabel } from '@/lib/crops';
import type { CropKey } from '@/lib/crops';
import { fetchAllCultivations, fetchCultivations, logCultivation, postListing } from '@/lib/api';
import type { AppUser, Cultivation, ListingWithFarmer } from '@/lib/api';
import { useLang } from './LangContext';
import { next7Days, parseDay, classifyLoad } from './relay';
import type { RelayDayInfo } from './relay';

interface Props {
  user: AppUser;
  myListings: ListingWithFarmer[];
  allListings: ListingWithFarmer[];
  onDataChanged: () => void;
}

export default function FarmerDashboard({ user, myListings, allListings, onDataChanged }: Props) {
  const { lang, t } = useLang();
  const [tab, setTab] = useState<'relay' | 'cultivate'>('relay');
  const [cultivations, setCultivations] = useState<Cultivation[]>([]);
  const [districtCultivations, setDistrictCultivations] = useState<Cultivation[]>([]);

  async function loadCultivations() {
    try {
      const mine = await fetchCultivations(user.id);
      setCultivations(mine);
      const all = await fetchAllCultivations();
      setDistrictCultivations(all.filter((c) => c.farmer_id !== user.id && sameDistrict(c.village, user.district ?? '')));
    } catch {
      setCultivations([]);
      setDistrictCultivations([]);
    }
  }

  useEffect(() => {
    loadCultivations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  return (
    <div className="max-w-md mx-auto px-4 py-4 pb-24">
      <div className="grid grid-cols-2 gap-2 bg-gray-100 rounded-xl p-1">
        <TabButton active={tab === 'relay'} onClick={() => setTab('relay')} icon={<CalendarDays className="w-4 h-4" />}>
          {t.dailyRelay}
        </TabButton>
        <TabButton active={tab === 'cultivate'} onClick={() => setTab('cultivate')} icon={<ClipboardList className="w-4 h-4" />}>
          {t.logCultivation}
        </TabButton>
      </div>

      {tab === 'cultivate' && (
        <button
          onClick={() => setTab('relay')}
          className="mt-3 text-sm font-bold text-green-700 bg-green-50 border-2 border-green-200 rounded-xl px-4 py-2 hover:bg-green-100 active:scale-[0.98] transition-all"
        >
          {t.backToDash}
        </button>
      )}

      {tab === 'relay' ? (
        <RelayCalendar
          user={user}
          allListings={allListings}
          myListings={myListings}
          onDataChanged={onDataChanged}
        />
      ) : (
        <CultivationSection
          user={user}
          cultivations={cultivations}
          districtCultivations={districtCultivations}
          onLogged={loadCultivations}
          lang={lang}
        />
      )}
    </div>
  );
}

function sameDistrict(village: string, district: string): boolean {
  if (!district) return false;
  const v = village.toLowerCase();
  const first = district.split('/')[0].trim().toLowerCase();
  const second = district.split('/')[1]?.trim().toLowerCase() ?? '';
  return v.includes(first) || (second.length > 0 && v.includes(second));
}

function TabButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`h-11 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
        active ? 'bg-white text-green-800 shadow' : 'text-gray-500'
      }`}
    >
      {icon} {children}
    </button>
  );
}

function RelayCalendar({ user, allListings, myListings, onDataChanged }: {
  user: AppUser;
  allListings: ListingWithFarmer[];
  myListings: ListingWithFarmer[];
  onDataChanged: () => void;
}) {
  const { lang, t } = useLang();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropKey | ''>('');
  const [quantityKg, setQuantityKg] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState(user.phone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const days = useMemo(() => {
    const keys = next7Days();
    const todayKey = keys[0];
    return keys.map((key, idx) => {
      const districtListings = allListings.filter(
        (l) => l.relay_date === key && sameDistrict(l.farmer_village, user.district ?? ''),
      );
      const kg = districtListings.reduce((sum, l) => sum + Number(l.quantity_kg), 0);
      const info: RelayDayInfo = {
        date: key,
        label:
          key === todayKey ? t.today : idx === 1 ? t.tomorrow : t.dayN(idx + 1),
        kg,
        count: districtListings.length,
        status: classifyLoad(kg),
      };
      return info;
    });
  }, [allListings, user.district, t]);

  function dayLabel(info: RelayDayInfo): string {
    const d = parseDay(info.date);
    const weekday = d.toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    return `${info.label} · ${weekday}`;
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (!selectedDay) return;
    if (!crop) {
      setError(lang === 'te' ? 'దయచేసి పంట ఎంచుకోండి.' : 'Please pick a crop.');
      return;
    }
    const qty = Number(quantityKg);
    const priceNum = Number(price);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError(lang === 'te' ? 'అందుబాటులో కేజీలు ఇవ్వండి.' : 'Enter available kg (a positive number).');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError(lang === 'te' ? 'కేజీ ధర ఇవ్వండి.' : 'Enter a price per kg (a positive number).');
      return;
    }
    if (!location.trim() || !phone.trim()) {
      setError(lang === 'te' ? 'పికప్ పాయింట్ మరియు ఫోన్ ఇవ్వండి.' : 'Please enter a pickup point and phone number.');
      return;
    }
    setLoading(true);
    try {
      await postListing({
        farmerId: user.id,
        crop,
        quantityKg: qty,
        pricePerKg: priceNum,
        pickupLocation: location,
        phone,
        relayDate: selectedDay,
      });
      setSuccess(true);
      setQuantityKg('');
      setPrice('');
      setLocation('');
      setSelectedDay(null);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.somethingWrong);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm">
        <h2 className="font-extrabold text-gray-900">{t.relayCalendar}</h2>
        <p className="text-xs text-gray-500 mt-0.5">{t.relayCalendarHint}</p>
        <div className="mt-3 space-y-2">
          {days.map((info) => {
            const claimed = myListings.some((l) => l.relay_date === info.date);
            const statusStyle =
              info.status === 'open'
                ? 'bg-green-50 border-green-200'
                : info.status === 'filling'
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-red-50 border-red-200';
            const badge =
              info.status === 'open'
                ? { icon: '🟢', text: t.openSlotHighDemand, cls: 'bg-green-100 text-green-800' }
                : info.status === 'filling'
                  ? { icon: '🟡', text: t.fillingUp, cls: 'bg-yellow-100 text-yellow-800' }
                  : { icon: '🔴', text: t.fullOversupplied, cls: 'bg-red-100 text-red-700' };
            return (
              <button
                key={info.date}
                disabled={claimed || info.status === 'full'}
                onClick={() => {
                  setSelectedDay(info.date);
                  setSuccess(false);
                }}
                className={`w-full text-left rounded-xl border-2 p-3 transition-all ${statusStyle} ${
                  selectedDay === info.date ? 'ring-2 ring-green-600' : ''
                } ${claimed || info.status === 'full' ? 'opacity-70 cursor-not-allowed' : 'hover:shadow active:scale-[0.99]'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 text-sm truncate">{dayLabel(info)}</p>
                    <p className="text-xs text-gray-500">
                      {info.count > 0
                        ? `${info.count} · ${info.kg} kg ${lang === 'te' ? 'రానున్నాయి' : 'scheduled'}`
                        : lang === 'te'
                          ? 'ఎవరూ ప్లాన్ చేయలేదు'
                          : 'Nobody scheduled yet'}
                    </p>
                  </div>
                  {claimed ? (
                    <span className="text-xs font-bold text-green-700 bg-white border border-green-200 rounded-full px-2 py-1 shrink-0">
                      {lang === 'te' ? 'మీ రోజు' : 'Your day'}
                    </span>
                  ) : info.status === 'full' ? (
                    <span className="text-xs font-bold text-red-700 bg-white border border-red-200 rounded-full px-2 py-1 shrink-0">
                      {t.pickAnotherDay}
                    </span>
                  ) : (
                    <span className={`text-xs font-bold rounded-full px-2 py-1 shrink-0 ${badge.cls}`}>
                      {badge.icon} {badge.text}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <form onSubmit={handleClaim} className="bg-white rounded-2xl border-2 border-green-200 p-4 space-y-4 shadow-sm">
          <button
            type="button"
            onClick={() => setSelectedDay(null)}
            className="text-sm font-bold text-green-700 bg-green-50 border-2 border-green-200 rounded-xl px-4 py-2 hover:bg-green-100 active:scale-[0.98] transition-all"
          >
            {lang === 'te' ? '← వెనక్కి' : '← Back to 7-Day Calendar'}
          </button>
          <p className="font-extrabold text-green-800">
            {t.claimDayPost} · {dayLabel(days.find((d) => d.date === selectedDay)!)}
          </p>
          <div>
            <p className="text-sm font-bold text-gray-900 mb-2">{t.selectCrop}</p>
            <div className="grid grid-cols-4 gap-2">
              {CROP_LIST.map((c) => {
                return (
                  <button
                    type="button"
                    key={c.key}
                    onClick={() => setCrop(c.key)}
                    className={`flex flex-col items-center gap-1 py-2 rounded-xl border-2 transition-all ${
                      crop === c.key ? 'border-green-600 bg-green-50' : 'border-gray-100 bg-gray-50 hover:border-green-200'
                    }`}
                  >
                    <CropThumb crop={c} className="h-14 w-14 rounded-lg" />
                    <span className="text-[10px] font-semibold text-gray-700 text-center leading-tight">
                      {cropLabel(c.key, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1">{t.availableKg}</span>
              <input
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                inputMode="numeric"
                placeholder="e.g. 850"
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1">{t.pricePerKg}</span>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 18"
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              <MapPin className="w-4 h-4" /> {t.pickupDropPoint}
            </span>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Farm gate at Chevella village"
              className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              <Phone className="w-4 h-4" /> {t.yourPhone}
            </span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
            />
          </label>
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-lg font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CalendarDays className="w-5 h-5" />}
            {t.claimDayPost}
          </button>
        </form>
      )}

      {success && (
        <p className="flex items-center gap-2 text-sm text-green-800 bg-green-50 rounded-lg p-3">
          <CheckCircle2 className="w-4 h-4" /> {t.harvestPosted}
        </p>
      )}

      {myListings.length === 0 && (
        <p className="text-center text-gray-500 py-6 bg-white rounded-2xl border-2 border-dashed border-gray-200 text-sm">
          {t.noListingsYet}
        </p>
      )}

      {myListings.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-bold text-gray-900 px-1">{t.yourLiveListings}</p>
          {myListings.map((l) => {
            const meta = CROPS[l.crop as CropKey];
            const Icon = meta ? meta.icon : Sprout;
            return (
              <div key={l.id} className="bg-white rounded-xl border-2 border-gray-100 p-3 flex items-center gap-3">
                <span className={`flex items-center justify-center w-10 h-10 rounded-lg ${meta?.bg ?? 'bg-green-100'} ${meta?.color ?? 'text-green-700'} shrink-0`}>
                  <Icon className="w-6 h-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900 text-sm">
                    {cropLabel(l.crop, lang)} · ₹{l.price_per_kg}/kg · {l.relay_date}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{l.quantity_kg} kg · {l.pickup_location}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CultivationSection({ user, cultivations, districtCultivations, onLogged, lang }: {
  user: AppUser;
  cultivations: Cultivation[];
  districtCultivations: Cultivation[];
  onLogged: () => void;
  lang: 'en' | 'te';
}) {
  const { t } = useLang();
  const [crop, setCrop] = useState<CropKey | ''>('');
  const [acres, setAcres] = useState('');
  const [village, setVillage] = useState(user.village_city);
  const [week, setWeek] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const radar = useMemo(() => {
    const totals = new Map<CropKey, number>();
    for (const c of [...districtCultivations, ...cultivations]) {
      if (!c.acres) continue;
      totals.set(c.crop as CropKey, (totals.get(c.crop as CropKey) ?? 0) + Number(c.acres));
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [districtCultivations, cultivations]);

  const tip = useMemo(() => {
    const all = CROP_LIST.map((c) => c.key);
    const planted = new Set(radar.map(([k]) => k));
    const open = all.filter((k) => !planted.has(k));
    return open;
  }, [radar]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (!crop) {
      setError(lang === 'te' ? 'దయచేసి పంట ఎంచుకోండి.' : 'Please pick a crop.');
      return;
    }
    const acresNum = acres.trim() ? Number(acres) : null;
    if (acresNum !== null && (!Number.isFinite(acresNum) || acresNum <= 0)) {
      setError(lang === 'te' ? 'సరైన ఎకరాలు ఇవ్వండి.' : 'Enter valid acres.');
      return;
    }
    if (!week.trim() || !village.trim()) {
      setError(lang === 'te' ? 'దయచేసి వారం మరియు గ్రామం నింపండి.' : 'Please fill in harvest week and village.');
      return;
    }
    setLoading(true);
    try {
      await logCultivation({
        farmerId: user.id,
        crop,
        quantity: `${acresNum ?? 0} acres`,
        acres: acresNum,
        expectedHarvestMonth: week,
        village,
      });
      setSuccess(true);
      setAcres('');
      onLogged();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.somethingWrong);
    } finally {
      setLoading(false);
    }
  }

  const maxAcres = radar.length > 0 ? radar[0][1] : 1;

  return (
    <div className="mt-4 space-y-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border-2 border-gray-100 p-4 space-y-4 shadow-sm">
        <div>
          <p className="text-sm font-bold text-gray-900 mb-2">{t.selectCrop}</p>
          <div className="grid grid-cols-4 gap-2">
            {CROP_LIST.map((c) => {
              return (
                <button
                  type="button"
                  key={c.key}
                  onClick={() => setCrop(c.key)}
                  className={`flex flex-col items-center gap-1 py-2 rounded-xl border-2 transition-all ${
                    crop === c.key ? 'border-green-600 bg-green-50' : 'border-gray-100 bg-gray-50 hover:border-green-200'
                  }`}
                >
                  <CropThumb crop={c} className="h-14 w-14 rounded-lg" />
                  <span className="text-[10px] font-semibold text-gray-700 text-center leading-tight">
                    {cropLabel(c.key, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1">{t.acresPlanted}</span>
            <input
              value={acres}
              onChange={(e) => setAcres(e.target.value)}
              inputMode="decimal"
              placeholder={t.acresPlaceholder}
              className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 mb-1">{t.expectedHarvestWeek}</span>
            <input
              value={week}
              onChange={(e) => setWeek(e.target.value)}
              placeholder={t.weekPlaceholder}
              className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
            <MapPin className="w-4 h-4" /> {t.villageMandal}
          </span>
          <input
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
          />
        </label>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{error}</p>}
        {success && (
          <p className="flex items-center gap-2 text-sm text-green-800 bg-green-50 rounded-lg p-3">
            <CheckCircle2 className="w-4 h-4" /> {t.cultivationLogged}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-14 bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-lg font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sprout className="w-5 h-5" />}
          {t.logCultivationFree}
        </button>
      </form>

      <div className="bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm">
        <h3 className="font-extrabold text-gray-900 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-green-700" /> {t.districtSowingRadar}
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">{t.sowingRadarHint}</p>
        {radar.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">
            {lang === 'te' ? 'ఇంకా నమోదులు లేవు.' : 'No sowing logged in your district yet.'}
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {radar.map(([key, total]) => {
              const meta = CROPS[key];
              const Icon = meta ? meta.icon : Sprout;
              return (
                <div key={key} className="flex items-center gap-2">
                  <span className={`flex items-center justify-center w-8 h-8 rounded-lg ${meta?.bg ?? 'bg-green-100'} ${meta?.color ?? 'text-green-700'} shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs font-semibold text-gray-700">
                      <span>{cropLabel(key, lang)}</span>
                      <span>{total} {lang === 'te' ? 'ఎకరాలు' : 'acres'}</span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-green-600 rounded-full transition-all"
                        style={{ width: `${Math.round((total / maxAcres) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tip.length > 0 && (
          <p className="mt-3 flex items-start gap-2 text-sm text-amber-900 bg-amber-50 rounded-xl p-3">
            <Lightbulb className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
            <span>
              <strong>{t.smartTip}:</strong> {t.smartTipBody} {tip.map((k) => cropLabel(k, lang)).join(', ')}.
            </span>
          </p>
        )}
      </div>

      {cultivations.length === 0 && (
        <p className="text-center text-gray-500 py-6 bg-white rounded-2xl border-2 border-dashed border-gray-200 text-sm">
          {t.noCropsYet}
        </p>
      )}

      {cultivations.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-bold text-gray-900 px-1">{t.yourCultivationLog}</p>
          {cultivations.map((c) => {
            const meta = CROPS[c.crop as CropKey];
            const Icon = meta ? meta.icon : Sprout;
            return (
              <div key={c.id} className="bg-white rounded-xl border-2 border-gray-100 p-3 flex items-center gap-3">
                <span className={`flex items-center justify-center w-10 h-10 rounded-lg ${meta?.bg ?? 'bg-green-100'} ${meta?.color ?? 'text-green-700'} shrink-0`}>
                  <Icon className="w-6 h-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900 text-sm">{cropLabel(c.crop, lang)} · {c.expected_harvest_month}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {c.acres ? `${c.acres} ${lang === 'te' ? 'ఎకరాలు' : 'acres'} · ${c.village}` : c.village}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
