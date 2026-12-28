import { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { BackButton } from '@/components/VillageDiscovery';
import type { FarmListing, Language } from '@/lib/farmdropData';

export interface TraderReportRecord {
  id: string;
  listingId: string;
  ownerPhone: string;
  village: string;
  farmer: string;
  reason: string;
  details: string;
  createdAt: string;
}

export default function TraderReport({ listing, language, onBack, onSubmit }: {
  listing: FarmListing;
  language: Language;
  onBack: () => void;
  onSubmit: (report: TraderReportRecord) => { count: number; suspended: boolean; authRequired?: boolean };
}) {
  const [reason, setReason] = useState('Someone is claiming to represent this farmer');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [suspensionMessage, setSuspensionMessage] = useState('');
  const isTe = language === 'te';
  return (
    <main className="mx-auto max-w-2xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
      <BackButton onBack={onBack} language={language} />
      <section className="mt-4 rounded-3xl border border-red-100 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-700"><AlertTriangle className="h-6 w-6" /></div>
        <h1 className="text-2xl font-extrabold text-stone-900">{isTe ? 'మధ్యవర్తిని నివేదించండి' : 'Report Trader / Middleman'}</h1>
        <p className="mt-2 text-sm leading-6 text-stone-500">Report a suspicious listing or someone attempting to buy/sell on the farmer's behalf. This report is saved locally in this demo.</p>
        <div className="mt-4 rounded-xl bg-stone-50 p-3 text-xs text-stone-600">{listing.farmer} · {listing.village}, {listing.mandal} · {listing.crop}</div>
        {submitted ? (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-900"><Check className="h-5 w-5" />{suspensionMessage || 'Report recorded. Thank you for protecting direct farm trade.'}</div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={(event) => {
            event.preventDefault();
            const result = onSubmit({ id: `report-${Date.now()}`, listingId: listing.id, ownerPhone: listing.ownerPhone, village: listing.village, farmer: listing.farmer, reason, details: details.trim(), createdAt: new Date().toISOString() });
            if (result.authRequired) {
              setSuspensionMessage('Verify your mobile number to submit this anti-middleman report.');
              return;
            }
            setSuspensionMessage(result.suspended
              ? 'Report recorded. This farmer’s listings are suspended for anti-middleman review.'
              : `Report recorded (${result.count}/3). Thank you for protecting direct farm trade.`);
            setSubmitted(true);
          }}>
            <label className="block text-xs font-bold text-stone-600">Reason<select className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-medium outline-none focus:border-green-600" onChange={(event) => setReason(event.target.value)} value={reason}><option>Someone is claiming to represent this farmer</option><option>Price or crop information appears misleading</option><option>Buyer or seller is requesting an off-platform commission</option><option>Other middleman activity</option></select></label>
            <label className="block text-xs font-bold text-stone-600">Details (optional)<textarea className="mt-1.5 min-h-24 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-medium outline-none focus:border-green-600" onChange={(event) => setDetails(event.target.value)} placeholder="Share what happened…" value={details} /></label>
            <button className="w-full rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800" type="submit">{isTe ? 'నివేదిక పంపండి' : 'Submit report'}</button>
            {suspensionMessage && <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900" role="status">{suspensionMessage}</p>}
          </form>
        )}
      </section>
    </main>
  );
}
