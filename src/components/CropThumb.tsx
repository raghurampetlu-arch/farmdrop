import type { CropInfo } from '@/lib/farmdropData';
import type { CropMeta } from '@/lib/crops';
import { useEffect, useState } from 'react';

type CropThumbSource = (Pick<CropInfo, 'name' | 'nameTe' | 'photo'> & { fallbackPhoto?: string })
  | (Pick<CropMeta, 'label' | 'labelTe' | 'photo'> & { fallbackPhoto?: string });

export default function CropThumb({ crop, className = '' }: { crop: CropThumbSource; className?: string }) {
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [crop.photo, crop.fallbackPhoto]);

  const photoSources = [crop.photo, crop.fallbackPhoto].filter((photo, index, sources): photo is string => Boolean(photo) && sources.indexOf(photo) === index);
  const currentPhoto = photoSources[photoIndex];
  const englishName = 'name' in crop ? crop.name : crop.label;
  const teluguName = 'nameTe' in crop ? crop.nameTe : crop.labelTe;
  const englishInitials = englishName.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0] ?? '')
    .join('')
    .toUpperCase();
  const teluguInitial = Array.from(teluguName.trim())[0] ?? 'ప';

  return (
    <span
      aria-label={`${englishName} / ${teluguName}`}
      className={`relative inline-block shrink-0 overflow-hidden bg-emerald-50 align-middle ${className}`}
      role="img"
    >
      {!currentPhoto ? (
        <svg aria-hidden="true" className="h-full w-full" viewBox="0 0 120 120">
          <rect fill="#e7efdf" height="120" width="120" />
          <circle cx="60" cy="56" fill="#cfe5c6" r="43" />
          <text fill="#315b35" fontFamily="sans-serif" fontSize="34" fontWeight="700" textAnchor="middle" x="60" y="58">{englishInitials}</text>
          <text fill="#315b35" fontFamily="sans-serif" fontSize="22" fontWeight="600" textAnchor="middle" x="60" y="94">{teluguInitial}</text>
        </svg>
      ) : (
        <img
          alt=""
          className="h-full w-full object-cover"
          decoding="async"
          key={currentPhoto}
          loading="lazy"
          onError={() => setPhotoIndex((current) => current + 1)}
          src={currentPhoto}
        />
      )}
    </span>
  );
}
