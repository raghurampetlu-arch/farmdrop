import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, BarChart3, Check, Clock3, PencilLine, Search } from 'lucide-react';
import CropThumb from '@/components/CropThumb';
import { CROPS, formatPrice, getRate, getRecommendedDirectPrice } from '@/lib/farmdropData';
import type { CropCategory, CropKey, DailyRate, Language } from '@/lib/farmdropData';

const CATEGORIES: Array<{ key: CropCategory; en: string; te: string; photo: CropKey }> = [
  { key: 'vegetables', en: 'Vegetables', te: 'కూరగాయలు', photo: 'tomato' },
  { key: 'fruits', en: 'Fruits', te: 'పండ్లు', photo: 'banganapalli-mango' },
  { key: 'aqua', en: 'Aqua', te: 'ఆక్వా', photo: 'vannamei-40c' },
  { key: 'grains', en: 'Grains & Cash Crops', te: 'ధాన్యాలు & వాణిజ్య పంటలు', photo: 'rice-paddy' },
];

interface BoardProps {
  rates: DailyRate[];
  language: Language;
  updatedLabel: string;
  onEdit: () => void;
}

export default function RatesBoard({ rates, language, updatedLabel, onEdit }: BoardProps) {
  const [category, setCategory] = useState<CropCategory>('vegetables');
  const [query, setQuery] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [pinError, setPinError] = useState('');
  const isTe = language === 'te';
  const crops = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return CROPS.filter((crop) => search
      ? `${crop.name} ${crop.nameTe}`.toLocaleLowerCase().includes(search)
      : crop.category === category);
  }, [category, query]);

  function submitAdminPin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (adminPin !== '1234') {
      setPinError(isTe ? 'తప్పు PIN. మళ్లీ ప్రయత్నించండి.' : 'Incorrect PIN. Try again.');
      return;
    }
    setPinOpen(false);
    setAdminPin('');
    setPinError('');
    onEdit();
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      {pinOpen && <div className="fixed inset-0 z-50 grid animate-[fade-in_180ms_ease-out] place-items-center bg-black/45 p-4">
        <section aria-labelledby="admin-pin-title" aria-modal="true" className="w-full max-w-md animate-[sheet-up_220ms_ease-out] rounded-3xl bg-white p-5 shadow-2xl sm:p-7" role="dialog">
          <button onClick={() => { setPinOpen(false); setPinError(''); setAdminPin(''); }} className="mb-4 inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm font-bold text-stone-700 hover:border-green-500" type="button"><ArrowLeft className="h-4 w-4" />{isTe ? 'వెనక్కి' : 'Back'}</button>
          <h2 className="text-xl font-extrabold text-stone-900" id="admin-pin-title">{isTe ? 'నిర్వాహక PIN నమోదు చేయండి' : 'Admin PIN required'}</h2>
          <p className="mt-1 text-sm text-stone-500">{isTe ? 'ధరలను మార్చడానికి నిర్వాహక అనుమతి అవసరం.' : 'Only an administrator can edit the daily market benchmarks.'}</p>
          <form className="mt-5 space-y-3" onSubmit={submitAdminPin}>
            <label className="block text-xs font-bold text-stone-600">4-digit Admin PIN<input autoComplete="off" autoFocus className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-center text-lg font-extrabold tracking-[0.35em] outline-none focus:border-green-600" inputMode="numeric" maxLength={4} onChange={(event) => { setAdminPin(event.target.value.replace(/\D/g, '').slice(0, 4)); setPinError(''); }} pattern="[0-9]{4}" required type="text" value={adminPin} /></label>
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Local demo PIN for testing: <strong>1234</strong>. A production app needs server-side authorization.</p>
            {pinError && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700" role="alert">{pinError}</p>}
            <button className="w-full rounded-xl bg-[#15803d] px-4 py-3 text-sm font-bold text-white hover:bg-[#116832]" type="submit">{isTe ? 'PIN ధృవీకరించండి' : 'Verify PIN'}</button>
          </form>
        </section>
      </div>}
      <section className="flex flex-col gap-4 rounded-3xl bg-[#174b2b] px-6 py-7 text-white sm:flex-row sm:items-end sm:justify-between sm:px-9">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-green-100"><BarChart3 className="h-4 w-4" />PRICE TRANSPARENCY · AP & TELANGANA</div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{isTe ? 'నేటి ధరలు' : "Today's Rates"}</h1>
          <p className="mt-2 max-w-xl text-sm text-green-100">{isTe ? 'మార్కెట్, రైతు నేరుగా మరియు నగర రిటైల్ ధరలను పోల్చండి.' : 'Compare mandi benchmarks, recommended direct farm-gate prices, and city retail rates. Farm-gate prices target 15–20% above mandi and 25–35% below retail.'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-semibold text-green-50 ring-1 ring-white/15"><Clock3 className="h-4 w-4" />{isTe ? 'చివరిగా నవీకరించబడింది' : 'Last Updated'}: {updatedLabel}</span>
          <button onClick={() => setPinOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-green-900 shadow-sm hover:bg-green-50" type="button"><PencilLine className="h-4 w-4" />{isTe ? 'రోజువారీ ధరలను మార్చండి' : 'Update Daily Rates'}</button>
        </div>
      </section>

      <section className="mt-6">
        <div role="tablist" aria-label="Rate categories" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((item) => {
            const photo = CROPS.find((crop) => crop.key === item.photo)!;
            return (
              <button aria-selected={category === item.key} key={item.key} onClick={() => { setCategory(item.key); setQuery(''); }} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${category === item.key ? 'border-green-700 bg-green-50 ring-2 ring-green-700/15' : 'border-stone-200 bg-white hover:border-green-400'}`} role="tab" type="button">
                <CropThumb crop={photo} className="h-14 w-16 shrink-0 rounded-xl" />
                <span className="min-w-0"><span className="block text-sm font-extrabold text-stone-800">{isTe ? item.te : item.en}</span><span className="mt-0.5 block text-xs text-stone-500">{item.key === 'aqua' ? 'Vannamei 40C · Rohu · Catla' : `${CROPS.filter((crop) => crop.category === item.key).length} fresh farm items`}</span></span>
              </button>
            );
          })}
        </div>
      </section>

      <label className="relative mt-5 block">
        <span className="sr-only">Search crop</span>
        <Search className="absolute left-4 top-3.5 h-4 w-4 text-stone-400" />
        <input className="w-full rounded-xl border border-stone-200 bg-white py-3 pl-11 pr-4 text-sm outline-none placeholder:text-stone-400 focus:border-green-600" onChange={(event) => setQuery(event.target.value)} placeholder={isTe ? 'పంట వెతకండి...' : 'Search Crop...'} value={query} />
      </label>

      <section className="mt-6 overflow-hidden rounded-2xl border border-[#e6e9df] bg-white shadow-sm">
        <div className="hidden grid-cols-[minmax(190px,1.3fr)_repeat(3,minmax(130px,1fr))] gap-3 border-b border-stone-100 bg-stone-50 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-stone-500 md:grid">
          <div>{isTe ? 'పంట / మార్కెట్' : 'Crop / benchmark market'}</div>
          <div>{isTe ? 'మార్కెట్ ధర' : 'Mandi / Wholesale Rate'}</div>
          <div className="text-green-800">{isTe ? 'రైతు నేరుగా ధర' : 'Recommended Direct Farm-Gate Price'}</div>
          <div>{isTe ? 'రిటైల్ ధర' : 'City Retail Price'}</div>
        </div>
        <div className="divide-y divide-stone-100">
          {crops.length === 0 && <p className="px-5 py-10 text-center text-sm text-stone-500">{isTe ? 'పంటలు కనబడలేదు.' : 'No crops match your search.'}</p>}
          {crops.map((crop) => {
            const rate = getRate(rates, crop.key);
            return (
              <article key={crop.key} className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(190px,1.3fr)_repeat(3,minmax(130px,1fr))] md:items-center md:px-5">
                <div className="flex items-center gap-3">
                  <CropThumb crop={crop} className="h-14 w-16 shrink-0 rounded-xl" />
                  <div className="min-w-0"><h2 className="text-sm font-extrabold text-stone-900">{isTe ? crop.nameTe : crop.name}</h2><p className="mt-1 text-[11px] text-stone-500">{rate.market} market · mandi & farm gate ₹/{rate.priceUnit}</p></div>
                </div>
                <div className="grid grid-cols-3 gap-2 md:contents">
                <div className="rounded-xl bg-stone-50 px-2.5 py-2 md:bg-transparent md:px-0"><div className="text-[9px] font-bold uppercase leading-4 text-stone-500 md:hidden">{isTe ? 'మార్కెట్' : 'Mandi'}</div><div className="text-sm font-bold text-stone-700">₹{formatPrice(rate.mandiPrice)}<span className="text-[10px] font-normal text-stone-400">/{rate.priceUnit}</span></div></div>
                <div className="rounded-xl bg-green-50 px-2.5 py-2 ring-1 ring-green-100 md:bg-green-50/70"><div className="text-[9px] font-bold uppercase leading-4 text-green-800 md:hidden">{isTe ? 'రైతు ధర' : 'Farm gate'}</div><div className="flex items-center gap-1 text-sm font-extrabold text-green-800">₹{formatPrice(rate.directPrice)}<span className="text-[10px] font-medium text-green-700">/{rate.priceUnit}</span><ArrowDown className="ml-auto h-3.5 w-3.5" /></div></div>
                <div className="rounded-xl bg-stone-50 px-2.5 py-2 md:bg-transparent md:px-0"><div className="text-[9px] font-bold uppercase leading-4 text-stone-500 md:hidden">{isTe ? 'రిటైల్' : 'Retail'}</div><div className="text-sm font-bold text-stone-700">₹{formatPrice(rate.retailPrice)}<span className="text-[10px] font-normal text-stone-400">/kg</span></div></div>
                </div>
              </article>
            );
          })}
        </div>
        <div className="border-t border-stone-100 bg-stone-50 px-5 py-3 text-[11px] leading-5 text-stone-500">Grain MSP/FRP references use the 2025–26 season; turmeric is an indicative Nizamabad mandi benchmark (not an MSP). Retail and farm-gate figures are planning estimates, not live arrivals. Confirm current local rates before purchase.</div>
      </section>
    </main>
  );
}

interface EditorProps {
  rates: DailyRate[];
  language: Language;
  onBack: () => void;
  onSave: (rates: DailyRate[]) => void;
}

export function RateEditor({ rates, language, onBack, onSave }: EditorProps) {
  const [draft, setDraft] = useState(rates);
  const isTe = language === 'te';
  useEffect(() => setDraft(rates), [rates]);
  function update(crop: DailyRate['crop'], field: 'mandiPrice' | 'retailPrice', value: number) {
    setDraft((current) => current.map((item) => {
      if (item.crop !== crop) return item;
      const updated = { ...item, [field]: value };
      return { ...updated, directPrice: getRecommendedDirectPrice(updated.mandiPrice, updated.retailPrice, updated.priceUnit) ?? updated.directPrice };
    }));
  }
  const categories: CropCategory[] = ['vegetables', 'fruits', 'aqua', 'grains'];
  const hasInvalidRange = draft.some((item) => getRecommendedDirectPrice(item.mandiPrice, item.retailPrice, item.priceUnit) === null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hasInvalidRange) return;
    const updatedRates: DailyRate[] = [];
    for (const item of draft) {
      const directPrice = getRecommendedDirectPrice(item.mandiPrice, item.retailPrice, item.priceUnit);
      if (directPrice === null) return;
      updatedRates.push({ ...item, directPrice });
    }
    onSave(updatedRates);
  }

  return (
    <div className="fixed inset-0 z-50 animate-[fade-in_180ms_ease-out] overflow-y-auto bg-black/45 p-3 sm:p-8">
      <section aria-labelledby="rate-editor-title" aria-modal="true" className="mx-auto my-2 max-w-5xl animate-[sheet-up_220ms_ease-out] rounded-3xl bg-white shadow-2xl sm:my-8" role="dialog">
        <header className="sticky top-0 z-10 rounded-t-3xl border-b border-stone-100 bg-white/95 p-4 backdrop-blur sm:p-6">
          <button onClick={onBack} className="mb-4 inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm font-bold text-stone-700 hover:border-green-500" type="button"><ArrowLeft className="h-4 w-4" />{isTe ? 'వెనక్కి' : 'Back'}</button>
          <h1 className="text-2xl font-extrabold text-stone-900" id="rate-editor-title">{isTe ? 'రోజువారీ ధరలను నవీకరించండి' : 'Update Daily Rates'}</h1>
          <p className="mt-1 text-sm text-stone-500">{isTe ? 'రైతు ధర స్వయంచాలకంగా లెక్కించబడుతుంది; ఈ పరికరంలో ధరలు సేవ్ అవుతాయి.' : 'Mandi and retail inputs determine the recommended farm-gate price (15–20% over mandi and 25–35% below retail). Changes save locally on this device.'}</p>
        </header>
        <form className="space-y-6 p-4 sm:p-6" onSubmit={submit}>
          {categories.map((category) => (
            <section key={category}>
              <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-green-900">{category === 'vegetables' ? (isTe ? 'కూరగాయలు' : 'Vegetables') : category === 'fruits' ? (isTe ? 'పండ్లు' : 'Fruits') : category === 'aqua' ? (isTe ? 'ఆక్వా / చేపలు & రొయ్యలు' : 'Aqua / Fish & Prawns') : (isTe ? 'ధాన్యాలు & వాణిజ్య పంటలు' : 'Grains & Cash Crops')}</h2>
              <div className="space-y-3">
                {CROPS.filter((crop) => crop.category === category).map((crop) => {
                  const rate = draft.find((item) => item.crop === crop.key) ?? getRate(draft, crop.key);
                  const directPrice = getRecommendedDirectPrice(rate.mandiPrice, rate.retailPrice, rate.priceUnit);
                  return (
                    <div className="grid gap-3 rounded-2xl border border-stone-200 p-3 sm:grid-cols-[minmax(140px,1fr)_repeat(3,minmax(120px,1fr))] sm:items-end" key={crop.key}>
                      <div className="flex items-center gap-2"><CropThumb crop={crop} className="h-12 w-14 rounded-lg" /><div><div className="text-sm font-bold text-stone-800">{isTe ? crop.nameTe : crop.name}</div><div className="text-[11px] text-stone-500">{rate.market}</div></div></div>
                      {(['mandiPrice', 'directPrice', 'retailPrice'] as const).map((field) => <label className="block text-[10px] font-bold uppercase tracking-wide text-stone-500" key={field}>{field === 'mandiPrice' ? `Mandi ₹/${rate.priceUnit}` : field === 'directPrice' ? `Recommended farm gate ₹/${rate.priceUnit}` : 'Retail ₹/kg'}{field === 'directPrice' ? <><output className={`mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm font-bold ${directPrice === null ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-900'}`}>{directPrice === null ? (isTe ? 'ధరలు సరిచేయండి' : 'Adjust prices') : `₹${formatPrice(directPrice)} / ${rate.priceUnit}`}</output>{directPrice === null && <span className="mt-1 block normal-case text-red-700">{isTe ? 'ఈ ధరలతో లక్ష్య మార్జిన్ సాధ్యం కాదు.' : 'No price can meet both target ranges with these inputs.'}</span>}</> : <input className="mt-1 block w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-bold text-stone-800 outline-none focus:border-green-600" min="0.1" required step="0.1" type="number" value={rate[field]} onChange={(event) => update(crop.key, field, Number(event.target.value))} />}</label>)}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="flex flex-col-reverse gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
            <button onClick={onBack} className="rounded-xl border border-stone-200 px-5 py-3 text-sm font-bold text-stone-700 hover:bg-stone-50" type="button">{isTe ? 'రద్దు' : 'Cancel'}</button>
            <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-bold text-white hover:bg-[#116832] disabled:cursor-not-allowed disabled:opacity-50" disabled={hasInvalidRange} type="submit"><Check className="h-4 w-4" />{isTe ? 'ధరలను సేవ్ చేయండి' : 'Save daily rates'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
