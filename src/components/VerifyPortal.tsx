import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { BadgeCheck, Download, Search } from 'lucide-react';
import { formatDate, getCertificateStatus, getListingCrop } from '@/lib/farmdropData';
import type { FarmListing, Language } from '@/lib/farmdropData';

interface Props {
  listings: FarmListing[];
  language: Language;
}

type ProofRecord = {
  label: string;
  capturedAt: string;
  latitude?: number;
  longitude?: number;
  photo: string;
};

function getCertificateId(listing: FarmListing) {
  return listing.certificateId?.trim() || `FD-${listing.id}`;
}

function getProofs(listing: FarmListing): ProofRecord[] {
  const initialProof = listing.photoProofData && listing.photoProofCapturedAt
    ? [{
      label: 'Initial field proof',
      capturedAt: listing.photoProofCapturedAt,
      latitude: listing.latitude,
      longitude: listing.longitude,
      photo: listing.photoProofData,
    }]
    : [];
  const stageProofs = (listing.stageUpdates ?? [])
    .filter((update) => !update.demo && update.photoData && update.capturedAt && update.kind !== 'damage')
    .map((update) => ({
      label: `${update.kind[0].toUpperCase()}${update.kind.slice(1)} proof`,
      capturedAt: update.capturedAt,
      latitude: update.latitude,
      longitude: update.longitude,
      photo: update.photoData,
    }));
  return [...initialProof, ...stageProofs];
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-IN');
}

function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export default function VerifyPortal({ listings, language }: Props) {
  const isTe = language === 'te';
  const [certificateId, setCertificateId] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const records = useMemo(
    () => listings.filter((listing) => !listing.suspended
      && (listing.state === 'Andhra Pradesh' || listing.state === 'Telangana')),
    [listings],
  );
  const sampleListings = useMemo(
    () => [...records]
      .sort((left, right) => Number(getCertificateStatus(right) === 'verified') - Number(getCertificateStatus(left) === 'verified'))
      .slice(0, 3),
    [records],
  );
  const matchingRecord = submittedId
    ? records.find((listing) => getCertificateId(listing).toLocaleLowerCase() === submittedId.toLocaleLowerCase())
    : undefined;
  const availableDistricts = [...new Set(records
    .filter((listing) => stateFilter === 'all' || listing.state === stateFilter)
    .map((listing) => listing.district))].sort((a, b) => a.localeCompare(b));
  const filteredRecords = records.filter((listing) => {
    const crop = getListingCrop(listing);
    const searchText = `${getCertificateId(listing)} ${listing.farmer} ${crop.name} ${crop.nameTe} ${listing.village} ${listing.mandal} ${listing.district} ${listing.state} ${listing.pincode ?? ''} ${listing.address ?? ''}`.toLocaleLowerCase();
    const status = getCertificateStatus(listing);
    return (stateFilter === 'all' || listing.state === stateFilter)
      && (districtFilter === 'all' || listing.district === districtFilter)
      && (stageFilter === 'all' || listing.stage === stageFilter)
      && (statusFilter === 'all' || status === statusFilter)
      && (!query.trim() || searchText.includes(query.trim().toLocaleLowerCase()));
  });

  function submitLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedId(certificateId.trim());
  }

  function selectSample(listing: FarmListing) {
    const id = getCertificateId(listing);
    setCertificateId(id);
    setSubmittedId(id);
  }

  function exportCsv() {
    const headings = [
      'Certificate ID', 'Farmer', 'Crop', 'State', 'District', 'Mandal', 'Village', 'Pincode', 'Farm Address',
      'Stage', 'Acres', 'Sowing Date', 'Expected Harvest', 'Proof Status',
    ];
    const rows = filteredRecords.map((listing) => {
      const crop = getListingCrop(listing);
      return [
        getCertificateId(listing), listing.farmer, crop.name, listing.state, listing.district,
        listing.mandal, listing.village, listing.pincode ?? '', listing.address ?? '', listing.stage, listing.acreage, listing.sowingDate,
        listing.expectedHarvestDate, getCertificateStatus(listing),
      ];
    });
    const csv = `\uFEFF${[headings, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'farmdrop-cultivation-summary.csv';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <section className="flex flex-col gap-4 rounded-3xl bg-[#174b2b] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-green-100">
            <BadgeCheck className="h-4 w-4" />
            {isTe ? 'ఫార్మ్‌డ్రాప్ రికార్డు పరిశీలన' : 'FARMDROP RECORD CHECK'}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {isTe ? 'సర్టిఫికెట్ ధృవీకరణ & సాగు ఆధారాల పరిశీలన' : 'Certificate Verifier & Cultivation Proof Audit'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-green-100">
            {isTe
              ? 'ధృవీకరణ ID ద్వారా బహుళ-దశల సాగు ఆధారాలు మరియు AP, తెలంగాణ సాగు నమోదులను చూడండి.'
              : 'Check multi-stage cultivation evidence by certificate ID and review farmer records across Andhra Pradesh and Telangana.'}
          </p>
        </div>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-2xl border border-[#e6e9df] bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-extrabold text-stone-900">{isTe ? 'పబ్లిక్ సర్టిఫికెట్ వెరిఫైయర్' : 'Public Certificate Verifier'}</h2>
          <p className="mt-1 text-sm text-stone-500">
            {isTe ? 'సాగు నమోదులో ఉన్న Certificate ID నమోదు చేయండి.' : 'Enter a Certificate ID from a cultivation record.'}
          </p>
          <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={submitLookup}>
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Certificate ID</span>
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-stone-400" />
              <input
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-green-600"
                onChange={(event) => setCertificateId(event.target.value)}
                placeholder="e.g. FD-..."
                value={certificateId}
              />
            </label>
            <button className="rounded-xl bg-green-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-900" type="submit">
              {isTe ? 'వెతకండి' : 'Verify ID'}
            </button>
          </form>

          <div className="mt-5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-stone-500">{isTe ? 'నమూనా IDలు · పరీక్షించడానికి నొక్కండి' : 'Sample IDs · tap to test'}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {sampleListings.map((listing) => (
                <button
                  className="max-w-full rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-left text-xs font-bold text-green-900 transition hover:border-green-500"
                  key={listing.id}
                  onClick={() => selectSample(listing)}
                  type="button"
                >
                  <span className="block break-all">{getCertificateId(listing)}</span>
                  <span className="mt-0.5 block font-medium text-green-800">
                    {getCertificateStatus(listing) === 'verified' ? (isTe ? 'ధృవీకరించబడింది' : 'Verified') : (isTe ? 'ప్రాథమిక నమోదు' : 'Provisional record')}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-950">
            {isTe
              ? 'ఇది FarmDrop రికార్డు ఆధారాల పరిశీలన మాత్రమే; ప్రభుత్వ పోర్టల్ లేదా ప్రభుత్వ ధృవీకరణ కాదు. ఈ డెమోలో రికార్డులు ఈ బ్రౌజర్‌లో నిల్వ ఉంటాయి.'
              : 'This checks FarmDrop record evidence only; it is not a government portal or government-issued verification. This demo reads records stored in this browser.'}
          </p>
        </div>

        <div aria-live="polite">
          {submittedId && !matchingRecord && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-950" role="status">
              {isTe ? 'ఈ IDకు సరిపడే రికార్డు కనబడలేదు.' : 'No FarmDrop record matched that Certificate ID.'}
            </div>
          )}
          {matchingRecord && (
            <CertificateRecord listing={matchingRecord} language={language} />
          )}
          {!submittedId && (
            <div className="grid min-h-48 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
              {isTe ? 'రికార్డు చూడటానికి ID నమోదు చేయండి లేదా నమూనా IDను నొక్కండి.' : 'Enter an ID or tap a sample ID to inspect a record.'}
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-[#e6e9df] bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-stone-900">{isTe ? 'సాగు సారాంశం & CSV ఎగుమతి' : 'Cultivation Summary & CSV Export'}</h2>
            <p className="mt-1 text-sm text-stone-500">
              {isTe
                ? 'ప్రస్తుతం డేటా నమూనాలో కౌలు రైతు మరియు భూస్వామి రైతు రికార్డులను వేరుగా గుర్తించే ఫీల్డ్ లేదు.'
                : 'The current record model does not separately identify tenant (Kaulu Rythu) versus owner-farmer records.'}
            </p>
          </div>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-green-800 px-4 py-2.5 text-sm font-bold text-green-900 transition hover:bg-green-50"
            onClick={exportCsv}
            type="button"
          >
            <Download className="h-4 w-4" />
            {isTe ? 'CSV ఎగుమతి' : 'Export CSV'}
          </button>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-stone-600">
            {isTe ? 'వెతకండి' : 'Search records'}
            <input
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-normal text-stone-800 outline-none focus:border-green-600"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={isTe ? 'పేరు, పంట, గ్రామం, ID' : 'Farmer, crop, village, ID'}
              value={query}
            />
          </label>
          <label className="text-xs font-semibold text-stone-600">
            {isTe ? 'రాష్ట్రం' : 'State'}
            <select
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-normal text-stone-800"
              onChange={(event) => { setStateFilter(event.target.value); setDistrictFilter('all'); }}
              value={stateFilter}
            >
              <option value="all">{isTe ? 'అన్ని రాష్ట్రాలు' : 'All states'}</option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Telangana">Telangana</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-stone-600">
            {isTe ? 'జిల్లా' : 'District'}
            <select
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-normal text-stone-800"
              onChange={(event) => setDistrictFilter(event.target.value)}
              value={districtFilter}
            >
              <option value="all">{isTe ? 'అన్ని జిల్లాలు' : 'All districts'}</option>
              {availableDistricts.map((district) => <option key={district} value={district}>{district}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-stone-600">
            {isTe ? 'ఆధార స్థితి' : 'Proof status'}
            <select
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-normal text-stone-800"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              <option value="all">{isTe ? 'అన్ని స్థితులు' : 'All statuses'}</option>
              <option value="verified">{isTe ? 'ధృవీకరించబడింది' : 'Verified'}</option>
              <option value="provisional">{isTe ? 'ప్రాథమిక' : 'Provisional'}</option>
            </select>
          </label>
        </div>
        <label className="mt-2 block max-w-xs text-xs font-semibold text-stone-600">
          {isTe ? 'సాగు దశ' : 'Cultivation stage'}
          <select
            className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-normal text-stone-800"
            onChange={(event) => setStageFilter(event.target.value)}
            value={stageFilter}
          >
            <option value="all">{isTe ? 'అన్ని దశలు' : 'All stages'}</option>
            <option value="sowing">{isTe ? 'విత్తనం' : 'Sowing'}</option>
            <option value="growing">{isTe ? 'సాగులో ఉంది' : 'Growing'}</option>
            <option value="ready">{isTe ? 'కోతకు సిద్ధం' : 'Ready to harvest'}</option>
          </select>
        </label>

        <div className="mt-4 overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full min-w-[850px] border-collapse text-left text-xs">
            <thead className="bg-stone-50 text-[10px] uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-3 py-3">{isTe ? 'Certificate ID' : 'Certificate ID'}</th>
                <th className="px-3 py-3">{isTe ? 'రైతు' : 'Farmer'}</th>
                <th className="px-3 py-3">{isTe ? 'పంట' : 'Crop'}</th>
                <th className="px-3 py-3">{isTe ? 'స్థానం' : 'Location'}</th>
                <th className="px-3 py-3">{isTe ? 'దశ' : 'Stage'}</th>
                <th className="px-3 py-3">{isTe ? 'ఆధారం' : 'Proof'}</th>
                <th className="px-3 py-3">{isTe ? 'కోత తేదీ' : 'Harvest date'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredRecords.map((listing) => {
                const crop = getListingCrop(listing);
                const status = getCertificateStatus(listing);
                return (
                  <tr className="bg-white" key={listing.id}>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold text-green-900">{getCertificateId(listing)}</td>
                    <td className="px-3 py-3 font-semibold text-stone-800">{listing.farmer}</td>
                    <td className="px-3 py-3 text-stone-700">{isTe ? crop.nameTe : crop.name}</td>
                    <td className="px-3 py-3 text-stone-600">{listing.village}, {listing.mandal}, {listing.district}</td>
                    <td className="px-3 py-3 text-stone-600">{isTe ? ({ sowing: 'విత్తనం', growing: 'సాగులో ఉంది', ready: 'కోతకు సిద్ధం' }[listing.stage]) : listing.stage}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${status === 'verified' ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}`}>
                        {status === 'verified' ? (isTe ? 'ధృవీకరించబడింది' : 'Verified') : (isTe ? 'ప్రాథమిక' : 'Provisional')}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-stone-600">{formatDate(listing.expectedHarvestDate)}</td>
                  </tr>
                );
              })}
              {filteredRecords.length === 0 && (
                <tr><td className="px-3 py-8 text-center text-sm text-stone-500" colSpan={7}>{isTe ? 'ఈ ఫిల్టర్‌లకు సరిపడే రికార్డులు లేవు.' : 'No records match these filters.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-stone-500">{filteredRecords.length} {isTe ? 'రికార్డులు' : 'records'}</p>
      </section>
    </main>
  );
}

function CertificateRecord({ listing, language }: { listing: FarmListing; language: Language }) {
  const isTe = language === 'te';
  const status = getCertificateStatus(listing);
  const proofs = status === 'verified' ? getProofs(listing) : [];
  const crop = getListingCrop(listing);

  return (
    <section className="overflow-hidden rounded-2xl border border-green-200 bg-white shadow-sm">
      <div className={`border-b p-4 sm:p-5 ${status === 'verified' ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${status === 'verified' ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-950'}`}>
            <BadgeCheck className="h-4 w-4" />
            {status === 'verified'
              ? (isTe ? 'బహుళ-దశల ఆధారాలతో ధృవీకరించబడింది' : 'Multi-stage evidence verified')
              : (isTe ? 'ప్రాథమిక సాగు నమోదు' : 'Provisional cultivation record')}
          </span>
          <span className="text-xs font-semibold text-stone-600">{getCertificateId(listing)}</span>
        </div>
        <h2 className="mt-3 text-xl font-extrabold text-stone-900">{listing.farmer}</h2>
        <p className="mt-1 text-sm text-stone-600">{listing.village}, {listing.mandal} Mandal · {listing.district}, {listing.state}</p>
        {(listing.address || listing.pincode) && <p className="mt-1 text-xs text-stone-600">{[listing.address, listing.pincode && `PIN ${listing.pincode}`].filter(Boolean).join(' · ')}</p>}
      </div>

      <div className="grid gap-3 p-4 text-sm sm:grid-cols-2 sm:p-5">
        <p><span className="font-semibold text-stone-500">{isTe ? 'పంట' : 'Crop'}:</span> <span className="font-bold text-stone-900">{isTe ? crop.nameTe : crop.name}</span></p>
        <p><span className="font-semibold text-stone-500">{isTe ? 'సాగు దశ' : 'Stage'}:</span> <span className="font-bold capitalize text-stone-900">{listing.stage}</span></p>
        <p><span className="font-semibold text-stone-500">{isTe ? 'విస్తీర్ణం' : 'Area'}:</span> <span className="font-bold text-stone-900">{listing.acreage} acres</span></p>
        <p><span className="font-semibold text-stone-500">{isTe ? 'అంచనా కోత' : 'Expected harvest'}:</span> <span className="font-bold text-stone-900">{formatDate(listing.expectedHarvestDate)}</span></p>
        {listing.pincode && <p><span className="font-semibold text-stone-500">{isTe ? 'పిన్‌కోడ్' : 'Pincode'}:</span> <span className="font-bold text-stone-900">{listing.pincode}</span></p>}
        {listing.address && <p className="sm:col-span-2"><span className="font-semibold text-stone-500">{isTe ? 'వ్యవసాయ చిరునామా' : 'Farm address'}:</span> <span className="font-bold text-stone-900">{listing.address}</span></p>}
      </div>

      {status === 'verified' ? (
        <div className="border-t border-stone-100 p-4 sm:p-5">
          <h3 className="font-extrabold text-stone-900">{isTe ? 'లాక్ చేసిన ఫీల్డ్ ఆధారాలు' : 'Locked field evidence'}</h3>
          <p className="mt-1 text-xs leading-5 text-stone-500">
            {isTe ? 'ఈ చిత్రాలు మరియు క్యాప్చర్ వివరాలు రైతు సమర్పించిన రికార్డు నుండి చదవడానికి మాత్రమే చూపబడతాయి.' : 'These read-only images and capture details come from the farmer-submitted record.'}
          </p>
          <div className="mt-3 space-y-4">
            {proofs.map((proof, index) => (
              <article className="rounded-xl border border-stone-200 bg-stone-50 p-3" key={`${proof.capturedAt}-${index}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-stone-800">{proof.label}</h4>
                  <time className="text-xs text-stone-600" dateTime={proof.capturedAt}>{formatTimestamp(proof.capturedAt)}</time>
                </div>
                <p className="mt-1 text-xs font-medium text-stone-600">
                  {proof.latitude !== undefined && proof.longitude !== undefined
                    ? `GPS ${proof.latitude.toFixed(5)}, ${proof.longitude.toFixed(5)}`
                    : (isTe ? 'GPS నమోదు చేయలేదు' : 'GPS not recorded')}
                </p>
                <img alt={`${proof.label} · ${listing.village}`} className="mt-3 max-h-72 w-full rounded-lg bg-stone-100 object-contain" loading="lazy" src={proof.photo} />
              </article>
            ))}
          </div>
        </div>
      ) : (
        <p className="border-t border-amber-100 bg-amber-50/60 p-4 text-sm leading-6 text-amber-950 sm:p-5">
          {isTe
            ? 'ప్రస్తుత నమోదు అవసరమైన బహుళ-దశల నిజమైన ఫీల్డ్ ఆధారాలను కలిగి లేదు; అందువల్ల దీన్ని ధృవీకరించినదిగా చూపడం లేదు.'
            : 'This record does not yet contain the required multi-stage live field evidence, so it is not shown as verified.'}
        </p>
      )}
    </section>
  );
}
