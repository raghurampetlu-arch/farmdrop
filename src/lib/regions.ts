import {
  ANDHRA_PRADESH_DISTRICTS as ANDHRA_DISTRICTS,
  DISTRICTS_BY_STATE as STATE_DISTRICTS,
  STATES,
  TELANGANA_DISTRICTS as TE_LANGANA_DISTRICTS,
} from './apTsLocations';

export { ANDHRA_DISTRICTS, STATE_DISTRICTS, STATES, TE_LANGANA_DISTRICTS };

export const DISTRICT_LABELS: Record<string, string> = {
  // Telangana
  'Adilabad': 'ఆదిలాబాద్', 'Bhadradri Kothagudem': 'భద్రాద్రి కొత్తగూడెం', 'Hanumakonda': 'హనుమకొండ',
  'Hyderabad': 'హైదరాబాద్', 'Jagtial': 'జగ్తియల్', 'Jangaon': 'జనగాం',
  'Jayashankar Bhupalpally': 'జయశంకర్ భూపాలపల్లి', 'Jogulamba Gadwal': 'జోగులాంబ గద్వాల్',
  'Kamareddy': 'కామారెడ్డి', 'Karimnagar': 'కరీంనగర్', 'Khammam': 'ఖమ్మం',
  'Kumuram Bheem Asifabad': 'కుమ్రం భీమ్ ఆసిఫాబాద్', 'Mahabubabad': 'మహబూబాబాద్',
  'Mahabubnagar': 'మహబూబ్‌నగర్', 'Mancherial': 'మంచిర్యాల', 'Medak': 'మెదక్',
  'Medchal-Malkajgiri': 'మేడ్చల్-మల్కాజ్‌గిరి', 'Mulugu': 'ములుగు', 'Nagarkurnool': 'నాగర్‌కర్నూల్',
  'Nalgonda': 'నల్గొండ', 'Narayanpet': 'నారాయణపేట', 'Nirmal': 'నిర్మల్', 'Nizamabad': 'నిజామాబాద్',
  'Peddapalli': 'పెద్దపల్లి', 'Rajanna Sircilla': 'రాజన్న సిరిసిల్ల', 'Rangareddy': 'రంగారెడ్డి',
  'Sangareddy': 'సంగారెడ్డి', 'Siddipet': 'సిద్దిపేట', 'Suryapet': 'సూర్యాపేట',
  'Vikarabad': 'వికారాబాద్', 'Wanaparthy': 'వనపర్తి', 'Warangal': 'వరంగల్',
  'Yadadri Bhuvanagiri': 'యాదాద్రి భువనగిరి',
  // Andhra Pradesh
  'Alluri Sitharama Raju': 'అల్లూరి సీతారామ రాజు', 'Anakapalli': 'అనకాపల్లి',
  'Ananthapuramu': 'అనంతపురం', 'Annamayya': 'అన్నమయ్య', 'Bapatla': 'బాపట్ల',
  'Chittoor': 'చిత్తూరు', 'Dr. B.R. Ambedkar Konaseema': 'డా. బి.ఆర్. అంబేద్కర్ కోనసీమ',
  'East Godavari': 'తూర్పు గోదావరి', 'Eluru': 'ఏలూరు', 'Guntur': 'గుంటూరు',
  'Kakinada': 'కాకినాడ', 'Krishna': 'కృష్ణా', 'Kurnool': 'కర్నూలు', 'Nandyal': 'నంద్యాల',
  'NTR': 'ఎన్టీఆర్', 'Palnadu': 'పల్నాడు', 'Parvathipuram Manyam': 'పార్వతీపురం మన్యం',
  'Prakasam': 'ప్రకాశం', 'Sri Potti Sriramulu Nellore': 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు',
  'Sri Sathya Sai': 'శ్రీ సత్యసాయి', 'Srikakulam': 'శ్రీకాకుళం', 'Tirupati': 'తిరుపతి',
  'Visakhapatnam': 'విశాఖపట్నం', 'Vizianagaram': 'విజయనగరం', 'West Godavari': 'పశ్చిమ గోదావరి',
  'YSR Kadapa': 'వైఎస్ఆర్ కడప',
};

export const STATE_LABELS: Record<string, string> = {
  'Andhra Pradesh': 'ఆంధ్రప్రదేశ్',
  'Telangana': 'తెలంగాణ',
};

export interface PostalLookupResult {
  postOffice: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  pincode: string;
}

// India Post API via postalpincode.in. Both endpoints return
// { Status, PostOffice: Array | null }. Matched state names are normalized
// to our two-state labels; everything else is filtered out.
function normalizeState(raw: string): string | null {
  const s = raw.toLowerCase();
  if (s.includes('telangana')) return 'Telangana';
  if (s.includes('andhra')) return 'Andhra Pradesh';
  return null;
}

export async function lookupByPincode(pincode: string): Promise<PostalLookupResult[]> {
  const res = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`);
  if (!res.ok) throw new Error('lookup failed');
  const body = (await res.json()) as Array<{ Status: string; PostOffice: Array<Record<string, string>> | null }>;
  const offices = body?.[0]?.PostOffice;
  if (!Array.isArray(offices)) return [];
  return mapOffices(offices, pincode);
}

export async function lookupByName(query: string): Promise<PostalLookupResult[]> {
  const res = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('lookup failed');
  const body = (await res.json()) as Array<{ Status: string; PostOffice: Array<Record<string, string>> | null }>;
  const offices = body?.[0]?.PostOffice;
  if (!Array.isArray(offices)) return [];
  return mapOffices(offices, offices[0]?.Pincode ?? '');
}

function mapOffices(offices: Array<Record<string, string>>, pincode: string): PostalLookupResult[] {
  return offices
    .map((o) => ({
      postOffice: o.Name ?? '',
      village: o.Name ?? '',
      mandal: o.Block ?? o.District ?? '',
      district: o.District ?? '',
      state: normalizeState(o.State ?? '') ?? '',
      pincode: o.Pincode ?? pincode,
    }))
    .filter((r) => r.state !== '' && r.district !== '');
}
