import { useMemo, useState } from 'react';
import {
  Search, MapPin, Phone, MessageCircle, Package, CalendarDays, LayoutGrid,
} from 'lucide-react';
import { CROPS, CROP_LIST, cropLabel } from '@/lib/crops';
import { STATE_DISTRICTS, DISTRICT_LABELS } from '@/lib/regions';
import type { CropKey } from '@/lib/crops';
import type { ListingWithFarmer } from '@/lib/api';
import { useLang } from './LangContext';
import { next7Days, parseDay } from './relay';

interface Props {
  listings: ListingWithFarmer[];
}

export default function ConsumerDashboard({ listings }: Props) {
  const { lang, t } = useLang();
  const [tab, setTab] = useState<'schedule' | 'browse'>('schedule');

  // browse filters
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [cropFilter, setCropFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const days = useMemo(() => next7Days(), []);
  const todayKey = days[0];

  const browseResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((l) => {
      if (districtFilter !== 'all' && !(l.farmer_district ?? '').includes(districtFilter)) return false;
      if (cropFilter !== 'all' && l.crop !== cropFilter) return false;
      if (q) {
        const hay = `${cropLabel(l.crop, lang)} ${l.farmer_village} ${l.farmer_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, districtFilter, cropFilter, query, lang]);

  return (
    <div className="max-w-md mx-auto px-4 py-4 pb-24">
      <div className="grid grid-cols-2 gap-2 bg-gray-100 rounded-xl p-1">
        <TabButton active={tab === 'schedule'} onClick={() => setTab('schedule')} icon={<CalendarDays className="w-4 h-4" />}>
          {t.dailySchedule}
        </TabButton>
        <TabButton active={tab === 'browse'} onClick={() => setTab('browse')} icon={<LayoutGrid className="w-4 h-4" />}>
          {t.browseAllCrops}
        </TabButton>
      </div>

      {tab === 'browse' && (
        <button
          onClick={() => setTab('schedule')}
          className="mt-3 text-sm font-bold text-green-700 bg-green-50 border-2 border-green-200 rounded-xl px-4 py-2 hover:bg-green-100 active:scale-[0.98] transition-all"
        >
          {t.backToDash}
        </button>
      )}

      {tab === 'schedule' ? (
        <div className="mt-4 space-y-4">
          <p className="text-xs text-gray-500 -mt-1">{t.dailyScheduleHint}</p>
          {days.map((dayKeyStr, idx) => {
            const dayListings = listings.filter((l) => l.relay_date === dayKeyStr);
            if (dayListings.length === 0) return null;
            const d = parseDay(dayKeyStr);
            const weekday = d.toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
            const dayLabel = dayKeyStr === todayKey ? t.today : idx === 1 ? t.tomorrow : t.dayN(idx + 1);
            const totalKg = dayListings.reduce((s, l) => s + Number(l.quantity_kg), 0);
            return (
              <section key={dayKeyStr}>
                <div className="flex items-center justify-between px-1">
                  <h3 className="font-extrabold text-gray-900">
                    {dayLabel} <span className="text-sm font-medium text-gray-500">· {weekday}</span>
                  </h3>
                  <span className="text-xs font-bold text-green-800 bg-green-100 rounded-full px-2 py-1">
                    {totalKg} kg
                  </span>
                </div>
                <div className="mt-2 space-y-3">
                  {dayListings.map((l) => (
                    <ListingCard
                      key={l.id}
                      listing={l}
                      arrivingLabel={t.arrivingKg(String(l.quantity_kg))}
                    />
                  ))}
                </div>
              </section>
            );
          })}
          {listings.length === 0 && (
            <p className="text-center text-gray-500 py-10">{t.emptyConsumer}</p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-12 rounded-xl border-2 border-gray-200 pl-10 pr-4 text-base focus:outline-none focus:border-green-600"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-xs font-medium text-gray-500 mb-1 block">{t.filterDistrict}</span>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="w-full h-11 rounded-xl border-2 border-gray-200 px-2 text-sm bg-white focus:outline-none focus:border-green-600"
              >
                <option value="all">{t.allDistricts}</option>
                {[...STATE_DISTRICTS['Andhra Pradesh'], ...STATE_DISTRICTS['Telangana']].map((d) => (
                  <option key={d} value={d}>{lang === 'te' ? DISTRICT_LABELS[d] ?? d : d}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500 mb-1 block">{t.filterCrop}</span>
              <select
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                className="w-full h-11 rounded-xl border-2 border-gray-200 px-2 text-sm bg-white focus:outline-none focus:border-green-600"
              >
                <option value="all">{t.allCrops}</option>
                {CROP_LIST.map((c) => (
                  <option key={c.key} value={c.key}>{cropLabel(c.key, lang)}</option>
                ))}
              </select>
            </label>
          </div>
          {browseResults.length === 0 && (
            <p className="text-center text-gray-500 py-10">{t.noListings}</p>
          )}
          {browseResults.map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              arrivingLabel={t.arrivingKg(String(l.quantity_kg))}
            />
          ))}
        </div>
      )}
    </div>
  );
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

export function ListingCard({ listing, arrivingLabel }: {
  listing: ListingWithFarmer;
  arrivingLabel?: string;
}) {
  const { lang, t } = useLang();
  const meta = CROPS[listing.crop as CropKey];
  const Icon = meta ? meta.icon : Package;
  const retail = listing.retail_price_per_kg;
  const savePerKg = retail !== null ? Math.max(0, retail - listing.price_per_kg) : null;
  const savePct = savePerKg !== null && retail !== null && retail > 0
    ? Math.round((savePerKg / retail) * 100)
    : null;
  const phone = listing.phone;
  const location = listing.pickup_location;

  return (
    <article className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className={`flex items-center justify-center w-12 h-12 rounded-xl ${meta?.bg ?? 'bg-green-100'} ${meta?.color ?? 'text-green-700'} shrink-0`}>
            <Icon className="w-7 h-7" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className="font-extrabold text-gray-900 text-lg leading-tight">{cropLabel(listing.crop, lang)}</h3>
            <p className="text-sm text-gray-500 truncate flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" /> {listing.farmer_village}
            </p>
          </div>
          {savePerKg !== null && savePerKg > 0 && (
            <span className="flex flex-col items-end bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-full shrink-0">
              <span>{t.saveRs(savePerKg)}</span>
              {savePct !== null && <span className="text-[10px] font-medium">{t.savePercent(savePct)}</span>}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="bg-green-50 rounded-xl py-2">
            <p className="text-[11px] font-medium text-gray-500">{t.farmPrice}</p>
            <p className="text-lg font-extrabold text-green-800">₹{listing.price_per_kg}</p>
            <p className="text-[10px] text-gray-400">{t.perKg}</p>
          </div>
          <div className="bg-gray-50 rounded-xl py-2">
            <p className="text-[11px] font-medium text-gray-500">{t.retailAvg}</p>
            <p className="text-lg font-extrabold text-gray-600">{retail !== null ? `₹${retail}` : '—'}</p>
            <p className="text-[10px] text-gray-400">{t.perKg}</p>
          </div>
          <div className="bg-amber-50 rounded-xl py-2">
            <p className="text-[11px] font-medium text-gray-500">{t.available}</p>
            <p className="text-lg font-extrabold text-amber-700">{listing.quantity_kg}</p>
            <p className="text-[10px] text-gray-400">kg</p>
          </div>
        </div>

        {arrivingLabel && (
          <p className="mt-2 text-xs font-semibold text-green-800 flex items-center gap-1">
            <Package className="w-3.5 h-3.5 shrink-0" /> {arrivingLabel} · {listing.farmer_name}
          </p>
        )}
      </div>

      <div className="border-t-2 border-gray-50 bg-gray-50/60 p-3">
        {phone ? (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-green-800">
              <Phone className="w-4 h-4" /> {listing.farmer_name} · {t.call} / {t.whatsapp} {t.farmer}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${phone.replace(/\s/g, '')}`}
                className="h-12 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-5 h-5" /> {t.call}
              </a>
              <a
                href={`https://wa.me/${phone.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="h-12 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-5 h-5" /> {t.whatsapp}
              </a>
            </div>
            <p className="text-xs text-gray-600 flex items-start gap-1">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {t.pickup} {location}
            </p>
            <a className="inline-flex items-center gap-1 text-xs font-semibold text-green-800 underline" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`} rel="noreferrer" target="_blank">
              <MapPin className="w-3.5 h-3.5" /> Navigate to farm
            </a>
          </div>
        ) : (
          <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">The farmer has not shared a contact number for this listing.</p>
        )}
      </div>
    </article>
  );
}
