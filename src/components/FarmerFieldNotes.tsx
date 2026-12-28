import { useState } from 'react';
import { BadgeCheck, MapPin, Send, Sprout } from 'lucide-react';
import { getCertificateStatus } from '@/lib/farmdropData';
import type { FarmListing, FarmerProfile, Language } from '@/lib/farmdropData';
import type { FarmerFieldNote, FarmerFieldNoteDraft } from '@/lib/fieldNotes';
import { isVerifiedDistrictFarmer } from '@/lib/fieldNotes';

interface Props {
  fieldNotes: FarmerFieldNote[];
  listings: FarmListing[];
  profile: FarmerProfile | null;
  stateFilter: string;
  districtFilter: string;
  language: Language;
  onAddNote: (draft: FarmerFieldNoteDraft) => boolean;
}

export default function FarmerFieldNotes({
  fieldNotes, listings, profile, stateFilter, districtFilter, language, onAddNote,
}: Props) {
  const [cropName, setCropName] = useState('');
  const [noteText, setNoteText] = useState('');
  const [error, setError] = useState('');
  const words = language === 'te';
  const canPost = isVerifiedDistrictFarmer(profile, listings);
  const verifiedDistrictFarmers = new Set(listings
    .filter((listing) => !listing.suspended && getCertificateStatus(listing) === 'verified')
    .map((listing) => `${listing.ownerPhone}|${listing.state}|${listing.district}`));
  const visibleNotes = fieldNotes
    .filter((note) => verifiedDistrictFarmers.has(`${note.ownerPhone}|${note.state}|${note.district}`)
      && (stateFilter === 'All states' || note.state === stateFilter)
      && (districtFilter === 'All districts' || note.district === districtFilter))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 6);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = { cropName: cropName.trim(), note: noteText.trim() };
    if (draft.cropName.length < 2 || draft.cropName.length > 60 || draft.note.length < 12 || draft.note.length > 240) {
      setError(words ? 'పంట పేరు (2–60 అక్షరాలు), సూచన (12–240 అక్షరాలు) నమోదు చేయండి.' : 'Enter a crop (2–60 characters) and a practical note (12–240 characters).');
      return;
    }
    if (!onAddNote(draft)) {
      setError(words ? 'ధృవీకరించిన రైతు వివరాలు అవసరం.' : 'A verified farmer profile is required to post a field note.');
      return;
    }
    setCropName('');
    setNoteText('');
    setError('');
  }

  return (
    <section aria-labelledby="field-notes-title" className="rounded-2xl border border-lime-200 bg-lime-50/60 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime-100 text-green-800"><Sprout className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-extrabold text-stone-900" id="field-notes-title">{words ? '🌱 రైతుల సాగు సూచనలు' : '🌱 Farmer Field Notes'}</h2>
          <p className="mt-1 text-xs leading-5 text-stone-600">{words ? 'విత్తనాలు, తెగుళ్లు, సాగు పద్ధతులపై జిల్లా రైతుల ఆచరణాత్మక సూచనలు.' : 'Practical local crop, seed, and pest-management tips shared by district farmers.'}</p>
        </div>
      </div>

      {canPost ? (
        <form className="mt-4 grid gap-2 sm:grid-cols-[minmax(9rem,0.35fr)_1fr_auto]" onSubmit={submit}>
          <label className="sr-only" htmlFor="field-note-crop">Crop or seed</label>
          <input className="rounded-xl border border-lime-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600" id="field-note-crop" maxLength={60} onChange={(event) => setCropName(event.target.value)} placeholder={words ? 'పంట / విత్తనం' : 'Crop / seed'} required value={cropName} />
          <label className="sr-only" htmlFor="field-note-text">Field note</label>
          <textarea className="min-h-11 rounded-xl border border-lime-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600" id="field-note-text" maxLength={240} onChange={(event) => setNoteText(event.target.value)} placeholder={words ? 'ఈ సీజన్‌లో ఉపయోగపడిన చిన్న సూచన…' : 'A short tip that helped this season…'} required value={noteText} />
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-900" type="submit"><Send className="h-4 w-4" />{words ? 'పంచుకోండి' : 'Share tip'}</button>
        </form>
      ) : (
        <p className="mt-4 rounded-xl border border-lime-200 bg-white/80 p-3 text-xs leading-5 text-stone-600">
          {profile
            ? (words ? 'సాగు సూచనలు పంచుకోవడానికి ఈ జిల్లాలో బహుళ-దశల ధృవీకరించిన పంట నమోదు అవసరం.' : 'Posting is limited to farmer profiles with a multi-stage verified crop record in this district.')
            : (words ? 'బహుళ-దశల ధృవీకరించిన రైతు ఖాతాతో లాగిన్ చేసి సూచనలు పంచుకోండి.' : 'Log in with a multi-stage verified farmer profile to share a tip.')}
        </p>
      )}
      <p className="mt-2 text-[10px] text-stone-500">{words ? 'డెమో: సూచనలు ఈ పరికరంలో మాత్రమే సేవ్ అవుతాయి.' : 'Demo: field notes are saved on this device only.'}</p>

      <div className="mt-4 space-y-2">
        {visibleNotes.length === 0 ? (
          <p className="rounded-xl bg-white/70 p-3 text-xs text-stone-500">{words ? 'ఈ ప్రాంతానికి ఇంకా సూచనలు లేవు.' : 'No field notes for this area yet.'}</p>
        ) : visibleNotes.map((item) => (
          <article className="rounded-xl border border-lime-100 bg-white p-3" key={item.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-green-950">{item.cropName}</strong>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-800"><BadgeCheck className="h-3.5 w-3.5" />Multi-stage verified farmer</span>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-stone-700">{item.note}</p>
            <p className="mt-2 flex items-center gap-1 text-[10px] text-stone-500"><MapPin className="h-3 w-3" />{item.farmer} · {item.village}, {item.district} · {new Date(item.createdAt).toLocaleDateString('en-IN')}</p>
          </article>
        ))}
      </div>
      {error && <p className="mt-3 text-xs font-semibold text-red-700" role="alert">{error}</p>}
    </section>
  );
}
