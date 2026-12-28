import { useState } from 'react';
import { Tractor, ShoppingBasket, Phone, User, MapPin, Sprout, Loader2, AlertCircle, Globe, Search } from 'lucide-react';
import { createUser, findUserByPhone } from '@/lib/api';
import type { AppUser } from '@/lib/api';
import { STATES, STATE_DISTRICTS, STATE_LABELS, DISTRICT_LABELS, lookupByPincode, lookupByName } from '@/lib/regions';
import type { PostalLookupResult } from '@/lib/regions';
import { useLang } from './LangContext';

interface Props {
  onAuth: (user: AppUser) => void;
}

export default function LandingScreen({ onAuth }: Props) {
  const { lang, t } = useLang();
  const [role, setRole] = useState<'farmer' | 'consumer' | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<string>(STATES[0]);
  const [district, setDistrict] = useState<string>(STATE_DISTRICTS[STATES[0]][0]);
  const [lookup, setLookup] = useState('');
  const [lookupResults, setLookupResults] = useState<PostalLookupResult[] | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [villageCity, setVillageCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const districts = STATE_DISTRICTS[state];

  function handleStateChange(next: string) {
    setState(next);
    setDistrict(STATE_DISTRICTS[next][0]);
  }

  async function runLookup() {
    const q = lookup.trim();
    if (!q) return;
    setLookingUp(true);
    setLookupResults(null);
    try {
      const isPin = /^\d{6}$/.test(q);
      const results = isPin ? await lookupByPincode(q) : await lookupByName(q);
      setLookupResults(results);
      // Pincode lookups reliably tell us the state + district: auto-fill them.
      if (isPin && results.length > 0) {
        const first = results[0];
        if (first.state && first.state !== state) {
          setState(first.state);
          const ds = STATE_DISTRICTS[first.state];
          const match = ds.find((d) => first.district.toLowerCase().includes(d.toLowerCase()) || d.toLowerCase().includes(first.district.toLowerCase()));
          if (match) setDistrict(match);
        }
        if (!villageCity.trim()) setVillageCity(`${first.village}, ${first.mandal || first.district}`);
      }
    } catch {
      setLookupResults([]);
    } finally {
      setLookingUp(false);
    }
  }

  function pickResult(r: PostalLookupResult) {
    setVillageCity(`${r.village}, ${r.mandal || r.district}${r.pincode ? ` - ${r.pincode}` : ''}`);
    if (r.state) {
      setState(r.state);
      const ds = STATE_DISTRICTS[r.state];
      const match = ds.find((d) => r.district.toLowerCase().includes(d.toLowerCase()) || d.toLowerCase().includes(r.district.toLowerCase()));
      if (match) setDistrict(match);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!role) return;
    if (!name.trim() || !phone.trim() || !villageCity.trim()) {
      setError(t.pleaseFillAll);
      return;
    }
    if (!/^[0-9+\s-]{10,15}$/.test(phone.trim())) {
      setError(t.invalidPhone);
      return;
    }
    setLoading(true);
    try {
      const existing = await findUserByPhone(phone);
      if (existing) {
        if (existing.role !== role) {
          setError(t.registeredAs(existing.role === 'farmer' ? t.farmer : t.consumer));
          setLoading(false);
          return;
        }
        onAuth(existing);
        return;
      }
      const user = await createUser({
        name,
        phone,
        role,
        village_city: villageCity,
        state,
        district,
      });
      onAuth(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.somethingWrong);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-green-50 via-white to-green-50 flex flex-col">
      <div className="flex justify-end px-4 pt-4">
        <LangToggle />
      </div>
      <header className="pt-6 pb-6 px-5 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-700 text-white shadow-lg shadow-green-700/25 mb-4">
          <Sprout className="w-9 h-9" />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">FarmDrop</h1>
        <p className="mt-2 text-gray-600 text-base leading-relaxed max-w-xs mx-auto">{lang === 'te' ? 'ఆంధ్రప్రదేశ్, తెలంగాణలోని రైతులతో నేరుగా వ్యాపారం చేయండి.' : 'Direct farm trade across Andhra Pradesh and Telangana.'}</p>
      </header>

      <main className="flex-1 px-5 pb-10 w-full max-w-md mx-auto">
        {!role ? (
          <div className="space-y-4">
            <p className="text-center text-sm font-medium text-gray-500">{t.continueAs}</p>
            <button
              onClick={() => setRole('farmer')}
              className="w-full flex items-center gap-4 bg-white rounded-2xl p-5 border-2 border-gray-100 shadow-sm active:scale-[0.98] hover:border-green-600 transition-all text-left"
            >
              <span className="flex items-center justify-center w-14 h-14 rounded-xl bg-green-100 text-green-700">
                <Tractor className="w-8 h-8" />
              </span>
              <span>
                <span className="block text-lg font-bold text-gray-900">{t.iAmFarmer}</span>
                <span className="block text-sm text-gray-500">{t.farmerSub}</span>
              </span>
            </button>
            <button
              onClick={() => setRole('consumer')}
              className="w-full flex items-center gap-4 bg-white rounded-2xl p-5 border-2 border-gray-100 shadow-sm active:scale-[0.98] hover:border-green-600 transition-all text-left"
            >
              <span className="flex items-center justify-center w-14 h-14 rounded-xl bg-amber-100 text-amber-700">
                <ShoppingBasket className="w-8 h-8" />
              </span>
              <span>
                <span className="block text-lg font-bold text-gray-900">{t.iAmConsumer}</span>
                <span className="block text-sm text-gray-500">{t.consumerSub}</span>
              </span>
            </button>
            <div className="mt-6 bg-green-700 text-white rounded-2xl p-4 text-center text-sm font-medium">
              {lang === 'te' ? 'రైతులతో నేరుగా, ఉచితంగా సంప్రదించండి.' : 'Contact farmers directly at no charge.'}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setRole(null)} className="text-sm font-medium text-green-700 hover:underline">
                {t.changeRole}
              </button>
              <LangToggle />
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`flex items-center justify-center w-10 h-10 rounded-lg ${
                  role === 'farmer' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                {role === 'farmer' ? <Tractor className="w-6 h-6" /> : <ShoppingBasket className="w-6 h-6" />}
              </span>
              <span className="font-bold text-gray-900">
                {role === 'farmer' ? t.signUpLogInFarmer : t.signUpLogInConsumer}
              </span>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                <User className="w-4 h-4" /> {t.fullName}
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.namePlaceholder}
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                <Phone className="w-4 h-4" /> {t.phoneNumber}
              </span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                placeholder={t.phonePlaceholder}
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
              />
              <span className="text-xs text-gray-400 mt-1 block">{t.phoneHint}</span>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1">{t.state}</span>
              <select
                value={state}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-3 text-base bg-white focus:outline-none focus:border-green-600"
              >
                {STATES.map((s) => (
                  <option key={s} value={s}>
                    {lang === 'te' ? STATE_LABELS[s] : s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1">{t.districtCity}</span>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-3 text-base bg-white focus:outline-none focus:border-green-600"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {lang === 'te' ? DISTRICT_LABELS[d] ?? d : d}
                  </option>
                ))}
              </select>
            </label>

            <div className="bg-green-50/60 border border-green-100 rounded-xl p-3 space-y-2">
              <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                <Search className="w-4 h-4" /> {t.pincodeVillage}
              </span>
              <div className="flex gap-2">
                <input
                  value={lookup}
                  onChange={(e) => setLookup(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      runLookup();
                    }
                  }}
                  placeholder={t.pincodePlaceholder}
                  className="flex-1 h-12 rounded-xl border-2 border-gray-200 px-4 text-base bg-white focus:outline-none focus:border-green-600"
                />
                <button
                  type="button"
                  onClick={runLookup}
                  disabled={lookingUp}
                  className="h-12 px-4 rounded-xl bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white font-bold transition-colors"
                >
                  {lookingUp ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                </button>
              </div>
              {lookupResults !== null && (
                lookupResults.length === 0 ? (
                  <p className="text-xs text-gray-500">{t.noMatches}</p>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-gray-600">{t.chooseLocation}</p>
                    <div className="mt-1 max-h-40 overflow-y-auto space-y-1">
                      {lookupResults.map((r, i) => (
                        <button
                          type="button"
                          key={`${r.postOffice}-${r.pincode}-${i}`}
                          onClick={() => pickResult(r)}
                          className="w-full text-left text-sm bg-white border border-gray-200 hover:border-green-500 rounded-lg px-3 py-2 transition-colors"
                        >
                          <span className="font-semibold text-gray-900">{r.postOffice}</span>
                          <span className="text-gray-500"> · {r.mandal || r.district} · {r.district} · {r.state} · {r.pincode}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>

            <label className="block">
              <span className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                <MapPin className="w-4 h-4" /> {t.villageMandal}
              </span>
              <input
                value={villageCity}
                onChange={(e) => setVillageCity(e.target.value)}
                placeholder={t.villagePlaceholder}
                className="w-full h-12 rounded-xl border-2 border-gray-200 px-4 text-base focus:outline-none focus:border-green-600"
              />
              <span className="text-xs text-gray-400 mt-1 block">{t.manualVillage}</span>
            </label>

            {error && (
              <p className="flex items-start gap-2 text-sm text-red-600 bg-red-50 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-lg font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              {loading ? '…' : t.continue}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex items-center rounded-full border-2 border-green-600 overflow-hidden text-sm font-bold" role="group">
      <button
        onClick={() => setLang('en')}
        className={`flex items-center gap-1 px-3 py-1.5 transition-colors ${
          lang === 'en' ? 'bg-green-600 text-white' : 'bg-white text-green-700'
        }`}
      >
        <Globe className="w-3.5 h-3.5" /> English
      </button>
      <button
        onClick={() => setLang('te')}
        className={`px-3 py-1.5 transition-colors ${lang === 'te' ? 'bg-green-600 text-white' : 'bg-white text-green-700'}`}
      >
        తెలుగు
      </button>
    </div>
  );
}
