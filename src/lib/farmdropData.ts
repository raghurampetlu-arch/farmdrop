import { DISTRICTS_BY_STATE, STATES } from '@/lib/apTsLocations';

export type Language = 'en' | 'te';
export type CropCategory = 'vegetables' | 'fruits' | 'aqua' | 'grains';
export type PriceUnit = 'kg' | 'quintal' | 'tonne';
export type CropStage = 'sowing' | 'growing' | 'ready';
export type HarvestFreshness = '24h' | '2-3-days' | '7-plus-days';
export type FarmStageUpdateKind = 'growth' | 'harvest' | 'damage';
export type CertificateStatus = 'provisional' | 'verified' | 'demo-preview';
export type BuyerType = 'household' | 'retailer';
export type CropKey =
  | 'tomato' | 'onion' | 'potato' | 'chili' | 'brinjal' | 'capsicum'
  | 'bottle-gourd' | 'ridge-gourd' | 'bitter-gourd' | 'cucumber' | 'pumpkin' | 'ivy-gourd'
  | 'okra' | 'drumstick' | 'cluster-beans' | 'broad-beans' | 'french-beans'
  | 'cauliflower' | 'cabbage' | 'carrot' | 'beetroot' | 'radish'
  | 'ginger' | 'garlic' | 'palak' | 'gongura' | 'coriander'
  | 'banganapalli-mango' | 'totapuri-mango' | 'chakrakeli-banana' | 'yelakki-banana'
  | 'papaya' | 'guava' | 'custard-apple' | 'watermelon' | 'pomegranate' | 'mosambi'
  | 'vannamei-30c' | 'vannamei-40c' | 'vannamei-60c' | 'rohu' | 'catla' | 'murrel'
  | 'rice-paddy' | 'wheat' | 'sugarcane' | 'maize' | 'jowar' | 'red-gram'
  | 'green-gram' | 'black-gram' | 'groundnut' | 'cotton' | 'turmeric';

export interface CropInfo {
  key: CropKey;
  name: string;
  nameTe: string;
  category: CropCategory;
  photo: string;
  fallbackPhoto?: string;
  cycleDays: number;
  market: string;
  mandiPrice: number;
  directPrice: number;
  retailPrice: number;
  priceUnit: PriceUnit;
}

export interface DailyRate {
  crop: CropKey;
  mandiPrice: number;
  directPrice: number;
  retailPrice: number;
  market: string;
  priceUnit: PriceUnit;
}

export interface FarmerProfile {
  phone: string;
  name: string;
  state: string;
  district: string;
  mandal: string;
  village: string;
  pincode?: string;
  address?: string;
  farmAcres: number;
  sharePhone: boolean;
}

export interface FarmStageUpdate {
  id: string;
  kind: FarmStageUpdateKind;
  capturedAt: string;
  latitude: number;
  longitude: number;
  photoName: string;
  photoData: string;
  note?: string;
  demo?: boolean;
}

export interface FarmGateTerms {
  spotPayment: boolean;
  digitalScale: boolean;
  bringOwnCrates: boolean;
}

export interface FarmListing {
  id: string;
  ownerPhone: string;
  farmer: string;
  state: string;
  district: string;
  mandal: string;
  village: string;
  pincode?: string;
  address?: string;
  crop: CropKey | 'custom';
  surveyNumber?: string;
  season?: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  certificateId?: string;
  photoProofCapturedAt?: string;
  stageUpdates?: FarmStageUpdate[];
  stockConfirmedAt?: string;
  suspended?: boolean;
  customCropName?: string;
  customCropCategory?: CropCategory;
  customCropCycleDays?: number;
  customMandiPrice?: number;
  customRetailPrice?: number;
  stage: CropStage;
  freshnessWindow?: HarvestFreshness;
  farmGateTerms?: FarmGateTerms;
  acreage: number;
  sowingDate: string;
  expectedHarvestDate: string;
  quantity: number;
  minQty: number;
  price: number;
  landmark: string;
  pickupWindow: string;
  sharePhone: boolean;
  verified: boolean;
  photoProofName?: string;
  photoProofData?: string;
}

export const MAX_FARM_ACRES = 15;
export const STOCK_CONFIRMATION_HOURS = 72;

export { STATES };
export const DISTRICTS: Record<string, readonly string[]> = DISTRICTS_BY_STATE;

export const HARVEST_FRESHNESS_OPTIONS: Array<{ value: HarvestFreshness; label: string }> = [
  { value: '24h', label: '⚡ Pick Up Within 24 Hours' },
  { value: '2-3-days', label: '🌿 Fresh for 2–3 Days' },
  { value: '7-plus-days', label: '📦 Stores 7+ Days' },
];

const commonsPhoto = (file: string) => file.startsWith('https://')
  ? file
  : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=800`;

export function getDefaultHarvestFreshness(crop: CropKey | 'custom', customCategory?: CropCategory): HarvestFreshness {
  if (crop === 'custom') {
    if (customCategory === 'fruits' || customCategory === 'aqua') return '24h';
    return customCategory === 'grains' ? '7-plus-days' : '2-3-days';
  }
  const info = CROPS.find((item) => item.key === crop);
  if (info?.category === 'fruits' || info?.category === 'aqua' || crop === 'tomato' || crop === 'palak' || crop === 'gongura' || crop === 'coriander' || crop === 'sugarcane') return '24h';
  if (info?.category === 'grains' || crop === 'onion' || crop === 'potato') return '7-plus-days';
  return '2-3-days';
}

export function getListingFreshness(listing: FarmListing): HarvestFreshness {
  return listing.freshnessWindow ?? getDefaultHarvestFreshness(listing.crop, listing.customCropCategory);
}

export function isHarvestFreshness(value: unknown): value is HarvestFreshness {
  return HARVEST_FRESHNESS_OPTIONS.some((option) => option.value === value);
}

export function priceUnitFactor(unit: PriceUnit): number {
  return unit === 'quintal' ? 100 : unit === 'tonne' ? 1000 : 1;
}

export function getRecommendedDirectPrice(mandiPrice: number, retailPricePerKg: number, unit: PriceUnit = 'kg'): number | null {
  const retailPrice = retailPricePerKg * priceUnitFactor(unit);
  if (!Number.isFinite(mandiPrice) || !Number.isFinite(retailPrice) || mandiPrice <= 0 || retailPrice <= 0) return null;
  const lower = Math.max(mandiPrice * 1.15, retailPrice * 0.65);
  const upper = Math.min(mandiPrice * 1.2, retailPrice * 0.75);
  if (lower > upper) return null;
  return Math.min(upper, Math.max(lower, Math.round(((lower + upper) / 2) * 10) / 10));
}

export function getCropSeason(date: string | Date) {
  const parsed = date instanceof Date ? date : new Date(`${date}T00:00:00`);
  const year = parsed.getFullYear();
  const month = parsed.getMonth();
  if (month >= 5 && month <= 9) return `${year}-Kharif`;
  if (month >= 10) return `${year}-${year + 1}-Rabi`;
  if (month <= 1) return `${year - 1}-${year}-Rabi`;
  return `${year}-Zaid`;
}

export function hasLandOverlap(candidate: FarmListing, existing: FarmListing[]) {
  const season = candidate.season ?? getCropSeason(candidate.sowingDate);
  const surveyNumber = candidate.surveyNumber?.trim().replace(/[\s-]/g, '').toLocaleUpperCase();
  return existing.some((listing) => {
    if ((listing.season ?? getCropSeason(listing.sowingDate)) !== season) return false;
    const existingSurvey = listing.surveyNumber?.trim().replace(/[\s-]/g, '').toLocaleUpperCase();
    if (surveyNumber && existingSurvey && surveyNumber === existingSurvey) return true;
    if (
      candidate.latitude === undefined || candidate.longitude === undefined
      || listing.latitude === undefined || listing.longitude === undefined
    ) return false;
    const toRadians = (degrees: number) => degrees * Math.PI / 180;
    const latitudeDelta = toRadians(listing.latitude - candidate.latitude);
    const longitudeDelta = toRadians(listing.longitude - candidate.longitude);
    const latitude1 = toRadians(candidate.latitude);
    const latitude2 = toRadians(listing.latitude);
    const haversine = Math.sin(latitudeDelta / 2) ** 2
      + Math.cos(latitude1) * Math.cos(latitude2) * Math.sin(longitudeDelta / 2) ** 2;
    const distanceMeters = 6371000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    return distanceMeters <= 50;
  });
}

export function isStockConfirmationExpired(listing: FarmListing, now = Date.now()) {
  if (listing.stage !== 'ready' || listing.suspended) return false;
  const confirmedAt = listing.stockConfirmedAt ? Date.parse(listing.stockConfirmedAt) : Number.NaN;
  return !Number.isFinite(confirmedAt) || now - confirmedAt > STOCK_CONFIRMATION_HOURS * 60 * 60 * 1000;
}

export function getCertificateStatus(listing: FarmListing, includeDemo = false): CertificateStatus {
  const initialStage = listing.stage === 'sowing' ? 'sowing' : listing.stage === 'growing' ? 'growing' : 'harvest';
  const photos = [
    ...(listing.photoProofData && listing.photoProofCapturedAt ? [{ stage: initialStage, demo: false }] : []),
    ...(listing.stageUpdates ?? [])
      .filter((update) => update.photoData && update.capturedAt && update.kind !== 'damage')
      .map((update) => ({ stage: update.kind, demo: Boolean(update.demo) })),
  ];
  const isEligible = (proofs: typeof photos) => proofs.length >= 2 && new Set(proofs.map((proof) => proof.stage)).size >= 2;
  const actualProofs = photos.filter((proof) => !proof.demo);
  if (isEligible(actualProofs)) return 'verified';
  if (includeDemo && isEligible(photos) && photos.some((proof) => proof.demo)) return 'demo-preview';
  return 'provisional';
}

export function formatPrice(price: number) {
  return Number.isInteger(price) ? price.toLocaleString('en-IN') : price.toFixed(1);
}

function crop(
  key: CropKey,
  name: string,
  nameTe: string,
  category: CropCategory,
  file: string,
  cycleDays: number,
  market: string,
  mandiPrice: number,
  retailPrice: number,
  priceUnit: PriceUnit = 'kg',
  fallbackPhoto?: string,
): CropInfo {
  const directPrice = getRecommendedDirectPrice(mandiPrice, retailPrice, priceUnit);
  if (directPrice === null) throw new Error(`Invalid FarmDrop demo price range for ${key}`);
  return {
    key, name, nameTe, category, photo: commonsPhoto(file), ...(fallbackPhoto ? { fallbackPhoto } : {}),
    cycleDays, market, mandiPrice, directPrice, retailPrice, priceUnit,
  };
}

export const CROPS: CropInfo[] = [
  crop('tomato', 'Tomato', 'టమోటా', 'vegetables', 'https://images.unsplash.com/photo-1546470427-227c7369a9b9?auto=format&fit=crop&w=300&q=80', 75, 'Bowenpally', 28, 46, 'kg', 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=300&q=80'),
  crop('onion', 'Onion', 'ఉల్లిపాయ', 'vegetables', 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=300&q=80', 110, 'Gudimalkapur', 22, 40),
  crop('potato', 'Potato', 'బంగాళదుంప', 'vegetables', 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=300&q=80', 100, 'Vijayawada', 27, 45),
  crop('chili', 'Green Chili', 'పచ్చిమిర్చి', 'vegetables', 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=300&q=80', 85, 'Guntur', 50, 84),
  crop('brinjal', 'Brinjal', 'వంకాయ', 'vegetables', 'https://images.unsplash.com/photo-1613881553903-4543f5f2cac9?auto=format&fit=crop&w=300&q=80', 80, 'Vijayawada', 34, 56, 'kg', 'https://images.unsplash.com/photo-1528826007177-f38517ce9a8a?auto=format&fit=crop&w=300&q=80'),
  crop('capsicum', 'Capsicum', 'క్యాప్సికమ్', 'vegetables', 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=300&q=80', 75, 'Bowenpally', 40, 66),
  crop('bottle-gourd', 'Bottle Gourd', 'సొరకాయ', 'vegetables', 'https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?auto=format&fit=crop&w=300&q=80', 65, 'Gudimalkapur', 24, 40),
  crop('ridge-gourd', 'Ridge Gourd', 'బీరకాయ', 'vegetables', 'https://images.unsplash.com/photo-1622205313162-be1d5712a43f?auto=format&fit=crop&w=300&q=80', 60, 'Vijayawada', 32, 53),
  crop('bitter-gourd', 'Bitter Gourd', 'కాకరకాయ', 'vegetables', 'https://images.unsplash.com/photo-1590779033100-9f60a05a013d?auto=format&fit=crop&w=300&q=80', 60, 'Bowenpally', 36, 59),
  crop('cucumber', 'Cucumber', 'దోసకాయ', 'vegetables', 'https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=300&q=80', 55, 'Gudimalkapur', 20, 33),
  crop('pumpkin', 'Pumpkin', 'గుమ్మడికాయ', 'vegetables', 'https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=300&q=80', 100, 'Vijayawada', 18, 30),
  crop('ivy-gourd', 'Ivy Gourd / Tindora', 'దొండకాయ', 'vegetables', 'Ivy gourd.jpg', 60, 'Bowenpally', 35, 58),
  crop('okra', 'Okra / Bhindi', 'బెండకాయ', 'vegetables', 'https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?auto=format&fit=crop&w=300&q=80', 55, 'Bowenpally', 34, 56),
  crop('drumstick', 'Drumstick', 'మునగకాయ', 'vegetables', 'https://upload.wikimedia.org/wikipedia/commons/c/c2/Green_%28Moringa_oleifera%29.JPG', 180, 'Guntur', 45, 74),
  crop('cluster-beans', 'Cluster Beans', 'గోరుచిక్కుడు', 'vegetables', 'https://upload.wikimedia.org/wikipedia/commons/9/9b/Cluster_bean-guar-Cyamopsis_psoralioides-Cyamopsis_tetragonolobus-TAMIL_NADU73.jpg', 70, 'Vijayawada', 38, 63),
  crop('broad-beans', 'Broad Beans', 'చిక్కుడుకాయ', 'vegetables', 'Broad beans.jpg', 75, 'Gudimalkapur', 42, 69),
  crop('french-beans', 'French Beans', 'బీన్స్', 'vegetables', 'Green beans.jpg', 60, 'Bowenpally', 48, 79),
  crop('cauliflower', 'Cauliflower', 'కాలీఫ్లవర్', 'vegetables', 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=300&q=80', 80, 'Vijayawada', 32, 53),
  crop('cabbage', 'Cabbage', 'క్యాబేజీ', 'vegetables', 'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=300&q=80', 85, 'Gudimalkapur', 24, 40),
  crop('carrot', 'Carrot', 'క్యారెట్', 'vegetables', 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=300&q=80', 90, 'Bowenpally', 38, 63),
  crop('beetroot', 'Beetroot', 'బీట్‌రూట్', 'vegetables', 'https://images.unsplash.com/photo-1593105544559-ecb03bf76f82?auto=format&fit=crop&w=300&q=80', 75, 'Vijayawada', 30, 50),
  crop('radish', 'Radish', 'ముల్లంగి', 'vegetables', 'https://images.unsplash.com/photo-1490072978022-b167e41f8e6f?auto=format&fit=crop&w=300&q=80', 45, 'Gudimalkapur', 20, 33),
  crop('ginger', 'Ginger', 'అల్లం', 'vegetables', 'https://images.unsplash.com/photo-1630623093145-f606591c2546?auto=format&fit=crop&w=300&q=80', 240, 'Guntur', 90, 149),
  crop('garlic', 'Garlic', 'వెల్లుల్లి', 'vegetables', 'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?auto=format&fit=crop&w=300&q=80', 150, 'Vijayawada', 120, 198),
  crop('palak', 'Palak / Spinach', 'పాలకూర', 'vegetables', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=300&q=80', 35, 'Gudimalkapur', 24, 40),
  crop('gongura', 'Gongura', 'గోంగూర', 'vegetables', 'https://upload.wikimedia.org/wikipedia/commons/c/cc/Roselle%2C_Hibiscus_sabdariffa%2C_2014_01.JPG', 45, 'Guntur', 28, 46),
  crop('coriander', 'Coriander', 'కొత్తిమీర', 'vegetables', 'https://images.unsplash.com/photo-1588879460618-9249e7d947d1?auto=format&fit=crop&w=300&q=80', 40, 'Bowenpally', 26, 43),
  crop('banganapalli-mango', 'Banganapalli Mango', 'బంగినపల్లి మామిడి', 'fruits', 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=300&q=80', 120, 'Nuzvid', 65, 107),
  crop('totapuri-mango', 'Totapuri Mango', 'తోతాపురి మామిడి', 'fruits', 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=300&q=80', 120, 'Guntur', 42, 69),
  crop('chakrakeli-banana', 'Chakrakeli Banana', 'చక్రకేళి అరటి', 'fruits', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=300&q=80', 270, 'Vijayawada', 38, 63),
  crop('yelakki-banana', 'Yelakki Banana', 'ఏలకుల అరటి', 'fruits', 'https://upload.wikimedia.org/wikipedia/commons/d/de/Bananavarieties.jpg', 270, 'Ravulapalem', 55, 91),
  crop('papaya', 'Papaya', 'బొప్పాయి', 'fruits', 'Papaya.jpg', 240, 'Vijayawada', 28, 46),
  crop('guava', 'Guava', 'జామపండు', 'fruits', 'Guava.jpg', 180, 'Guntur', 35, 58),
  crop('custard-apple', 'Custard Apple', 'సీతాఫలం', 'fruits', 'Custard apple.jpg', 210, 'Vikarabad', 70, 116),
  crop('watermelon', 'Watermelon', 'పుచ్చకాయ', 'fruits', 'Watermelon.jpg', 90, 'Nuzvid', 18, 30),
  crop('pomegranate', 'Pomegranate', 'దానిమ్మ', 'fruits', 'Pomegranate.jpg', 180, 'Vijayawada', 95, 157),
  crop('mosambi', 'Sweet Lime / Mosambi', 'బత్తాయి', 'fruits', 'https://upload.wikimedia.org/wikipedia/commons/d/d6/Citrus_limetta.jpeg', 240, 'Nalgonda', 45, 74),
  crop('vannamei-30c', 'Vannamei Prawns · 30C', 'వనామీ రొయ్యలు 30C', 'aqua', 'https://upload.wikimedia.org/wikipedia/commons/0/02/Litopenaeus_vannamei55.JPG', 120, 'Bhimavaram', 460, 759),
  crop('vannamei-40c', 'Vannamei Prawns · 40C', 'వనామీ రొయ్యలు 40C', 'aqua', 'https://commons.wikimedia.org/wiki/Special:FilePath/Pacific%20white%20shrimp.jpg?width=800', 120, 'Bhimavaram', 410, 677),
  crop('vannamei-60c', 'Vannamei Prawns · 60C', 'వనామీ రొయ్యలు 60C', 'aqua', 'https://commons.wikimedia.org/wiki/Special:FilePath/Penaeus%20vannamei.jpg?width=800', 120, 'Bhimavaram', 340, 561),
  crop('rohu', 'Rohu / Seelavathi', 'శీలావతి చేప', 'aqua', 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Rohu_at_Giant_Hypermarket_Kota_Damansara_20230203_105829.jpg', 240, 'Bhimavaram', 165, 272),
  crop('catla', 'Catla / Boche', 'బొచ్చె చేప', 'aqua', 'Catla fish.jpg', 240, 'Bhimavaram', 180, 297),
  crop('murrel', 'Murrel / Korameenu', 'కొరమీను', 'aqua', 'https://upload.wikimedia.org/wikipedia/commons/0/05/Gabus_070909_0074_rwg.jpg', 240, 'Bhimavaram', 320, 528),
  crop('rice-paddy', 'Paddy', 'వరి', 'grains', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Paddy_field_in_Kerala.jpg/500px-Paddy_field_in_Kerala.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail', 150, 'Warangal', 2369, 40, 'quintal'),
  crop('wheat', 'Wheat', 'గోధుమలు', 'grains', 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=300&q=80', 120, 'Nizamabad', 2425, 42, 'quintal'),
  crop('sugarcane', 'Sugarcane', 'చెరకు', 'grains', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Sugarcane_field_of_Kachirapalayam.jpg/500px-Sugarcane_field_of_Kachirapalayam.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail', 300, 'Nizamabad', 3550, 6, 'tonne'),
  crop('maize', 'Maize / Corn', 'మొక్కజొన్న', 'grains', 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=300&q=80', 100, 'Nizamabad', 2400, 40, 'quintal'),
  crop('jowar', 'Jowar / Sorghum', 'జొన్నలు', 'grains', 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=300&q=80', 110, 'Adilabad', 3699, 67, 'quintal'),
  crop('red-gram', 'Red Gram / Toor Dal', 'కందులు', 'grains', 'https://images.unsplash.com/photo-1585996746349-9072d6272e34?auto=format&fit=crop&w=300&q=80', 180, 'Guntur', 8000, 145, 'quintal', 'https://images.unsplash.com/photo-1612869538502-b5baa439abd7?auto=format&fit=crop&w=300&q=80'),
  crop('green-gram', 'Green Gram / Moong', 'పెసలు', 'grains', 'https://images.unsplash.com/photo-1612257416648-ee7a6c533b4f?auto=format&fit=crop&w=300&q=80', 75, 'Nizamabad', 8768, 160, 'quintal'),
  crop('black-gram', 'Black Gram / Urad', 'మినుములు', 'grains', 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=300&q=80', 90, 'Guntur', 7800, 140, 'quintal'),
  crop('groundnut', 'Groundnut', 'వేరుశనగ', 'grains', 'https://images.unsplash.com/photo-1567892320421-1c657571ea4a?auto=format&fit=crop&w=300&q=80', 120, 'Anantapur', 7263, 130, 'quintal', 'https://images.unsplash.com/photo-1549978113-29eb25c8177f?auto=format&fit=crop&w=300&q=80'),
  crop('cotton', 'Cotton', 'పత్తి', 'grains', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Cotton_boll_nearly_ready_for_harvest.jpg/500px-Cotton_boll_nearly_ready_for_harvest.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail', 180, 'Warangal', 7710, 140, 'quintal'),
  crop('turmeric', 'Turmeric', 'పసుపు', 'grains', 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=300&q=80', 240, 'Nizamabad', 12000, 210, 'quintal'),
];

const SEED_FARMS: Array<{
  farmer: string; phone: string; state: string; district: string; mandal: string;
  village: string; crops: Array<{ crop: CropKey; stage: CropStage; quantity: number; acres: number; sharePhone: boolean }>;
}> = [
  { farmer: 'Ramesh Reddy', phone: '9876500001', state: 'Telangana', district: 'Rangareddy', mandal: 'Chevella', village: 'Chevella', crops: [{ crop: 'tomato', stage: 'ready', quantity: 420, acres: 2, sharePhone: true }, { crop: 'okra', stage: 'growing', quantity: 180, acres: 1, sharePhone: true }] },
  { farmer: 'Srinivas Goud', phone: '9876500002', state: 'Telangana', district: 'Vikarabad', mandal: 'Vikarabad', village: 'Vikarabad', crops: [{ crop: 'onion', stage: 'ready', quantity: 850, acres: 2, sharePhone: true }, { crop: 'chili', stage: 'growing', quantity: 240, acres: 1, sharePhone: true }] },
  { farmer: 'Lakshmi Naik', phone: '9876500003', state: 'Telangana', district: 'Nalgonda', mandal: 'Nalgonda', village: 'Nalgonda', crops: [{ crop: 'brinjal', stage: 'ready', quantity: 300, acres: 1, sharePhone: true }, { crop: 'palak', stage: 'growing', quantity: 140, acres: 0.5, sharePhone: true }] },
  { farmer: 'Mohammed Saleem', phone: '9876500004', state: 'Telangana', district: 'Khammam', mandal: 'Khammam Rural', village: 'Khammam', crops: [{ crop: 'tomato', stage: 'growing', quantity: 520, acres: 2, sharePhone: false }, { crop: 'chakrakeli-banana', stage: 'ready', quantity: 260, acres: 1, sharePhone: false }] },
  { farmer: 'Venkata Rao', phone: '9876500005', state: 'Andhra Pradesh', district: 'Eluru', mandal: 'Nuzvid', village: 'Nuzvid', crops: [{ crop: 'banganapalli-mango', stage: 'ready', quantity: 1200, acres: 3, sharePhone: true }, { crop: 'chakrakeli-banana', stage: 'growing', quantity: 480, acres: 2, sharePhone: true }] },
  { farmer: 'Padmaja Devi', phone: '9876500006', state: 'Andhra Pradesh', district: 'Dr. B.R. Ambedkar Konaseema', mandal: 'Ravulapalem', village: 'Ravulapalem', crops: [{ crop: 'chakrakeli-banana', stage: 'ready', quantity: 650, acres: 2, sharePhone: false }, { crop: 'palak', stage: 'ready', quantity: 120, acres: 0.5, sharePhone: false }] },
  { farmer: 'Suresh Babu', phone: '9876500007', state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Guntur Rural', village: 'Guntur', crops: [{ crop: 'chili', stage: 'ready', quantity: 760, acres: 2, sharePhone: true }, { crop: 'tomato', stage: 'sowing', quantity: 400, acres: 1, sharePhone: true }] },
  { farmer: 'Anitha Kumari', phone: '9876500008', state: 'Andhra Pradesh', district: 'West Godavari', mandal: 'Bhimavaram', village: 'Bhimavaram', crops: [{ crop: 'vannamei-40c', stage: 'ready', quantity: 900, acres: 2, sharePhone: true }, { crop: 'rohu', stage: 'growing', quantity: 600, acres: 2, sharePhone: true }, { crop: 'catla', stage: 'growing', quantity: 450, acres: 1, sharePhone: true }] },
];

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function sowingOffset(cycleDays: number, stage: CropStage) {
  const remaining = stage === 'ready' ? 0 : stage === 'growing' ? Math.round(cycleDays * 0.4) : cycleDays;
  return dateOffset(-cycleDays + remaining);
}

export const SEED_PROFILES: FarmerProfile[] = SEED_FARMS.map((farm) => ({
  phone: farm.phone,
  name: farm.farmer,
  state: farm.state,
  district: farm.district,
  mandal: farm.mandal,
  village: farm.village,
  farmAcres: Math.min(MAX_FARM_ACRES, farm.crops.reduce((sum, item) => sum + item.acres, 0) + 2),
  sharePhone: farm.crops[0].sharePhone,
}));

export const SEED_LISTINGS: FarmListing[] = SEED_FARMS.flatMap((farm) => farm.crops.map((item, index) => {
  const info = CROPS.find((crop) => crop.key === item.crop)!;
  const sowingDate = sowingOffset(info.cycleDays, item.stage);
  return {
    id: `sample-${farm.phone}-${index}`,
    ownerPhone: farm.phone,
    farmer: farm.farmer,
    state: farm.state,
    district: farm.district,
    mandal: farm.mandal,
    village: farm.village,
    crop: item.crop,
    stage: item.stage,
    acreage: item.acres,
    sowingDate,
    expectedHarvestDate: item.stage === 'ready' ? dateOffset(0) : dateOffset(item.stage === 'growing' ? Math.round(info.cycleDays * 0.4) : info.cycleDays),
    quantity: item.quantity,
    minQty: item.crop.startsWith('vannamei-') || item.crop === 'rohu' || item.crop === 'catla' ? 25 : 2,
    price: info.directPrice,
    ...(item.stage === 'ready' ? { stockConfirmedAt: new Date().toISOString() } : {}),
    landmark: `Farm gate, ${farm.village}`,
    pickupWindow: '6 AM – 10 AM, bring own crates',
    sharePhone: item.sharePhone,
    verified: true,
  };
}));

export const STORAGE_KEYS = {
  listings: 'farmdrop_village_listings_v2',
  profiles: 'farmdrop_farmer_profiles_v2',
  activePhone: 'farmdrop_active_farmer_v2',
  rates: 'farmdrop_daily_rates_v2',
  reports: 'farmdrop_trader_reports_v2',
};

function readArray<T>(key: string, fallback: T[]): T[] {
  const saved = localStorage.getItem(key);
  if (!saved) return fallback;
  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed as T[];
    console.warn(`Invalid FarmDrop list in localStorage key ${key}; loading sample data.`);
  } catch (error) {
    console.warn(`Could not parse FarmDrop localStorage key ${key}; loading sample data.`, error);
  }
  return fallback;
}

export function readListings() {
  return readArray(STORAGE_KEYS.listings, SEED_LISTINGS).map((listing): FarmListing => {
    const cropKey = normalizeCropKey(listing.crop);
    return {
      ...listing,
      crop: cropKey ?? 'custom',
      ...(listing.id.startsWith('sample-') && cropKey ? { price: getCrop(cropKey).directPrice } : {}),
      ...(listing.id.startsWith('sample-') && listing.stage === 'ready' && !listing.stockConfirmedAt ? { stockConfirmedAt: new Date().toISOString() } : {}),
      ...(!cropKey ? { customCropName: listing.customCropName ?? String(listing.crop) } : {}),
    };
  });
}

export function readProfiles() {
  return readArray(STORAGE_KEYS.profiles, SEED_PROFILES).map((profile) => ({
    ...profile,
    farmAcres: Math.min(MAX_FARM_ACRES, profile.farmAcres),
  }));
}

export function readRates(): DailyRate[] {
  const defaults = CROPS.map(({ key, mandiPrice, directPrice, retailPrice, market, priceUnit }) => ({
    crop: key, mandiPrice, directPrice, retailPrice, market, priceUnit,
  }));
  const saved = readArray(STORAGE_KEYS.rates, defaults).map((rate) => ({
    ...rate,
    crop: normalizeCropKey(rate.crop) ?? rate.crop,
  }));
  return defaults.map((fallback) => {
    const rate = saved.find((item) => item.crop === fallback.crop);
    if (!rate) return fallback;
    const directPrice = getRecommendedDirectPrice(rate.mandiPrice, rate.retailPrice, rate.priceUnit ?? fallback.priceUnit);
    return directPrice === null
      ? fallback
      : { ...fallback, ...rate, priceUnit: rate.priceUnit ?? fallback.priceUnit, directPrice };
  });
}

export function getCrop(key: CropKey) {
  const crop = CROPS.find((item) => item.key === key);
  if (!crop) throw new Error(`Unknown FarmDrop crop: ${key}`);
  return crop;
}

function normalizeCropKey(key: string): CropKey | undefined {
  const aliases: Record<string, CropKey> = {
    mango: 'banganapalli-mango',
    banana: 'chakrakeli-banana',
    vannamei: 'vannamei-40c',
    greens: 'palak',
  };
  return CROPS.find((item) => item.key === key)?.key ?? aliases[key];
}

export function getListingCrop(listing: FarmListing): CropInfo {
  const key = normalizeCropKey(listing.crop);
  if (listing.crop !== 'custom' && key) return getCrop(key);
  const base = CROPS.find((item) => item.category === (listing.customCropCategory ?? 'vegetables')) ?? CROPS[0];
  const mandiPrice = listing.customMandiPrice ?? 10;
  const retailPrice = listing.customRetailPrice ?? 17;
  return {
    ...base,
    name: listing.customCropName?.trim() || 'Other / Custom Crop',
    nameTe: listing.customCropName?.trim() || 'ఇతర పంట',
    cycleDays: listing.customCropCycleDays ?? 60,
    mandiPrice,
    directPrice: getRecommendedDirectPrice(mandiPrice, retailPrice) ?? listing.price,
    retailPrice,
    priceUnit: 'kg',
    market: 'Custom crop benchmark',
  };
}

export function getListingRetailPrice(listing: FarmListing, rates: DailyRate[]) {
  const key = normalizeCropKey(listing.crop);
  return listing.crop === 'custom' || !key
    ? listing.customRetailPrice ?? 17
    : getRate(rates, key).retailPrice;
}

export function getRate(rates: DailyRate[], key: CropKey) {
  const rate = rates.find((item) => item.crop === key) ?? {
    crop: key,
    mandiPrice: getCrop(key).mandiPrice,
    directPrice: getCrop(key).directPrice,
    retailPrice: getCrop(key).retailPrice,
    market: getCrop(key).market,
    priceUnit: getCrop(key).priceUnit,
  };
  return { ...rate, directPrice: getRecommendedDirectPrice(rate.mandiPrice, rate.retailPrice, rate.priceUnit) ?? getCrop(key).directPrice };
}

export function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00`);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
}
