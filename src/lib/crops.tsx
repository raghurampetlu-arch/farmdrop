import { Cherry, Nut, Flame, Citrus, Apple, Carrot, Egg } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Lang } from './i18n';

export type CropKey = 'tomato' | 'onion' | 'chili' | 'mango' | 'banana' | 'okra' | 'brinjal';

export interface CropMeta {
  key: CropKey;
  label: string;
  labelTe: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  photo: string;
  fallbackPhoto?: string;
}

export const CROPS: Record<CropKey, CropMeta> = {
  tomato: { key: 'tomato', label: 'Tomato', labelTe: 'టమాటా', icon: Cherry, color: 'text-red-600', bg: 'bg-red-100', photo: 'https://images.unsplash.com/photo-1546470427-227c7369a9b9?auto=format&fit=crop&w=300&q=80', fallbackPhoto: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=300&q=80' },
  onion: { key: 'onion', label: 'Onion', labelTe: 'ఉల్లిపాయ', icon: Nut, color: 'text-orange-700', bg: 'bg-orange-100', photo: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=300&q=80' },
  chili: { key: 'chili', label: 'Chili', labelTe: 'మిరప', icon: Flame, color: 'text-rose-700', bg: 'bg-rose-100', photo: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=300&q=80' },
  mango: { key: 'mango', label: 'Mango', labelTe: 'మామిడి', icon: Citrus, color: 'text-yellow-600', bg: 'bg-yellow-100', photo: 'https://images.pexels.com/photos/38802739/pexels-photo-38802739.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
  banana: { key: 'banana', label: 'Banana', labelTe: 'అరటి', icon: Apple, color: 'text-lime-600', bg: 'bg-lime-100', photo: 'https://images.pexels.com/photos/16829202/pexels-photo-16829202.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
  okra: { key: 'okra', label: 'Okra', labelTe: 'బెండకాయ', icon: Carrot, color: 'text-green-700', bg: 'bg-green-100', photo: 'https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?auto=format&fit=crop&w=300&q=80' },
  brinjal: { key: 'brinjal', label: 'Brinjal', labelTe: 'వంకాయ', icon: Egg, color: 'text-purple-700', bg: 'bg-purple-100', photo: 'https://images.unsplash.com/photo-1613881553903-4543f5f2cac9?auto=format&fit=crop&w=300&q=80', fallbackPhoto: 'https://images.unsplash.com/photo-1528826007177-f38517ce9a8a?auto=format&fit=crop&w=300&q=80' },
};

export const CROP_LIST: CropMeta[] = Object.values(CROPS);

export function cropLabel(key: string, lang: Lang): string {
  const meta = CROPS[key as CropKey];
  if (!meta) return key;
  return lang === 'te' ? meta.labelTe : meta.label;
}
