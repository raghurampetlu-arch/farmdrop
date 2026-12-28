import { useEffect, useState } from 'react';
import { BadgeCheck, BarChart3, House, Share2, Users, UserRound } from 'lucide-react';
import type { Language } from '@/lib/farmdropData';
import FarmDropLogo from '@/components/FarmDropLogo';

export type MainTab = 'villages' | 'rates' | 'farmer' | 'verify';

interface Props {
  language: Language;
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  onOpenProfile: () => void;
}

const TABS: Array<{ id: MainTab; en: string; te: string; icon: typeof House }> = [
  { id: 'villages', en: 'Villages & Crops', te: 'గ్రామాలు & పంటలు', icon: House },
  { id: 'rates', en: "Today's Rates", te: 'నేటి ధరలు', icon: BarChart3 },
  { id: 'farmer', en: 'Farmer Portal', te: 'రైతు పోర్టల్', icon: Users },
  { id: 'verify', en: 'Verify', te: 'ధృవీకరణ', icon: BadgeCheck },
];

export default function FarmDropHeader({ language, activeTab, onTabChange, onOpenProfile }: Props) {
  const [shareStatus, setShareStatus] = useState('');

  useEffect(() => {
    if (!shareStatus) return undefined;
    const timer = window.setTimeout(() => setShareStatus(''), 4000);
    return () => window.clearTimeout(timer);
  }, [shareStatus]);

  async function copyShareLink(url: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.');
      await navigator.clipboard.writeText(url);
      setShareStatus('Link copied! Share on WhatsApp');
    } catch (error) {
      console.error('Could not copy the FarmDrop link.', error);
      setShareStatus('Could not copy the link. Copy it from your address bar.');
    }
  }

  async function shareFarmDrop() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FarmDrop — Direct From Village Farms',
          text: 'Zero middlemen. Discover village crops and buy straight from the farm gate.',
          url,
        });
        setShareStatus('FarmDrop link shared.');
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        console.error('Could not open the native FarmDrop share sheet.', error);
        await copyShareLink(url);
      }
      return;
    }
    await copyShareLink(url);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#e7e9e1] bg-white/90 shadow-[0_4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <FarmDropLogo className="w-11 h-11 rounded-xl object-contain bg-white border border-green-200 p-0.5 shadow-sm ring-1 ring-inset ring-black/5 shrink-0" />
            <span className="text-xl font-bold text-gray-900">FarmDrop</span>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button
              aria-label="Share FarmDrop with friends"
              className="inline-flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-2.5 py-2 text-xs font-bold text-green-900 transition hover:bg-green-100 sm:px-3"
              onClick={() => void shareFarmDrop()}
              title="Share FarmDrop with friends"
              type="button"
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">{language === 'te' ? 'షేర్' : 'Share'}</span>
            </button>
            <button
              aria-label={language === 'te' ? 'ప్రొఫైల్ / సెట్టింగ్‌లు తెరవండి' : 'Open Profile / Settings'}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:border-green-500 hover:bg-green-50 hover:text-green-900"
              onClick={onOpenProfile}
              title={language === 'te' ? 'ప్రొఫైల్ / సెట్టింగ్‌లు' : 'Profile / Settings'}
              type="button"
            >
              <UserRound className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav aria-label="Main navigation" className="mx-auto hidden max-w-7xl gap-1 px-3 pb-2 md:flex md:px-6 lg:px-8">
          {TABS.map(({ id, en, te, icon: Icon }) => (
            <button
              aria-current={activeTab === id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${activeTab === id ? 'bg-[#174b2b] text-white shadow-sm' : 'text-stone-600 hover:bg-green-50 hover:text-green-900'}`}
              key={id}
              onClick={() => onTabChange(id)}
              type="button"
            >
              <Icon className="h-4 w-4" />
              <span>{language === 'te' ? te : en}</span>
            </button>
          ))}
        </nav>
      </header>
      {shareStatus && <div aria-live="polite" className="fixed bottom-20 right-4 z-50 max-w-[calc(100vw-2rem)] rounded-xl bg-[#174b2b] px-4 py-3 text-sm font-bold text-white shadow-lg md:bottom-4" role="status">{shareStatus}</div>}
      <nav aria-label="Mobile main navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-gray-200 bg-white/90 px-1 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md md:hidden">
        {TABS.map(({ id, en, te, icon: Icon }) => (
          <button
            aria-current={activeTab === id ? 'page' : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1 text-[10px] font-semibold leading-tight transition ${activeTab === id ? 'text-green-900' : 'text-stone-600 hover:bg-green-50 hover:text-green-900'}`}
            key={id}
            onClick={() => onTabChange(id)}
            type="button"
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">{language === 'te' ? te : en}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
