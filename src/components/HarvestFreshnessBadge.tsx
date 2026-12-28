import { getListingFreshness, HARVEST_FRESHNESS_OPTIONS } from '@/lib/farmdropData';
import type { FarmListing } from '@/lib/farmdropData';

export default function HarvestFreshnessBadge({ listing }: { listing: FarmListing }) {
  if (listing.stage !== 'ready') return null;
  const freshness = getListingFreshness(listing);
  const option = HARVEST_FRESHNESS_OPTIONS.find((item) => item.value === freshness);
  const colors = freshness === '24h'
    ? 'bg-red-100 text-red-900 ring-red-200'
    : freshness === '2-3-days'
      ? 'bg-emerald-100 text-emerald-900 ring-emerald-200'
      : 'bg-sky-100 text-sky-900 ring-sky-200';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold ring-1 ring-inset ${colors}`}>{option?.label ?? 'Harvest window not set'}</span>;
}
