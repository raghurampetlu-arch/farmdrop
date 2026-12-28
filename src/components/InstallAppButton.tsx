import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function InstallAppButton({ language }: { language: 'en' | 'te' }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [message, setMessage] = useState('');
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !('MSStream' in window);

  useEffect(() => {
    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleInstall);
  }, []);

  async function install() {
    if (!installPrompt) {
      setMessage(isIOS
        ? (language === 'te' ? 'షేర్ బటన్ నొక్కి “Add to Home Screen” ఎంచుకోండి.' : 'Tap Share in Safari, then choose “Add to Home Screen.”')
        : (language === 'te' ? 'బ్రౌజర్ మెనూలో “Install app” ఎంచుకోండి.' : 'Open your browser menu and choose “Install app” or “Add to Home Screen.”'));
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    setMessage(choice.outcome === 'accepted' ? 'FarmDrop was added to your home screen.' : '');
  }

  return (
    <div>
      <button className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-xs font-bold text-green-900" onClick={() => void install()} type="button">
        <Download className="h-4 w-4" />{language === 'te' ? 'యాప్ ఇన్‌స్టాల్ / హోమ్ స్క్రీన్‌కు జోడించండి' : 'Install App / Add to Home Screen'}
      </button>
      {message && <p className="mt-2 text-xs text-green-800" role="status">{message}</p>}
    </div>
  );
}
